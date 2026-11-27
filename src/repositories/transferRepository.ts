import { getDatabase } from '@/database/connection';
import type { DbTransaction } from '@/database/types';
import type { Transfer, TransferRow } from '@/types/finance';

function mapTransfer(row: TransferRow): Transfer {
  return {
    id: row.id,
    fromTxId: row.from_tx_id,
    toTxId: row.to_tx_id,
    fromWalletId: row.from_wallet_id,
    toWalletId: row.to_wallet_id,
    fromAmountMinor: row.from_amount_minor,
    toAmountMinor: row.to_amount_minor,
    fromCurrency: row.from_currency,
    toCurrency: row.to_currency,
    rate: row.rate,
    usdVesRate: row.usd_ves_rate,
    createdAt: row.created_at,
  };
}

export async function listTransfers(ctx?: DbTransaction): Promise<Transfer[]> {
  const db = ctx ?? (await getDatabase());
  const rows = await db.query<TransferRow>('SELECT * FROM transfers ORDER BY created_at DESC');
  return rows.map(mapTransfer);
}

export async function findTransfer(id: string, ctx?: DbTransaction): Promise<Transfer | null> {
  const db = ctx ?? (await getDatabase());
  const rows = await db.query<TransferRow>('SELECT * FROM transfers WHERE id = ?', [id]);
  const row = rows[0];
  return row ? mapTransfer(row) : null;
}

export async function insertTransfer(transfer: Transfer, ctx?: DbTransaction): Promise<void> {
  const db = ctx ?? (await getDatabase());
  await db.execute(
    `INSERT INTO transfers
       (id, from_tx_id, to_tx_id, from_wallet_id, to_wallet_id, from_amount_minor,
        to_amount_minor, from_currency, to_currency, rate, usd_ves_rate, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      transfer.id,
      transfer.fromTxId,
      transfer.toTxId,
      transfer.fromWalletId,
      transfer.toWalletId,
      transfer.fromAmountMinor,
      transfer.toAmountMinor,
      transfer.fromCurrency,
      transfer.toCurrency,
      transfer.rate,
      transfer.usdVesRate,
      transfer.createdAt,
    ],
  );
}

/** Al borrar la transferencia, ON DELETE CASCADE elimina sus dos movimientos. */
export async function deleteTransfer(id: string, ctx?: DbTransaction): Promise<void> {
  const db = ctx ?? (await getDatabase());
  await db.execute('DELETE FROM transfers WHERE id = ?', [id]);
}
