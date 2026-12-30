import type { FastifyReply, FastifyRequest } from 'fastify';
import type { DB } from '../db/client.js';
import type { UserRole } from '../db/schema.js';
import { createAuthService, type SessionUser } from '../modules/auth/service.js';
import { AppError } from './errors.js';

export const SESSION_COOKIE = 'financassync_session';

declare module 'fastify' {
  interface FastifyRequest {
    user?: SessionUser;
  }
}

/** preHandler: exige sessão válida e, opcionalmente, um papel específico. */
export function createAuthHook(db: DB, requiredRole?: UserRole) {
  const auth = createAuthService(db);

  return async function authHook(request: FastifyRequest, _reply: FastifyReply) {
    const token = request.cookies?.[SESSION_COOKIE];
    const user = token ? auth.getSessionUser(token) : null;

    if (!user) {
      throw new AppError('Sessão expirada ou inexistente. Faça login.', 401, 'UNAUTHENTICATED');
    }

    if (requiredRole && user.role !== requiredRole) {
      throw new AppError('Acesso restrito ao gestor.', 403, 'FORBIDDEN');
    }

    request.user = user;
  };
}