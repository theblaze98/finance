import { getDatabase } from '@/database/connection';
import type { DbTransaction } from '@/database/types';
import { findWallet } from '@/repositories/walletRepository';
import {
  deleteTransaction,
  findTransaction,
  insertTransaction,
  listTransactions,
  updateTransaction,
} from '@/repositories/transactionRepository';
import { transactionInputSchema, type TransactionInput } from '@/schemas/finance';
import type { Transaction, TransactionFilter, TransactionWithDetails } from '@/types/finance';
import { amountToMinor } from '@/utils/money';
import { newId } from '@/utils/id';
import { nowIso, toIso } from '@/utils/dates';

function signedAmount(input: TransactionInput): number {
  const magnitude = amountToMinor(input.amount);
  if (input.type === 'expense') return -magnitude;
  if (input.type === 'adjustment' && input.direction === 'decrease') return -magnitude;
  return magnitude;
}

async function resolveWallet(walletId: string, tx?: DbTransaction) {
  const wallet = await findWallet(walletId, tx);
  if (!wallet) throw new Error('La cartera no existe');
  if (wallet.status !== 'active') throw new Error('La cartera está archivada');
  return wallet;
}

export async function createTransaction(input: TransactionInput): Promise<Transaction> {
  const data = transactionInputSchema.parse(input);
  const wallet = await resolveWallet(data.walletId);
  const timestamp = nowIso();
  const transaction: Transaction = {
    id: newId(),
    walletId: wallet.id,
    type: data.type,
    amountMinor: signedAmount(data),
    currency: wallet.currency,
    description: data.description,
    categoryId: data.categoryId,
    notes: data.notes,
    occurredAt: toIso(data.occurredAt),
    createdAt: timestamp,
    updatedAt: timestamp,
    transferId: null,
  };
  await insertTransaction(transaction);
  return transaction;
}

export async function editTransaction(id: string, input: TransactionInput): Promise<void> {
  const data = transactionInputSchema.parse(input);
  const database = await getDatabase();
  await database.transaction(async (tx) => {
    const current = await findTransaction(id, tx);
    if (!current) throw new Error('El movimiento no existe');
    if (current.transferId !== null) {
      throw new Error('Los movimientos de una transferencia se editan desde la transferencia');
    }
    const wallet = await resolveWallet(data.walletId, tx);
    await updateTransaction(
      {
        ...current,
        walletId: wallet.id,
        type: data.type,
        amountMinor: signedAmount(data),
        currency: wallet.currency,
        description: data.description,
        categoryId: data.categoryId,
        notes: data.notes,
        occurredAt: toIso(data.occurredAt),
        updatedAt: nowIso(),
      },
      tx,
    );
  });
}

export async function removeTransaction(id: string): Promise<void> {
  const database = await getDatabase();
  await database.transaction(async (tx) => {
    const transaction = await findTransaction(id, tx);
    if (!transaction) throw new Error('El movimiento no existe');
    if (transaction.transferId !== null) {
      throw new Error('Elimina la transferencia desde el detalle de transferencias');
    }
    await deleteTransaction(id, tx);
  });
}

export async function getTransactions(
  filter?: TransactionFilter,
): Promise<TransactionWithDetails[]> {
  return listTransactions(filter);
}
