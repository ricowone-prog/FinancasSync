import { eq, inArray } from 'drizzle-orm';
import type { DB } from '../../db/client.js';
import { settings } from '../../db/schema.js';
import type { UpdateSettingsInput } from './schemas.js';

export const DEFAULT_APP_NAME = 'FinançasSync';

export interface PublicSettings {
  appName: string;
  appLogo: string | null;
  appFavicon: string | null;
}

const KEYS = ['app_name', 'app_logo', 'app_favicon'] as const;

function readPublic(db: DB): PublicSettings {
  const rows = db
    .select()
    .from(settings)
    .where(inArray(settings.key, [...KEYS]))
    .all();

  const map = new Map<string, string>(rows.map((r) => [r.key, r.value]));

  return {
    appName: map.get('app_name') || DEFAULT_APP_NAME,
    appLogo: map.get('app_logo') || null,
    appFavicon: map.get('app_favicon') || null,
  };
}

export function createSettingsService(db: DB) {
  function upsert(key: string, value: string) {
    const now = new Date().toISOString();
    db.insert(settings)
      .values({ key, value, updatedAt: now })
      .onConflictDoUpdate({
        target: settings.key,
        set: { value, updatedAt: now },
      })
      .run();
  }

  return {
    getPublic(): PublicSettings {
      return readPublic(db);
    },

    update(input: UpdateSettingsInput): PublicSettings {
      if (input.appName !== undefined) upsert('app_name', input.appName.trim());
      if (input.appLogo !== undefined) upsert('app_logo', input.appLogo ?? '');
      if (input.appFavicon !== undefined) upsert('app_favicon', input.appFavicon ?? '');
      return readPublic(db);
    },

    removeLogo() {
      db.delete(settings).where(eq(settings.key, 'app_logo')).run();
      return readPublic(db);
    },
  };
}