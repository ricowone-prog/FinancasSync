import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import type { DB } from '../../db/client.js';
import { updateSettingsSchema } from './schemas.js';
import { createSettingsService } from './service.js';

export const settingsAdminRoutes: FastifyPluginAsyncZod<{ db: DB }> = async (app, { db }) => {
  const service = createSettingsService(db);

  app.get('/', async () => ({ data: service.getPublic() }));

  app.put('/', { schema: { body: updateSettingsSchema } }, async (request) => ({
    data: service.update(request.body),
  }));
};