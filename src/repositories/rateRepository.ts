import { getDatabase } from '@/database/connection';
import type { DbTransaction } from '@/database/types';
import type { ExchangeRate, ExchangeRateRow } from '@/types/finance';

function mapRate(row: ExchangeRateRow): ExchangeRate {
  return {
    id: row.id,
    usdToVes: row.usd_to_ves,
    effectiveAt: row.effective_at,
    note: row.note,
  };
}

export async function getCurrentRate(ctx?: DbTransaction): Promise<ExchangeRate> {
  const db = ctx ?? (await getDatabase());
  const rows = await db.query<ExchangeRateRow>(
    'SELECT * FROM exchange_rates ORDER BY effective_at DESC, rowid DESC LIMIT 1',
  );
  const row = rows[0];
  if (!row) throw new Error('No hay tasa de cambio configurada');
  return mapRate(row);
}

export async function listRates(ctx?: DbTransaction): Promise<ExchangeRate[]> {
  const db = ctx ?? (await getDatabase());
  const rows = await db.query<ExchangeRateRow>(
    'SELECT * FROM exchange_rates ORDER BY effective_at DESC, rowid DESC',
  );
  return rows.map(mapRate);
}

export async function insertRate(rate: ExchangeRate, ctx?: DbTransaction): Promise<void> {
  const db = ctx ?? (await getDatabase());
  await db.execute(
    'INSERT INTO exchange_rates (id, usd_to_ves, effective_at, note) VALUES (?, ?, ?, ?)',
    [rate.id, rate.usdToVes, rate.effectiveAt, rate.note],
  );
}
