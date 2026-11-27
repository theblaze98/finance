import { getCurrentRate } from '@/repositories/rateRepository';
import { getSettings } from '@/repositories/settingsRepository';
import { getTransactions } from '@/services/transactionService';
import { consolidate, type ConsolidatedTotals } from '@/services/moneyService';
import { listWallets } from '@/services/walletService';
import type {
  CategorySlice,
  Currency,
  EquityPoint,
  PeriodTotals,
  TransactionWithDetails,
  WalletWithBalance,
} from '@/types/finance';
import {
  dayKey,
  endOfMonthIso,
  monthKey,
  startOfMonthIso,
  weekKey,
} from '@/utils/dates';
import { displayAmount } from '@/services/moneyService';

export interface ComparisonPoint {
  label: string;
  key: string;
  incomeMinor: number;
  expenseMinor: number;
}

export interface DashboardData {
  rate: string;
  displayCurrency: Currency;
  totals: ConsolidatedTotals;
  monthly: PeriodTotals;
  wallets: WalletWithBalance[];
  recent: TransactionWithDetails[];
  categories: CategorySlice[];
  comparison: ComparisonPoint[];
  equity: EquityPoint[];
}

export interface GroupedSummary extends PeriodTotals {
  key: string;
  label: string;
}

const FALLBACK_COLORS = ['#fafafa', '#a1a1aa', '#71717a', '#52525b', '#3f3f46', '#27272a', '#18181b'];

function emptyTotals(): PeriodTotals {
  return { incomeMinor: 0, expenseMinor: 0, netMinor: 0, count: 0 };
}

function totalsFor(
  transactions: readonly TransactionWithDetails[],
  display: Currency,
  rate: string,
): PeriodTotals {
  const result = emptyTotals();
  for (const transaction of transactions) {
    if (transaction.type !== 'income' && transaction.type !== 'expense') continue;
    const value = displayAmount(Math.abs(transaction.amountMinor), transaction.currency, display, rate);
    if (transaction.type === 'income') result.incomeMinor += value;
    else result.expenseMinor += value;
    result.count += 1;
  }
  result.netMinor = result.incomeMinor - result.expenseMinor;
  return result;
}

function lastMonthKeys(count: number): string[] {
  const now = new Date();
  const keys: string[] = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    keys.push(new Date(Date.UTC(now.getFullYear(), now.getMonth() - offset, 1)).toISOString().slice(0, 7));
  }
  return keys;
}

function monthEndIso(key: string): string {
  const [year, month] = key.split('-').map(Number);
  return new Date(Date.UTC(year ?? 1970, (month ?? 1), 0, 23, 59, 59, 999)).toISOString();
}

function monthLabel(key: string): string {
  const [year, month] = key.split('-').map(Number);
  return new Intl.DateTimeFormat('es-VE', { month: 'short' }).format(
    new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, 1)),
  );
}

export async function getDashboardData(): Promise<DashboardData> {
  const [settings, rateRow, wallets, transactions] = await Promise.all([
    getSettings(),
    getCurrentRate(),
    listWallets(),
    getTransactions(),
  ]);
  const rate = rateRow.usdToVes;
  const display = settings.displayCurrency;
  const from = startOfMonthIso();
  const to = endOfMonthIso();
  const monthlyTransactions = transactions.filter(
    (transaction) => transaction.occurredAt >= from && transaction.occurredAt <= to,
  );

  const categoryMap = new Map<string, number>();
  for (const transaction of monthlyTransactions) {
    if (transaction.type !== 'expense') continue;
    const key = transaction.categoryId ?? 'sin-categoria';
    const value = displayAmount(Math.abs(transaction.amountMinor), transaction.currency, display, rate);
    categoryMap.set(key, (categoryMap.get(key) ?? 0) + value);
  }
  const categories: CategorySlice[] = Array.from(categoryMap.entries())
    .map(([key, totalMinor], index) => {
      const first = monthlyTransactions.find(
        (transaction) => (transaction.categoryId ?? 'sin-categoria') === key && transaction.type === 'expense',
      );
      return {
        categoryId: key === 'sin-categoria' ? null : key,
        name: first?.categoryName ?? 'Sin categoría',
        totalMinor,
        color: first?.categoryColor ?? FALLBACK_COLORS[index % FALLBACK_COLORS.length] ?? '#64748b',
      };
    })
    .sort((left, right) => right.totalMinor - left.totalMinor);

  const monthKeys = lastMonthKeys(6);
  const comparison: ComparisonPoint[] = monthKeys.map((key) => {
    const subset = transactions.filter((transaction) => monthKey(transaction.occurredAt) === key);
    const totals = totalsFor(subset, display, rate);
    return {
      key,
      label: monthLabel(key),
      incomeMinor: totals.incomeMinor,
      expenseMinor: totals.expenseMinor,
    };
  });

  const equity = await getEquityPoints();

  return {
    rate,
    displayCurrency: display,
    totals: consolidate(wallets, rate),
    monthly: totalsFor(monthlyTransactions, display, rate),
    wallets,
    recent: transactions.slice(0, 8),
    categories,
    comparison,
    equity,
  };
}

