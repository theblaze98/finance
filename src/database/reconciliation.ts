import type { Database } from '@/database/types';

export interface IntegrityIssue {
  code: 'BALANCE_MISMATCH' | 'TRANSFER_PAIR_INVALID' | 'ORPHAN_TRANSFER';
  detail: string;
}

interface BalanceRow {
  wallet_id: string;
  balance_minor: number;
}

interface TransferCheckRow {
  id: string;
  from_amount_minor: number;
  to_amount_minor: number;
  from_currency: string;
  to_currency: string;
  from_tx_amount: number | null;
  to_tx_amount: number | null;
  from_tx_currency: string | null;
  to_tx_currency: string | null;
}

/**
 * Reconstruye cada saldo desde el saldo inicial y sus movimientos, y valida las
 * transferencias. Se ejecuta tras importar backups y en la suite de pruebas.
 */
export async function verifyIntegrity(database: Database): Promise<IntegrityIssue[]> {
  const issues: IntegrityIssue[] = [];

  const balances = await database.query<BalanceRow>(
    'SELECT wallet_id, balance_minor FROM v_wallet_balances',
  );
  for (const balance of balances) {
    const rebuilt = await database.query<{ total: number | null }>(
      'SELECT SUM(amount_minor) AS total FROM transactions WHERE wallet_id = ?',
      [balance.wallet_id],
    );
    const initial = await database.query<{ initial_balance_minor: number }>(
      'SELECT initial_balance_minor FROM wallets WHERE id = ?',
      [balance.wallet_id],
    );
    const expected = (initial[0]?.initial_balance_minor ?? 0) + (rebuilt[0]?.total ?? 0);
    if (expected !== balance.balance_minor) {
      issues.push({
        code: 'BALANCE_MISMATCH',
        detail: `Cartera ${balance.wallet_id}: esperado ${expected}, calculado ${balance.balance_minor}`,
      });
    }
  }

  const transfers = await database.query<TransferCheckRow>(
    `SELECT t.id, t.from_amount_minor, t.to_amount_minor, t.from_currency, t.to_currency,
            ft.amount_minor AS from_tx_amount, tt.amount_minor AS to_tx_amount,
            ft.currency AS from_tx_currency, tt.currency AS to_tx_currency
     FROM transfers t
     LEFT JOIN transactions ft ON ft.id = t.from_tx_id
     LEFT JOIN transactions tt ON tt.id = t.to_tx_id`,
  );
  for (const transfer of transfers) {
    if (transfer.from_tx_amount === null || transfer.to_tx_amount === null) {
      issues.push({ code: 'ORPHAN_TRANSFER', detail: `Transferencia ${transfer.id} sin ambas patas` });
      continue;
    }
    const valid =
      transfer.from_tx_amount === -transfer.from_amount_minor &&
      transfer.to_tx_amount === transfer.to_amount_minor &&
      transfer.from_tx_currency === transfer.from_currency &&
      transfer.to_tx_currency === transfer.to_currency;
    if (!valid) {
      issues.push({ code: 'TRANSFER_PAIR_INVALID', detail: `Transferencia ${transfer.id} inconsistente` });
    }
  }

  const orphans = await database.query<{ count: number }>(
    `SELECT COUNT(*) AS count FROM transactions
     WHERE type IN ('transfer_out','transfer_in') AND transfer_id IS NULL`,
  );
  if ((orphans[0]?.count ?? 0) > 0) {
    issues.push({ code: 'ORPHAN_TRANSFER', detail: 'Existen movimientos de transferencia sin vínculo' });
  }

  return issues;
}
