import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import type { DB } from '../../db/client.js';
import {
  accessCodes,
  passwordResetRequests,
  sessions,
  users,
} from '../../db/schema.js';
import { AppError, ConflictError, NotFoundError } from '../../shared/errors.js';
import {
  generateAccessCode,
  hashPassword,
  hashToken,
} from '../../shared/password.js';

export interface CreateUserInput {
  name: string;
  email: string;
  role: 'gestor' | 'usuario';
}

export interface UpdateUserInput {
  name?: string;
  role?: 'gestor' | 'usuario';
  isActive?: boolean;
  password?: string;
}

function generateTempPassword(): string {
  return `Sync#${randomUUID().slice(0, 8)}`;
}

const publicColumns = {
  id: users.id,
  name: users.name,
  email: users.email,
  role: users.role,
  isActive: users.isActive,
  mustChangePassword: users.mustChangePassword,
  createdAt: users.createdAt,
};

export function createUsersService(db: DB) {
  return {
    list() {
      return db.select(publicColumns).from(users).all();
    },

    create(input: CreateUserInput) {
      const email = input.email.trim().toLowerCase();
      const existing = db.select().from(users).where(eq(users.email, email)).get();
      if (existing) throw new ConflictError('Já existe um usuário com este e-mail.');

      const temporaryPassword = generateTempPassword();
      const id = randomUUID();

      db.insert(users)
        .values({
          id,
          name: input.name.trim(),
          email,
          role: input.role,
          passwordHash: hashPassword(temporaryPassword),
          mustChangePassword: true,
        })
        .run();

      const created = db.select(publicColumns).from(users).where(eq(users.id, id)).get();
      return { user: created, temporaryPassword };
    },

    update(id: string, input: UpdateUserInput) {
      const user = db.select().from(users).where(eq(users.id, id)).get();
      if (!user) throw new NotFoundError('Usuário', id);

      const patch: Partial<typeof users.$inferInsert> = {};
      if (input.name !== undefined) patch.name = input.name.trim();
      if (input.role !== undefined) patch.role = input.role;
      if (input.isActive !== undefined) patch.isActive = input.isActive;
      if (input.password !== undefined) {
        patch.passwordHash = hashPassword(input.password);
        patch.mustChangePassword = true;
      }

      if (Object.keys(patch).length > 0) {
        db.update(users).set(patch).where(eq(users.id, id)).run();
      }

      if (input.isActive === false) {
        db.delete(sessions).where(eq(sessions.userId, id)).run();
      }

      return db.select(publicColumns).from(users).where(eq(users.id, id)).get();
    },

    // ----------------------- pedidos de senha -----------------------

    listPasswordRequests() {
      return db
        .select({
          id: passwordResetRequests.id,
          userId: passwordResetRequests.userId,
          userName: users.name,
          userEmail: users.email,
          status: passwordResetRequests.status,
          createdAt: passwordResetRequests.createdAt,
        })
        .from(passwordResetRequests)
        .innerJoin(users, eq(users.id, passwordResetRequests.userId))
        .where(eq(passwordResetRequests.status, 'PENDING'))
        .all();
    },

    resolvePasswordRequest(requestId: string, gestorId: string) {
      const request = db
        .select()
        .from(passwordResetRequests)
        .where(eq(passwordResetRequests.id, requestId))
        .get();

      if (!request || request.status !== 'PENDING') {
        throw new NotFoundError('Solicitação', requestId);
      }

      const user = db.select().from(users).where(eq(users.id, request.userId)).get();
      if (!user) throw new NotFoundError('Usuário', request.userId);

      const temporaryPassword = generateTempPassword();

      db.update(users)
        .set({ passwordHash: hashPassword(temporaryPassword), mustChangePassword: true })
        .where(eq(users.id, user.id))
        .run();

      db.delete(sessions).where(eq(sessions.userId, user.id)).run();

      db.update(passwordResetRequests)
        .set({
          status: 'RESOLVED',
          resolvedAt: new Date().toISOString(),
          resolvedBy: gestorId,
        })
        .where(eq(passwordResetRequests.id, requestId))
        .run();

      return {
        temporaryPassword,
        user: db.select(publicColumns).from(users).where(eq(users.id, user.id)).get(),
      };
    },

    // ----------------------- códigos temporários -----------------------

    listAccessCodes() {
      return db
        .select({
          id: accessCodes.id,
          userId: accessCodes.userId,
          userName: users.name,
          userEmail: users.email,
          expiresAt: accessCodes.expiresAt,
          usedAt: accessCodes.usedAt,
          createdAt: accessCodes.createdAt,
        })
        .from(accessCodes)
        .innerJoin(users, eq(users.id, accessCodes.userId))
        .all();
    },

    createAccessCode(input: { userId: string; hours: number }, createdBy: string) {
      const user = db.select().from(users).where(eq(users.id, input.userId)).get();
      if (!user) throw new NotFoundError('Usuário', input.userId);
      if (!user.isActive) throw new AppError('Usuário inativo.', 422, 'USER_INACTIVE');

      const code = generateAccessCode();
      const expiresAt = new Date(Date.now() + input.hours * 3600_000).toISOString();

      db.insert(accessCodes)
        .values({
          id: randomUUID(),
          codeHash: hashToken(code.replace(/[^A-Z0-9]/g, '')),
          userId: user.id,
          expiresAt,
          createdBy,
        })
        .run();

      // O código em texto puro só é mostrado uma vez, aqui.
      return { code, expiresAt, user: { id: user.id, name: user.name, email: user.email } };
    },

    revokeAccessCode(id: string) {
      const code = db.select().from(accessCodes).where(eq(accessCodes.id, id)).get();
      if (!code) throw new NotFoundError('Código', id);
      db.delete(accessCodes).where(eq(accessCodes.id, id)).run();
      return { ok: true };
    },
  };
}