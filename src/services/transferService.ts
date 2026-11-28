import { getDatabase } from '@/database/connection';
import type { DbTransaction } from '@/database/types';
import { getCurrentRate } from '@/repositories/rateRepository';
import { findWallet, listWalletsWithBalance } from '@/repositories/walletRepository';
import {
  deleteTransfer,
  findTransfer,
  insertTransfer,
  listTransfers,
} from '@/repositories/transferRepository';
import { deleteTransaction, insertTransaction } from '@/repositories/transactionRepository';
import { transferInputSchema, type TransferInput } from '@/schemas/finance';
import type { Transaction, Transfer } from '@/types/finance';
import { amountToMinor, convertMinor, rateBetween, toStoredMinor } from '@/utils/money';
import { newId } from '@/utils/id';
import { nowIso, toIso } from '@/utils/dates';

/**
 * Crea la transferencia completa en UNA transacción SQLite: dos movimientos
 * enlazados + la fila con la tasa aplicada. Si algo falla, no queda media transferencia.
 */
export async function createTransfer(input: TransferInput): Promise<Transfer> {
  const data = transferInputSchema.parse(input);
  const database = await getDatabase();

  return database.transaction(async (tx: DbTransaction) => {
    const from = await findWallet(data.fromWalletId, tx);
    const to = await findWallet(data.toWalletId, tx);
    if (!from || !to) throw new Error('Una de las carteras no existe');
    if (from.status !== 'active' || to.status !== 'active') {
      throw new Error('No se puede transferir desde o hacia una cartera archivada');
    }

    const sent = amountToMinor(data.amount);
    const balances = await listWalletsWithBalance(tx);
    const available = balances.find((wallet) => wallet.id === from.id)?.balanceMinor ?? 0;
    if (available < sent) throw new Error('Saldo insuficiente en la cartera de origen');

    const rateRow = await getCurrentRate(tx);
    const appliedRate = rateBetween(from.currency, to.currency, rateRow.usdToVes);
    const received = toStoredMinor(convertMinor(sent, appliedRate));
    if (received <= 0) throw new Error('El monto recibido debe ser mayor a cero');

    const id = newId();
    const timestamp = nowIso();
    const note = data.description?.trim() || undefined;
    const out: Transaction = {
      id: newId(),
      walletId: from.id,
      type: 'transfer_out',
      amountMinor: -sent,
      currency: from.currency,
      description: note ?? `Transferencia a ${to.name}`,
      categoryId: null,
      notes: `1 ${from.currency} = ${appliedRate} ${to.currency}`,
      occurredAt: toIso(data.occurredAt),
      createdAt: timestamp,
      updatedAt: timestamp,
      transferId: id,
    };
    const incoming: Transaction = {
      id: newId(),
      walletId: to.id,
      type: 'transfer_in',
      amountMinor: received,
      currency: to.currency,
      description: note ?? `Transferencia desde ${from.name}`,
      categoryId: null,
      notes: `1 ${from.currency} = ${appliedRate} ${to.currency}`,
      occurredAt: toIso(data.occurredAt),
      createdAt: timestamp,
      updatedAt: timestamp,
      transferId: id,
    };
    const transfer: Transfer = {
      id,
      fromTxId: out.id,
      toTxId: incoming.id,
      fromWalletId: from.id,
      toWalletId: to.id,
      fromAmountMinor: sent,
      toAmountMinor: received,
      fromCurrency: from.currency,
      toCurrency: to.currency,
      rate: appliedRate,
      usdVesRate: rateRow.usdToVes,
      createdAt: timestamp,
    };

    await insertTransaction(out, tx);
    await insertTransaction(incoming, tx);
    await insertTransfer(transfer, tx);
    return transfer;
  });
}

/** Borra las dos patas y la transferencia en una sola transacción atómica. */
export async function removeTransfer(id: string): Promise<void> {
  const database = await getDatabase();
  await database.transaction(async (tx) => {
    const transfer = await findTransfer(id, tx);
    if (!transfer) throw new Error('La transferencia no existe');
    await deleteTransaction(transfer.fromTxId, tx);
    await deleteTransaction(transfer.toTxId, tx);
    await deleteTransfer(id, tx);
  });
}

export async function getTransfers(): Promise<Transfer[]> {
  return listTransfers();
}

export async function getTransfer(id: string): Promise<Transfer | null> {
  return findTransfer(id);
}
