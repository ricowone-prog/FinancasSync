import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import type { DB } from '../../db/client.js';
import { createSettingsService } from './service.js';

export const settingsPublicRoutes: FastifyPluginAsyncZod<{ db: DB }> = async (app, { db }) => {
  const service = createSettingsService(db);

  app.get('/', async () => ({ data: service.getPublic() }));
};