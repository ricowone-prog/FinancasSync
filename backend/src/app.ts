import fs from 'node:fs';
import path from 'node:path';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import fastifyStatic from '@fastify/static';
import Fastify from 'fastify';
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod';
import { env } from './config/env.js';
import { db as defaultDb, type DB } from './db/client.js';
import { accountsRoutes } from './modules/accounts/routes.js';
import { authRoutes } from './modules/auth/routes.js';
import { cardsRoutes } from './modules/cards/routes.js';
import { categoriesRoutes } from './modules/categories/routes.js';
import { dashboardRoutes } from './modules/dashboard/routes.js';
import { invoicesRoutes } from './modules/invoices/routes.js';
import { recurringRoutes } from './modules/recurring/routes.js';
import { settingsAdminRoutes } from './modules/settings/routes.admin.js';
import { settingsPublicRoutes } from './modules/settings/routes.public.js';
import { systemRoutes } from './modules/system/routes.js';
import { transactionsRoutes } from './modules/transactions/routes.js';
import { usersRoutes } from './modules/users/routes.js';
import { createAuthHook } from './shared/auth.js';
import { errorHandler, notFoundHandler } from './shared/error-handler.js';

export interface BuildAppOptions {
  db?: DB;
  staticDir?: string;
}

const allowedOrigins = new Set(
  env.CORS_ORIGIN.split(',')
    .map((o) => o.trim())
    .filter(Boolean),
);

function isAllowedOrigin(origin: string | undefined): boolean {
  if (!origin) return true;
  if (allowedOrigins.has('*') || allowedOrigins.has(origin)) return true;
  return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
}

export function buildApp(options: BuildAppOptions = {}) {
  const db = options.db ?? defaultDb;
  const app = Fastify({ logger: { level: env.LOG_LEVEL } }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  app.setErrorHandler(errorHandler);

  app.register(cors, {
    origin: (origin, cb) => cb(null, isAllowedOrigin(origin)),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  app.register(cookie);

  app.get('/health', async () => ({ status: 'ok' }));

  // Gerenciamento público de roteamento.
  app.register(authRoutes, { prefix: '/auth', db });

  // Branding (nome, logo, favicon) — precisa ser público: a tela de login usa.
  app.register(settingsPublicRoutes, { prefix: '/settings', db });

  // Tudo aqui exige sessão válida.
  app.register(async (instance) => {
    instance.addHook('preHandler', createAuthHook(db));

    await instance.register(accountsRoutes, { prefix: '/accounts', db });
    await instance.register(categoriesRoutes, { prefix: '/categories', db });
    await instance.register(cardsRoutes, { prefix: '/cards', db });
    await instance.register(invoicesRoutes, { prefix: '/invoices', db });
    await instance.register(transactionsRoutes, { prefix: '/transactions', db });
    await instance.register(recurringRoutes, { prefix: '/recurring', db });
    await instance.register(dashboardRoutes, { prefix: '/dashboard', db });
    await instance.register(systemRoutes, { prefix: '/system', db });
  });

  // Administração: somente gestor.
  app.register(async (instance) => {
    instance.addHook('preHandler', createAuthHook(db, 'gestor'));

    await instance.register(usersRoutes, { prefix: '/admin', db });
    await instance.register(settingsAdminRoutes, { prefix: '/admin/settings', db });
  });

  const resolvedStaticDir = options.staticDir ?? env.STATIC_DIR;
  const hasStaticDir =
    Boolean(resolvedStaticDir) && fs.existsSync(path.join(resolvedStaticDir!, 'index.html'));

  if (hasStaticDir) {
    app.register(fastifyStatic, {
      root: path.resolve(resolvedStaticDir!),
      prefix: '/',
    });

    app.setNotFoundHandler((request, reply) => {
      if (request.method === 'GET' && !request.url.startsWith('/api')) {
        return reply.sendFile('index.html');
      }
      return notFoundHandler(request, reply);
    });
  } else {
    app.setNotFoundHandler(notFoundHandler);
  }

  return app;
}