import { createRequire } from 'node:module';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createWebDatabase } from '@/database/adapters/webAdapter';
import { initializeDatabase, setTestDatabase } from '@/database/connection';
import { verifyIntegrity } from '@/database/reconciliation';
import type { Database } from '@/database/types';
import { createWallet, removeWallet, adjustWalletBalance } from '@/services/walletService';
import {
  createTransaction,
  editTransaction,
  getTransactions,
  removeTransaction,
} from '@/services/transactionService';
import { createTransfer, getTransfers, removeTransfer } from '@/services/transferService';
import { getRateValue, setRate } from '@/services/rateService';
import { exportBackup, importBackup, resetApp } from '@/services/backupService';
import { getPeriodSummary } from '@/services/statsService';
import { endOfMonthIso, nowIso, startOfMonthIso } from '@/utils/dates';
import { listWalletsWithBalance } from '@/repositories/walletRepository';

const require = createRequire(import.meta.url);
const wasmPath = require.resolve('sql.js/dist/sql-wasm.wasm');
let database: Database;

beforeEach(async () => {
  database = await createWebDatabase({ wasmPath });
  await initializeDatabase({ database });
});

afterEach(async () => {
  setTestDatabase(null);
  await database.close();
});

describe('base de datos y migraciones', () => {
  it('aplica la migración inicial con claves foráneas activas', async () => {
    const migrations = await database.query<{ version: number }>('SELECT version FROM schema_migrations');
    expect(migrations.map((row) => row.version)).toEqual([1]);
    const foreignKeys = await database.query<{ foreign_keys: number }>('PRAGMA foreign_keys');
    expect(foreignKeys[0]?.foreign_keys).toBe(1);
    const categories = await database.query<{ count: number }>('SELECT COUNT(*) AS count FROM categories');
    expect(categories[0]?.count).toBe(12);
  });
});

describe('carteras y movimientos', () => {
  it('reconstruye el saldo desde el saldo inicial y sus movimientos', async () => {
    const wallet = await createWallet({ name: 'Efectivo USD', currency: 'USD', initialBalance: '100' });
    await createTransaction({
      type: 'income', walletId: wallet.id, amount: '50.25', direction: 'increase',
      description: 'Venta', categoryId: null, occurredAt: nowIso(), notes: null,
    });
    await createTransaction({
      type: 'expense', walletId: wallet.id, amount: '10.25', direction: 'increase',
      description: 'Almuerzo', categoryId: null, occurredAt: nowIso(), notes: null,
    });
    const balances = await listWalletsWithBalance();
    expect(balances[0]?.balanceMinor).toBe(14000);
    expect(await verifyIntegrity(database)).toEqual([]);
  });

  it('actualiza el saldo al editar y al eliminar un movimiento', async () => {
    const wallet = await createWallet({ name: 'Banco', currency: 'USD', initialBalance: '0' });
    const income = await createTransaction({
      type: 'income', walletId: wallet.id, amount: '100', direction: 'increase',
      description: 'Salario', categoryId: null, occurredAt: nowIso(), notes: null,
    });
    await editTransaction(income.id, {
      type: 'income', walletId: wallet.id, amount: '80', direction: 'increase',
      description: 'Salario corregido', categoryId: null, occurredAt: nowIso(), notes: null,
    });
    expect((await listWalletsWithBalance())[0]?.balanceMinor).toBe(8000);
    await removeTransaction(income.id);
    expect((await listWalletsWithBalance())[0]?.balanceMinor).toBe(0);
  });

  it('registra los ajustes de saldo en el historial', async () => {
    const wallet = await createWallet({ name: 'Ahorros', currency: 'USD', initialBalance: '10' });
    await adjustWalletBalance(wallet.id, 5000, 'Conteo físico');
    const movements = await getTransactions();
    expect(movements.some((item) => item.type === 'adjustment' && item.amountMinor === 4000)).toBe(true);
    expect((await listWalletsWithBalance())[0]?.balanceMinor).toBe(5000);
  });

  it('impide eliminar carteras con movimientos', async () => {
    const wallet = await createWallet({ name: 'Efectivo', currency: 'VES', initialBalance: '0' });
    await createTransaction({
      type: 'income', walletId: wallet.id, amount: '10', direction: 'increase',
      description: 'Ingreso', categoryId: null, occurredAt: nowIso(), notes: null,
    });
    await expect(removeWallet(wallet.id)).rejects.toThrow(/arch/i);
  });
});

describe('tasa de cambio e historial', () => {
  it('cambiar la tasa no altera importes ni monedas originales', async () => {
    const wallet = await createWallet({ name: 'Efectivo VES', currency: 'VES', initialBalance: '0' });
    await createTransaction({
      type: 'income', walletId: wallet.id, amount: '1000', direction: 'increase',
      description: 'Venta en bolívares', categoryId: null, occurredAt: nowIso(), notes: null,
    });
    await setRate('500');
    const movements = await getTransactions();
    expect(movements[0]?.amountMinor).toBe(100000);
    expect(movements[0]?.currency).toBe('VES');
    expect(await getRateValue()).toBe('500');
  });
});

