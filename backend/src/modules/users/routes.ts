import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import type { DB } from '../../db/client.js';
import { idParamsSchema } from '../../shared/validation.js';
import {
  createAccessCodeSchema,
  createUserSchema,
  updateUserSchema,
} from './schemas.js';
import { createUsersService } from './service.js';

export const usersRoutes: FastifyPluginAsyncZod<{ db: DB }> = async (app, { db }) => {
  const service = createUsersService(db);

  // ---- usuários ----
  app.get('/users', async () => ({ data: service.list() }));

  app.post('/users', { schema: { body: createUserSchema } }, async (request, reply) =>
    reply.status(201).send({ data: service.create(request.body) }),
  );

  app.patch(
    '/users/:id',
    { schema: { params: idParamsSchema, body: updateUserSchema } },
    async (request) => ({ data: service.update(request.params.id, request.body) }),
  );

  // ---- pedidos de senha ----
  app.get('/password-requests', async () => ({ data: service.listPasswordRequests() }));

  app.post(
    '/password-requests/:id/resolve',
    { schema: { params: idParamsSchema } },
    async (request) => ({
      data: service.resolvePasswordRequest(request.params.id, request.user!.id),
    }),
  );

  // ---- códigos temporários ----
  app.get('/access-codes', async () => ({ data: service.listAccessCodes() }));

  app.post('/access-codes', { schema: { body: createAccessCodeSchema } }, async (request, reply) =>
    reply.status(201).send({ data: service.createAccessCode(request.body, request.user!.id) }),
  );

  app.delete(
    '/access-codes/:id',
    { schema: { params: idParamsSchema } },
    async (request) => ({ data: service.revokeAccessCode(request.params.id) }),
  );
};