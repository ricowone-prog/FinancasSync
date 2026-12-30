import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import type { DB } from '../../db/client.js';
import { sessions, users } from '../../db/schema.js';
import { ConflictError, NotFoundError } from '../../shared/errors.js';
import { hashPassword } from '../../shared/password.js';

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
  };
}