describe('transferencias', () => {
  it('guarda la tasa aplicada y no contabiliza ingresos ni gastos', async () => {
    const usd = await createWallet({ name: 'USD', currency: 'USD', initialBalance: '100' });
    const ves = await createWallet({ name: 'VES', currency: 'VES', initialBalance: '0' });
    const transfer = await createTransfer({
      fromWalletId: usd.id, toWalletId: ves.id, amount: '10',
      occurredAt: nowIso(), description: null,
    });
    expect(transfer.rate).toBe('450.0000000000');
    expect(transfer.usdVesRate).toBe('450');
    expect(transfer.toAmountMinor).toBe(450000);
    const balances = await listWalletsWithBalance();
    expect(balances.find((item) => item.id === usd.id)?.balanceMinor).toBe(9000);
    expect(balances.find((item) => item.id === ves.id)?.balanceMinor).toBe(450000);
    const totals = await getPeriodSummary(startOfMonthIso(), endOfMonthIso());
    expect(totals.incomeMinor).toBe(0);
    expect(totals.expenseMinor).toBe(0);
    expect(await verifyIntegrity(database)).toEqual([]);
  });

  it('trunca la conversión al persistir en lugar de redondear al alza', async () => {
    const usd = await createWallet({ name: 'USD', currency: 'USD', initialBalance: '1' });
    const ves = await createWallet({ name: 'VES', currency: 'VES', initialBalance: '0' });
    await setRate('450.123456');
    const transfer = await createTransfer({
      fromWalletId: usd.id, toWalletId: ves.id, amount: '1',
      occurredAt: nowIso(), description: null,
    });
    expect(transfer.rate).toBe('450.1234560000');
    expect(transfer.toAmountMinor).toBe(45012);
    const balances = await listWalletsWithBalance();
    expect(balances.find((item) => item.id === ves.id)?.balanceMinor).toBe(45012);
  });

  it('rechaza una transferencia sin saldo sin dejar registros', async () => {
    const usd = await createWallet({ name: 'USD', currency: 'USD', initialBalance: '1' });
    const ves = await createWallet({ name: 'VES', currency: 'VES', initialBalance: '0' });
    await expect(
      createTransfer({ fromWalletId: usd.id, toWalletId: ves.id, amount: '5', occurredAt: nowIso(), description: null }),
    ).rejects.toThrow(/saldo insuficiente/i);
    expect(await getTransfers()).toHaveLength(0);
    expect((await getTransactions()).filter((item) => item.type.startsWith('transfer'))).toHaveLength(0);
  });

  it('eliminar la transferencia borra sus dos movimientos', async () => {
    const usd = await createWallet({ name: 'USD', currency: 'USD', initialBalance: '20' });
    const ves = await createWallet({ name: 'VES', currency: 'VES', initialBalance: '0' });
    const transfer = await createTransfer({
      fromWalletId: usd.id, toWalletId: ves.id, amount: '5', occurredAt: nowIso(), description: null,
    });
    await removeTransfer(transfer.id);
    expect(await getTransfers()).toHaveLength(0);
    expect((await getTransactions()).filter((item) => item.type.startsWith('transfer'))).toHaveLength(0);
  });
});

describe('copias de seguridad', () => {
  it('exporta, importa y restablece sin perder consistencia', async () => {
    const wallet = await createWallet({ name: 'Cartera', currency: 'USD', initialBalance: '25' });
    await createTransaction({
      type: 'expense', walletId: wallet.id, amount: '5', direction: 'increase',
      description: 'Gasto', categoryId: null, occurredAt: nowIso(), notes: null,
    });
    const json = await exportBackup();
    await resetApp();
    expect(await getTransactions()).toHaveLength(0);
    await importBackup(json);
    expect((await listWalletsWithBalance())[0]?.balanceMinor).toBe(2000);
    expect(await verifyIntegrity(database)).toEqual([]);
  });

  it('conserva saldos negativos al exportar e importar', async () => {
    const wallet = await createWallet({ name: 'Cartera', currency: 'USD', initialBalance: '0' });
    await createTransaction({
      type: 'expense', walletId: wallet.id, amount: '5', direction: 'increase',
      description: 'Gasto mayor al saldo', categoryId: null, occurredAt: nowIso(), notes: null,
    });
    expect((await listWalletsWithBalance())[0]?.balanceMinor).toBe(-500);
    const json = await exportBackup();
    await resetApp();
    await importBackup(json);
    expect((await listWalletsWithBalance())[0]?.balanceMinor).toBe(-500);
    expect(await verifyIntegrity(database)).toEqual([]);
  });

  it('rechaza copias inválidas', async () => {
    await expect(importBackup('{"version": 2}')).rejects.toThrow();
  });
});
