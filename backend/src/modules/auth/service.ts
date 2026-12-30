import { randomUUID } from 'node:crypto';
import { and, eq, lt } from 'drizzle-orm';
import { env } from '../../config/env.js';
import type { DB } from '../../db/client.js';
import {
  accessCodes,
  passwordResetRequests,
  sessions,
  users,
  type User,
  type UserRole,
} from '../../db/schema.js';
import { AppError } from '../../shared/errors.js';
import {
  hashPassword,
  hashToken,
  newSessionToken,
  normalizeAccessCode,
  verifyPassword,
} from '../../shared/password.js';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  mustChangePassword: boolean;
}

/** Hash inútil usado quando o e-mail não existe, para o tempo de resposta não vazar informação. */
const DUMMY_HASH = hashPassword('nao-existe-token-aleatorio');

function toSessionUser(user: User): SessionUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    mustChangePassword: user.mustChangePassword,
  };
}

function issueSession(db: DB, userId: string) {
  const token = newSessionToken();
  const expiresAt = new Date(Date.now() + env.SESSION_TTL_HOURS * 3600_000).toISOString();

  db.insert(sessions)
    .values({ id: randomUUID(), userId, tokenHash: hashToken(token), expiresAt })
    .run();

  // limpeza oportunista de sessões vencidas
  db.delete(sessions).where(lt(sessions.expiresAt, new Date().toISOString())).run();

  return { token, expiresAt };
}

export function createAuthService(db: DB) {
  return {
    login(email: string, password: string) {
      const user = db
        .select()
        .from(users)
        .where(eq(users.email, email.trim().toLowerCase()))
        .get();

      const ok = verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
      if (!user || !ok || !user.isActive) {
        throw new AppError('E-mail ou senha inválidos.', 401, 'INVALID_CREDENTIALS');
      }

      const { token, expiresAt } = issueSession(db, user.id);
      return { token, expiresAt, user: toSessionUser(user) };
    },

    /** Login por código temporário de uso único. */
    loginWithCode(rawCode: string) {
      const codeHash = hashToken(normalizeAccessCode(rawCode));
      const record = db.select().from(accessCodes).where(eq(accessCodes.codeHash, codeHash)).get();

      if (!record || record.usedAt) {
        throw new AppError('Código inválido ou já utilizado.', 401, 'INVALID_CODE');
      }
      if (record.expiresAt <= new Date().toISOString()) {
        throw new AppError('Código expirado.', 401, 'CODE_EXPIRED');
      }

      const user = db.select().from(users).where(eq(users.id, record.userId)).get();
      if (!user || !user.isActive) {
        throw new AppError('Usuário inativo.', 401, 'USER_INACTIVE');
      }

      db.update(accessCodes)
        .set({ usedAt: new Date().toISOString() })
        .where(eq(accessCodes.id, record.id))
        .run();

      const { token, expiresAt } = issueSession(db, user.id);
      return { token, expiresAt, user: toSessionUser(user) };
    },

    /** Cria o pedido de redefinição. Sempre responde ok (não revela se o e-mail existe). */
    requestPasswordReset(email: string) {
      const user = db
        .select()
        .from(users)
        .where(eq(users.email, email.trim().toLowerCase()))
        .get();

      if (user && user.isActive) {
        const pending = db
          .select()
          .from(passwordResetRequests)
          .where(
            and(
              eq(passwordResetRequests.userId, user.id),
              eq(passwordResetRequests.status, 'PENDING'),
            ),
          )
          .get();

        if (!pending) {
          db.insert(passwordResetRequests)
            .values({ id: randomUUID(), userId: user.id })
            .run();
        }
      }

      return { ok: true };
    },

    getSessionUser(token: string): SessionUser | null {
      const session = db
        .select()
        .from(sessions)
        .where(eq(sessions.tokenHash, hashToken(token)))
        .get();

      if (!session) return null;

      if (session.expiresAt <= new Date().toISOString()) {
        db.delete(sessions).where(eq(sessions.id, session.id)).run();
        return null;
      }

      const user = db.select().from(users).where(eq(users.id, session.userId)).get();
      if (!user || !user.isActive) {
        db.delete(sessions).where(eq(sessions.id, session.id)).run();
        return null;
      }

      return toSessionUser(user);
    },

    logout(token: string) {
      db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token))).run();
    },

    changePassword(
      userId: string,
      currentPassword: string,
      newPassword: string,
      keepToken?: string,
    ) {
      const user = db.select().from(users).where(eq(users.id, userId)).get();
      if (!user) throw new AppError('Usuário não encontrado.', 404, 'NOT_FOUND');

      if (!verifyPassword(currentPassword, user.passwordHash)) {
        throw new AppError('Senha atual incorreta.', 422, 'INVALID_PASSWORD');
      }

      db.update(users)
        .set({ passwordHash: hashPassword(newPassword), mustChangePassword: false })
        .where(eq(users.id, userId))
        .run();

      const keepHash = keepToken ? hashToken(keepToken) : '';
      for (const s of db.select().from(sessions).where(eq(sessions.userId, userId)).all()) {
        if (s.tokenHash !== keepHash) db.delete(sessions).where(eq(sessions.id, s.id)).run();
      }
    },
  };
}