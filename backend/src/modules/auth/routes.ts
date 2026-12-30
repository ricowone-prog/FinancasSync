import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { env } from '../../config/env.js';
import type { DB } from '../../db/client.js';
import { SESSION_COOKIE, createAuthHook } from '../../shared/auth.js';
import { changePasswordSchema, loginSchema } from './schemas.js';
import { createAuthService } from './service.js';

const cookieSecure = () =>
  env.COOKIE_SECURE ? env.COOKIE_SECURE === 'true' : env.NODE_ENV === 'production';

export const authRoutes: FastifyPluginAsyncZod<{ db: DB }> = async (app, { db }) => {
  const service = createAuthService(db);
  const requireAuth = createAuthHook(db);

  app.post('/login', { schema: { body: loginSchema } }, async (request, reply) => {
    const { token, expiresAt, user } = service.login(request.body.email, request.body.password);

    reply.setCookie(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: cookieSecure(),
      sameSite: 'lax',
      path: '/',
      expires: new Date(expiresAt),
    });

    return { data: user };
  });

  app.post('/logout', async (request, reply) => {
    const token = request.cookies?.[SESSION_COOKIE];
    if (token) service.logout(token);
    reply.clearCookie(SESSION_COOKIE, { path: '/' });
    return { data: { ok: true } };
  });

  app.get('/me', { preHandler: requireAuth }, async (request) => ({ data: request.user }));

  app.patch(
    '/password',
    { schema: { body: changePasswordSchema }, preHandler: requireAuth },
    async (request) => {
      service.changePassword(
        request.user!.id,
        request.body.currentPassword,
        request.body.newPassword,
        request.cookies?.[SESSION_COOKIE],
      );
      return { data: { ok: true } };
    },
  );
};