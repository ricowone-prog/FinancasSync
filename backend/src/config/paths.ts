import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Funciona tanto em src/config (tsx) quanto em dist/config (build).
export const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export const DATA_DIR = path.join(PROJECT_ROOT, 'data');
export const DEFAULT_DATABASE_PATH = path.join(DATA_DIR, 'finance.db');

const SRC_MIGRATIONS_DIR = path.join(PROJECT_ROOT, 'src', 'db', 'migrations');
const DIST_MIGRATIONS_DIR = path.join(PROJECT_ROOT, 'dist', 'db', 'migrations');

export const MIGRATIONS_DIR: string = fs.existsSync(
  path.join(DIST_MIGRATIONS_DIR, 'meta', '_journal.json'),
)
  ? DIST_MIGRATIONS_DIR
  : SRC_MIGRATIONS_DIR;