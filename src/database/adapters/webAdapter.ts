import initSqlJs, {
  type Database as SqlJsDatabase,
  type SqlValue as SqlJsValue,
} from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import type { Database, DbTransaction, DbValue } from '@/database/types';
import { normalizeValues } from '@/database/types';

export interface WebDatabaseOptions {
  /** Persistencia solo para desarrollo en navegador; en Android se usa SQLite nativo. */
  persist?: boolean;
  storageKey?: string;
  wasmPath?: string;
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  }
  return btoa(binary);
}

function fromBase64(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

function toSqlValues(values: readonly DbValue[]): SqlJsValue[] {
  return normalizeValues(values) as SqlJsValue[];
}

/** Adaptador para desarrollo (Vite) y tests (Vitest). La APK nunca lo utiliza. */
export async function createWebDatabase(options: WebDatabaseOptions = {}): Promise<Database> {
  const persist = options.persist ?? false;
  const storageKey = options.storageKey ?? 'finanzasve-dev-db';
  const SQL = await initSqlJs({ locateFile: () => options.wasmPath ?? wasmUrl });

  let saved: Uint8Array | null = null;
  if (persist && typeof localStorage !== 'undefined') {
    const stored = localStorage.getItem(storageKey);
    if (stored) saved = fromBase64(stored);
  }
  const raw: SqlJsDatabase = saved ? new SQL.Database(saved) : new SQL.Database();
  raw.run('PRAGMA foreign_keys = ON;');

  let inTransaction = false;

  const save = (): void => {
    if (!persist || inTransaction || typeof localStorage === 'undefined') return;
    localStorage.setItem(storageKey, toBase64(raw.export()));
  };

  const tx: DbTransaction = {
    async execute(sql, values) {
      raw.run(sql, toSqlValues(values ?? []));
      save();
    },
    async query<T>(sql: string, values?: readonly DbValue[]): Promise<T[]> {
      const statement = raw.prepare(sql);
      try {
        statement.bind(toSqlValues(values ?? []));
        const rows: T[] = [];
        while (statement.step()) rows.push(statement.getAsObject() as T);
        return rows;
      } finally {
        statement.free();
      }
    },
  };

  return {
    ...tx,
    async transaction<T>(work: (context: DbTransaction) => Promise<T>): Promise<T> {
      raw.run('BEGIN IMMEDIATE;');
      inTransaction = true;
      try {
        const result = await work(tx);
        raw.run('COMMIT;');
        inTransaction = false;
        save();
        return result;
      } catch (error) {
        raw.run('ROLLBACK;');
        inTransaction = false;
        throw error;
      }
    },
    async close() {
      save();
      raw.close();
    },
  };
}
