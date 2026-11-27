import { getDatabase } from '@/database/connection';
import type { DbTransaction } from '@/database/types';
import type {
  Wallet,
  WalletBalance,
  WalletRow,
  WalletStatus,
  WalletWithBalance,
} from '@/types/finance';

function mapWallet(row: WalletRow): Wallet {
  return {
    id: row.id,
    name: row.name,
    currency: row.currency,
    initialBalanceMinor: row.initial_balance_minor,
    createdAt: row.created_at,
    status: row.status,
    sortOrder: row.sort_order,
  };
}

export async function listWallets(ctx?: DbTransaction): Promise<Wallet[]> {
  const db = ctx ?? (await getDatabase());
  const rows = await db.query<WalletRow>(
    'SELECT * FROM wallets ORDER BY sort_order ASC, created_at ASC',
  );
  return rows.map(mapWallet);
}

export async function findWallet(id: string, ctx?: DbTransaction): Promise<Wallet | null> {
  const db = ctx ?? (await getDatabase());
  const rows = await db.query<WalletRow>('SELECT * FROM wallets WHERE id = ?', [id]);
  const row = rows[0];
  return row ? mapWallet(row) : null;
}

export async function insertWallet(wallet: Wallet, ctx?: DbTransaction): Promise<void> {
  const db = ctx ?? (await getDatabase());
  await db.execute(
    `INSERT INTO wallets (id, name, currency, initial_balance_minor, created_at, status, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      wallet.id,
      wallet.name,
      wallet.currency,
      wallet.initialBalanceMinor,
      wallet.createdAt,
      wallet.status,
      wallet.sortOrder,
    ],
  );
}

export async function updateWallet(wallet: Wallet, ctx?: DbTransaction): Promise<void> {
  const db = ctx ?? (await getDatabase());
  await db.execute(
    `UPDATE wallets SET name = ?, currency = ?, sort_order = ? WHERE id = ?`,
    [wallet.name, wallet.currency, wallet.sortOrder, wallet.id],
  );
}

export async function setWalletStatus(
  id: string,
  status: WalletStatus,
  ctx?: DbTransaction,
): Promise<void> {
  const db = ctx ?? (await getDatabase());
  await db.execute('UPDATE wallets SET status = ? WHERE id = ?', [status, id]);
}

export async function deleteWallet(id: string, ctx?: DbTransaction): Promise<void> {
  const db = ctx ?? (await getDatabase());
  await db.execute('DELETE FROM wallets WHERE id = ?', [id]);
}

export async function countWalletMovements(id: string, ctx?: DbTransaction): Promise<number> {
  const db = ctx ?? (await getDatabase());
  const rows = await db.query<{ count: number }>(
    'SELECT COUNT(*) AS count FROM transactions WHERE wallet_id = ?',
    [id],
  );
  return rows[0]?.count ?? 0;
}

export async function listBalances(ctx?: DbTransaction): Promise<WalletBalance[]> {
  const db = ctx ?? (await getDatabase());
  const rows = await db.query<{ wallet_id: string; balance_minor: number }>(
    'SELECT wallet_id, balance_minor FROM v_wallet_balances',
  );
  return rows.map((row) => ({ walletId: row.wallet_id, balanceMinor: row.balance_minor }));
}

export async function listWalletsWithBalance(ctx?: DbTransaction): Promise<WalletWithBalance[]> {
  const wallets = await listWallets(ctx);
  const balances = await listBalances(ctx);
  const byId = new Map(balances.map((balance) => [balance.walletId, balance.balanceMinor]));
  return wallets.map((wallet) => ({ ...wallet, balanceMinor: byId.get(wallet.id) ?? wallet.initialBalanceMinor }));
}

export async function nextSortOrder(ctx?: DbTransaction): Promise<number> {
  const db = ctx ?? (await getDatabase());
  const rows = await db.query<{ next_order: number }>(
    'SELECT COALESCE(MAX(sort_order), -1) + 1 AS next_order FROM wallets',
  );
  return rows[0]?.next_order ?? 0;
}
