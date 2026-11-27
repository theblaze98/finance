export type DbValue = string | number | null | undefined;
export type DbRow = Record<string, unknown>;

export interface DbTransaction {
  execute(sql: string, values?: readonly DbValue[]): Promise<void>;
  query<T>(sql: string, values?: readonly DbValue[]): Promise<T[]>;
}

export interface Database extends DbTransaction {
  transaction<T>(work: (tx: DbTransaction) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

export function normalizeValues(values: readonly DbValue[] | undefined): DbValue[] {
  return (values ?? []).map((value) => (value === undefined ? null : value));
}
