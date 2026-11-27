import {
  CapacitorSQLite,
  SQLiteConnection,
  type SQLiteDBConnection,
} from '@capacitor-community/sqlite';
import type { Database, DbTransaction, DbValue } from '@/database/types';
import { normalizeValues } from '@/database/types';

const DB_NAME = 'finanzasve';

/** Adaptador usado dentro de la APK. SQLite real, sin red. */
export async function createCapacitorDatabase(): Promise<Database> {
  const sqlite = new SQLiteConnection(CapacitorSQLite);
  const connection: SQLiteDBConnection = await sqlite.createConnection(
    DB_NAME,
    false,
    'no-encryption',
    1,
    false,
  );
  await connection.open();
  await connection.execute('PRAGMA foreign_keys = ON;');

  const tx: DbTransaction = {
    async execute(sql, values) {
      const parameters = normalizeValues(values);
      if (parameters.length > 0) await connection.run(sql, parameters, false);
      else await connection.execute(sql);
    },
    async query<T>(sql: string, values?: readonly DbValue[]): Promise<T[]> {
      const result = await connection.query(sql, normalizeValues(values));
      return (result.values ?? []) as T[];
    },
  };

  return {
    ...tx,
    async transaction<T>(work: (context: DbTransaction) => Promise<T>): Promise<T> {
      await connection.beginTransaction();
      try {
        const result = await work(tx);
        await connection.commitTransaction();
        return result;
      } catch (error) {
        await connection.rollbackTransaction();
        throw error;
      }
    },
    async close() {
      await sqlite.closeConnection(DB_NAME, false);
    },
  };
}
