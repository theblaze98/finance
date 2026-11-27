import { Capacitor } from '@capacitor/core';
import type { Database } from '@/database/types';
import { SCHEMA_VERSION, V1_STATEMENTS, DEFAULT_CATEGORIES, DEFAULT_RATE, DEFAULT_EXCHANGE_RATE_ID } from '@/database/schema';
import { nowIso } from '@/utils/dates';

let instance: Promise<Database> | null = null;

export async function migrate(database: Database): Promise<void> {
  const rows = await database.query<{ user_version: number }>('PRAGMA user_version;');
  let version = rows[0]?.user_version ?? 0;

  while (version < SCHEMA_VERSION) {
    const next = version + 1;
    await database.transaction(async (tx) => {
      switch (next) {
        case 1:
          for (const statement of V1_STATEMENTS) await tx.execute(statement);
          await seedDefaults(tx);
          break;
        default:
          throw new Error(`Migración ${next} no implementada`);
      }
      await tx.execute(`PRAGMA user_version = ${next};`);
      await tx.execute(
        'INSERT INTO schema_migrations (version, description, applied_at) VALUES (?, ?, ?)',
        [next, 'Esquema inicial: carteras, movimientos, transferencias, tasas y ajustes', nowIso()],
      );
    });
    version = next;
  }
}

export async function seedDefaults(tx: { execute: (sql: string, values?: readonly (string | number | null)[]) => Promise<void> }): Promise<void> {
  const now = nowIso();
  for (const category of DEFAULT_CATEGORIES) {
    await tx.execute(
      `INSERT OR IGNORE INTO categories (id, name, kind, icon, color, is_system, created_at)
       VALUES (?, ?, ?, ?, ?, 1, ?)`,
      [category.id, category.name, category.kind, category.icon, category.color, now],
    );
  }
  await tx.execute(
    `INSERT OR IGNORE INTO settings
       (id, display_currency, default_wallet_currency, theme, updated_at)
     VALUES ('app', 'USD', 'USD', 'dark', ?)`,
    [now],
  );
  await tx.execute(
    `INSERT OR IGNORE INTO exchange_rates (id, usd_to_ves, effective_at, note)
     VALUES (?, ?, ?, NULL)`,
    [DEFAULT_EXCHANGE_RATE_ID, DEFAULT_RATE, now],
  );
}

export interface InitializeOptions {
  /** Permite inyectar la BD en tests sin pasar por Capacitor. */
  database?: Database;
  skipMigration?: boolean;
}

export async function initializeDatabase(options: InitializeOptions = {}): Promise<Database> {
  let database = options.database;
  if (!database) {
    if (Capacitor.isNativePlatform()) {
      const { createCapacitorDatabase } = await import('@/database/adapters/capacitorAdapter');
      database = await createCapacitorDatabase();
    } else {
      const { createWebDatabase } = await import('@/database/adapters/webAdapter');
      database = await createWebDatabase({ persist: true });
    }
  }
  if (!options.skipMigration) await migrate(database);
  instance = Promise.resolve(database);
  return database;
}

export async function getDatabase(): Promise<Database> {
  if (!instance) return initializeDatabase();
  return instance;
}

/** Solo para pruebas: sustituye la instancia global. */
export function setTestDatabase(database: Database | null): void {
  instance = database ? Promise.resolve(database) : null;
}
