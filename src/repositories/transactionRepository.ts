import { getDatabase } from '@/database/connection';
import type { DbTransaction, DbValue } from '@/database/types';
import type {
  Transaction,
  TransactionFilter,
  TransactionRow,
  TransactionWithDetails,
} from '@/types/finance';

interface TransactionDetailRow extends TransactionRow {
  wallet_name: string;
  wallet_currency: 'VES' | 'USD';
  category_name: string | null;
  category_color: string | null;
}

function mapTransaction(row: TransactionRow): Transaction {
  return {
    id: row.id,
    walletId: row.wallet_id,
    type: row.type,
    amountMinor: row.amount_minor,
    currency: row.currency,
    description: row.description,
    categoryId: row.category_id,
    notes: row.notes,
    occurredAt: row.occurred_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    transferId: row.transfer_id,
  };
}

function mapDetail(row: TransactionDetailRow): TransactionWithDetails {
  return {
    ...mapTransaction(row),
    walletName: row.wallet_name,
    walletCurrency: row.wallet_currency,
    categoryName: row.category_name,
    categoryColor: row.category_color,
  };
}

export const EMPTY_FILTER: TransactionFilter = {
  search: '',
  type: 'all',
  walletId: 'all',
  categoryId: 'all',
  fromDate: null,
  toDate: null,
};

export async function listTransactions(
  filter: TransactionFilter = EMPTY_FILTER,
  ctx?: DbTransaction,
): Promise<TransactionWithDetails[]> {
  const db = ctx ?? (await getDatabase());
  const clauses: string[] = [];
  const values: DbValue[] = [];

  const search = filter.search.trim();
  if (search) {
    clauses.push(`(t.description LIKE ? OR COALESCE(t.notes, '') LIKE ?)`);
    values.push(`%${search}%`, `%${search}%`);
  }
  if (filter.type === 'non_transfer') {
    clauses.push(`t.type IN ('income','expense','adjustment')`);
  } else if (filter.type !== 'all') {
    clauses.push('t.type = ?');
    values.push(filter.type);
  }
  if (filter.walletId !== 'all') {
    clauses.push('t.wallet_id = ?');
    values.push(filter.walletId);
  }
  if (filter.categoryId !== 'all') {
    clauses.push('t.category_id = ?');
    values.push(filter.categoryId);
  }
  if (filter.fromDate) {
    clauses.push('t.occurred_at >= ?');
    values.push(filter.fromDate.length === 10 ? `${filter.fromDate}T00:00:00.000Z` : filter.fromDate);
  }
  if (filter.toDate) {
    clauses.push('t.occurred_at <= ?');
    values.push(filter.toDate.length === 10 ? `${filter.toDate}T23:59:59.999Z` : filter.toDate);
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = await db.query<TransactionDetailRow>(
    `SELECT t.*, w.name AS wallet_name, w.currency AS wallet_currency,
            c.name AS category_name, c.color AS category_color
     FROM transactions t
     JOIN wallets w ON w.id = t.wallet_id
     LEFT JOIN categories c ON c.id = t.category_id
     ${where}
     ORDER BY t.occurred_at DESC, t.created_at DESC
     LIMIT 1000`,
    values,
  );
  return rows.map(mapDetail);
}

export async function findTransaction(
  id: string,
  ctx?: DbTransaction,
): Promise<Transaction | null> {
  const db = ctx ?? (await getDatabase());
  const rows = await db.query<TransactionRow>('SELECT * FROM transactions WHERE id = ?', [id]);
  const row = rows[0];
  return row ? mapTransaction(row) : null;
}

export async function insertTransaction(transaction: Transaction, ctx?: DbTransaction): Promise<void> {
  const db = ctx ?? (await getDatabase());
  await db.execute(
    `INSERT INTO transactions
       (id, wallet_id, type, amount_minor, currency, description, category_id,
        notes, occurred_at, created_at, updated_at, transfer_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      transaction.id,
      transaction.walletId,
      transaction.type,
      transaction.amountMinor,
      transaction.currency,
      transaction.description,
      transaction.categoryId,
      transaction.notes,
      transaction.occurredAt,
      transaction.createdAt,
      transaction.updatedAt,
      transaction.transferId,
    ],
  );
}

export async function updateTransaction(transaction: Transaction, ctx?: DbTransaction): Promise<void> {
  const db = ctx ?? (await getDatabase());
  await db.execute(
    `UPDATE transactions SET
       wallet_id = ?, type = ?, amount_minor = ?, currency = ?, description = ?,
       category_id = ?, notes = ?, occurred_at = ?, updated_at = ?
     WHERE id = ?`,
    [
      transaction.walletId,
      transaction.type,
      transaction.amountMinor,
      transaction.currency,
      transaction.description,
      transaction.categoryId,
      transaction.notes,
      transaction.occurredAt,
      transaction.updatedAt,
      transaction.id,
    ],
  );
}

export async function deleteTransaction(id: string, ctx?: DbTransaction): Promise<void> {
  const db = ctx ?? (await getDatabase());
  await db.execute('DELETE FROM transactions WHERE id = ?', [id]);
}

export async function findTransactionsByTransfer(
  transferId: string,
  ctx?: DbTransaction,
): Promise<Transaction[]> {
  const db = ctx ?? (await getDatabase());
  const rows = await db.query<TransactionRow>(
    'SELECT * FROM transactions WHERE transfer_id = ?',
    [transferId],
  );
  return rows.map(mapTransaction);
}
