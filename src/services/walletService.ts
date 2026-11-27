import { getDatabase } from '@/database/connection';
import type { DbTransaction } from '@/database/types';
import {
  countWalletMovements,
  deleteWallet,
  findWallet,
  insertWallet,
  listWalletsWithBalance,
  nextSortOrder,
  setWalletStatus,
  updateWallet,
} from '@/repositories/walletRepository';
import { insertTransaction } from '@/repositories/transactionRepository';
import { walletInputSchema, type WalletInput } from '@/schemas/finance';
import type { Wallet, WalletWithBalance } from '@/types/finance';
import { newId } from '@/utils/id';
import { nowIso } from '@/utils/dates';
import { amountToMinor } from '@/utils/money';

export async function listWallets(): Promise<WalletWithBalance[]> {
  return listWalletsWithBalance();
}

export async function createWallet(input: WalletInput): Promise<Wallet> {
  const data = walletInputSchema.parse(input);
  const database = await getDatabase();
  const wallet: Wallet = {
    id: newId(),
    name: data.name,
    currency: data.currency,
    initialBalanceMinor: amountToMinor(data.initialBalance),
    createdAt: nowIso(),
    status: 'active',
    sortOrder: await nextSortOrder(),
  };
  await insertWallet(wallet, database);
  return wallet;
}

export async function editWallet(id: string, input: WalletInput): Promise<void> {
  const data = walletInputSchema.parse(input);
  const database = await getDatabase();
  await database.transaction(async (tx: DbTransaction) => {
    const wallet = await findWallet(id, tx);
    if (!wallet) throw new Error('La cartera no existe');
    const movementCount = await countWalletMovements(id, tx);
    if (movementCount > 0 && wallet.currency !== data.currency) {
      throw new Error('No se puede cambiar la moneda de una cartera con movimientos');
    }
    wallet.name = data.name;
    wallet.currency = data.currency;
    await updateWallet(wallet, tx);
  });
}

export async function archiveWallet(id: string, archived: boolean): Promise<void> {
  await setWalletStatus(id, archived ? 'archived' : 'active');
}

/** Solo permite eliminar carteras sin movimientos; nunca deja huérfanos. */
export async function removeWallet(id: string): Promise<void> {
  const database = await getDatabase();
  await database.transaction(async (tx) => {
    const wallet = await findWallet(id, tx);
    if (!wallet) throw new Error('La cartera no existe');
    if ((await countWalletMovements(id, tx)) > 0) {
      throw new Error('La cartera tiene movimientos: archívala en lugar de eliminarla');
    }
    await deleteWallet(id, tx);
  });
}

/**
 * Ajuste manual de saldo: se registra como movimiento `adjustment`, nunca se
 * modifica silenciosamente el saldo inicial.
 */
export async function adjustWalletBalance(
  id: string,
  targetBalanceMinor: number,
  description: string,
): Promise<void> {
  const database = await getDatabase();
  await database.transaction(async (tx) => {
    const wallet = await findWallet(id, tx);
    if (!wallet) throw new Error('La cartera no existe');
    if (wallet.status !== 'active') throw new Error('No se puede ajustar una cartera archivada');
    const balances = await listWalletsWithBalance(tx);
    const current = balances.find((entry) => entry.id === id)?.balanceMinor ?? wallet.initialBalanceMinor;
    const delta = targetBalanceMinor - current;
    if (delta === 0) throw new Error('El saldo ya es el indicado');
    const timestamp = nowIso();
    await insertTransaction(
      {
        id: newId(),
        walletId: id,
        type: 'adjustment',
        amountMinor: delta,
        currency: wallet.currency,
        description: description.trim() || 'Ajuste de saldo',
        categoryId: null,
        notes: 'Ajuste manual de saldo',
        occurredAt: timestamp,
        createdAt: timestamp,
        updatedAt: timestamp,
        transferId: null,
      },
      tx,
    );
  });
}
