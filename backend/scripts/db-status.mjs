import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dbPath = path.resolve(root, process.env.DATABASE_PATH ?? 'data/finance.db');

const db = new Database(dbPath, { readonly: true });

const tables = db
  .prepare("select name from sqlite_master where type = 'table' order by name")
  .all()
  .map((r) => r.name);

const applied = tables.includes('__drizzle_migrations')
  ? db.prepare('select id, created_at from __drizzle_migrations order by created_at').all()
  : [];

const counts = {};
for (const t of [
  'accounts',
  'categories',
  'credit_cards',
  'invoices',
  'transactions',
  'recurring_transactions',
  'users',
  'sessions',
]) {
  if (tables.includes(t)) {
    counts[t] = db.prepare(`select count(*) as n from ${t}`).get().n;
  }
}

console.log(JSON.stringify({ dbPath, tables, applied, counts }, null, 2));
db.close();