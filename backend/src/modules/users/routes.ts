import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import type { DB } from '../../db/client.js';
import { idParamsSchema } from '../../shared/validation.js';
import { createUserSchema, updateUserSchema } from './schemas.js';
import { createUsersService } from './service.js';

export const usersRoutes: FastifyPluginAsyncZod<{ db: DB }> = async (app, { db }) => {
  const service = createUsersService(db);

  app.get('/', async () => ({ data: service.list() }));

  app.post('/', { schema: { body: createUserSchema } }, async (request, reply) =>
    reply.status(201).send({ data: service.create(request.body) }),
  );

  app.patch(
    '/:id',
    { schema: { params: idParamsSchema, body: updateUserSchema } },
    async (request) => ({ data: service.update(request.params.id, request.body) }),
  );
};