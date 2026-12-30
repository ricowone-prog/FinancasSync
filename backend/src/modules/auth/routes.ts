import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { env } from '../../config/env.js';
import type { DB } from '../../db/client.js';
import { SESSION_COOKIE, createAuthHook } from '../../shared/auth.js';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  loginWithCodeSchema,
} from './schemas.js';
import { createAuthService } from './service.js';

const cookieSecure = () =>
  env.COOKIE_SECURE ? env.COOKIE_SECURE === 'true' : env.NODE_ENV === 'production';

export const authRoutes: FastifyPluginAsyncZod<{ db: DB }> = async (app, { db }) => {
  const service = createAuthService(db);
  const requireAuth = createAuthHook(db);

  const setSessionCookie = (
    reply: Parameters<typeof app.get>[0] extends never ? never : any,
    token: string,
    expiresAt: string,
  ) => {
    reply.setCookie(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: cookieSecure(),
      sameSite: 'lax',
      path: '/',
      expires: new Date(expiresAt),
    });
  };

  app.post('/login', { schema: { body: loginSchema } }, async (request, reply) => {
    const { token, expiresAt, user } = service.login(request.body.email, request.body.password);
    setSessionCookie(reply, token, expiresAt);
    return { data: user };
  });

  app.post('/login-code', { schema: { body: loginWithCodeSchema } }, async (request, reply) => {
    const { token, expiresAt, user } = service.loginWithCode(request.body.code);
    setSessionCookie(reply, token, expiresAt);
    return { data: user };
  });

  app.post(
    '/forgot-password',
    { schema: { body: forgotPasswordSchema } },
    async (request) => ({ data: service.requestPasswordReset(request.body.email) }),
  );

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