/** Serie mensual del patrimonio consolidado con la tasa actual, sin mutar registros históricos. */
export async function getEquityPoints(): Promise<EquityPoint[]> {
  const [settings, rateRow, wallets] = await Promise.all([
    getSettings(),
    getCurrentRate(),
    listWallets(),
  ]);
  const display = settings.displayCurrency;
  const rate = rateRow.usdToVes;
  const points: EquityPoint[] = [];

  for (const key of lastMonthKeys(6)) {
    const limit = monthEndIso(key);
    let totalMinor = 0;
    for (const wallet of wallets) {
      const balance = await balanceAt(wallet, limit);
      totalMinor += displayAmount(balance, wallet.currency, display, rate);
    }
    points.push({
      date: key,
      usdMinor: displayAmount(totalMinor, display, 'USD', rate),
      vesMinor: displayAmount(totalMinor, display, 'VES', rate),
    });
  }

  return points;
}

async function balanceAt(wallet: WalletWithBalance, limitIso: string): Promise<number> {
  const transactions = await getTransactions({ fromDate: null, toDate: limitIso, search: '', type: 'all', walletId: wallet.id, categoryId: 'all' });
  return transactions.reduce((balance, transaction) => balance + transaction.amountMinor, wallet.initialBalanceMinor);
}

export async function getPeriodSummary(
  fromIso: string,
  toIso: string,
): Promise<PeriodTotals> {
  const [settings, rateRow, transactions] = await Promise.all([
    getSettings(),
    getCurrentRate(),
    getTransactions(),
  ]);
  const subset = transactions.filter(
    (transaction) => transaction.occurredAt >= fromIso && transaction.occurredAt <= toIso,
  );
  return totalsFor(subset, settings.displayCurrency, rateRow.usdToVes);
}

export async function getGroupedSummaries(
  period: 'day' | 'week' | 'month',
  limit = 12,
): Promise<GroupedSummary[]> {
  const [settings, rateRow, transactions] = await Promise.all([
    getSettings(),
    getCurrentRate(),
    getTransactions(),
  ]);
  const groups = new Map<string, TransactionWithDetails[]>();
  for (const transaction of transactions) {
    if (transaction.type !== 'income' && transaction.type !== 'expense') continue;
    const key = period === 'day' ? dayKey(transaction.occurredAt) : period === 'week' ? weekKey(transaction.occurredAt) : monthKey(transaction.occurredAt);
    const group = groups.get(key) ?? [];
    group.push(transaction);
    groups.set(key, group);
  }
  return Array.from(groups.entries())
    .sort(([left], [right]) => right.localeCompare(left))
    .slice(0, limit)
    .map(([key, group]) => ({
      key,
      label: period === 'month' ? monthLabel(key) : key,
      ...totalsFor(group, settings.displayCurrency, rateRow.usdToVes),
    }))
    .reverse();
}

export async function getCategoryBreakdown(
  fromIso: string,
  toIso: string,
): Promise<CategorySlice[]> {
  const [settings, rateRow, transactions] = await Promise.all([
    getSettings(),
    getCurrentRate(),
    getTransactions(),
  ]);
  const subset = transactions.filter(
    (transaction) =>
      transaction.type === 'expense' &&
      transaction.occurredAt >= fromIso &&
      transaction.occurredAt <= toIso,
  );
  const map = new Map<string, { name: string; color: string; total: number }>();
  for (const transaction of subset) {
    const key = transaction.categoryId ?? 'sin-categoria';
    const value = displayAmount(Math.abs(transaction.amountMinor), transaction.currency, settings.displayCurrency, rateRow.usdToVes);
    const entry = map.get(key) ?? {
      name: transaction.categoryName ?? 'Sin categoría',
      color: transaction.categoryColor ?? '#64748b',
      total: 0,
    };
    entry.total += value;
    map.set(key, entry);
  }
  return Array.from(map.entries())
    .map(([key, entry]) => ({
      categoryId: key === 'sin-categoria' ? null : key,
      name: entry.name,
      color: entry.color,
      totalMinor: entry.total,
    }))
    .sort((left, right) => right.totalMinor - left.totalMinor);
}
