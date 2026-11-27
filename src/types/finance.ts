/** Tipos de dominio. Las filas de BD usan snake_case; el dominio usa camelCase. */

export type Currency = 'VES' | 'USD';
export type WalletStatus = 'active' | 'archived';
export type TransactionType =
  | 'income'
  | 'expense'
  | 'adjustment'
  | 'transfer_out'
  | 'transfer_in';
export type EditableTransactionType = 'income' | 'expense' | 'adjustment';
export type CategoryKind = 'income' | 'expense';
export type ThemeMode = 'light' | 'dark' | 'system';
export type TransferMovementType = 'transfer_out' | 'transfer_in';

export interface Wallet {
  id: string;
  name: string;
  currency: Currency;
  initialBalanceMinor: number;
  createdAt: string;
  status: WalletStatus;
  sortOrder: number;
}

export interface WalletBalance {
  walletId: string;
  balanceMinor: number;
}

export interface WalletWithBalance extends Wallet {
  balanceMinor: number;
}

export interface Category {
  id: string;
  name: string;
  kind: CategoryKind;
  icon: string | null;
  color: string | null;
  isSystem: boolean;
  createdAt: string;
}

export interface Transaction {
  id: string;
  walletId: string;
  type: TransactionType;
  /** Importe CON SIGNO: positivo aumenta el saldo, negativo lo disminuye. */
  amountMinor: number;
  currency: Currency;
  description: string;
  categoryId: string | null;
  notes: string | null;
  occurredAt: string;
  createdAt: string;
  updatedAt: string;
  transferId: string | null;
}

export interface TransactionWithDetails extends Transaction {
  walletName: string;
  walletCurrency: Currency;
  categoryName: string | null;
  categoryColor: string | null;
}

export interface Transfer {
  id: string;
  fromTxId: string;
  toTxId: string;
  fromWalletId: string;
  toWalletId: string;
  fromAmountMinor: number;
  toAmountMinor: number;
  fromCurrency: Currency;
  toCurrency: Currency;
  /** Unidades de `to_currency` por 1 unidad de `from_currency`. */
  rate: string;
  /** Snapshot inmutable de la tasa manual USD→VES en el momento de la transferencia. */
  usdVesRate: string;
  createdAt: string;
}

export interface ExchangeRate {
  id: string;
  usdToVes: string;
  effectiveAt: string;
  note: string | null;
}

export interface AppSettings {
  displayCurrency: Currency;
  defaultWalletCurrency: Currency;
  theme: ThemeMode;
  updatedAt: string;
}

export interface TransactionFilter {
  search: string;
  type: TransactionType | 'all' | 'non_transfer';
  walletId: string | 'all';
  categoryId: string | 'all';
  fromDate: string | null;
  toDate: string | null;
}

export interface PeriodTotals {
  incomeMinor: number;
  expenseMinor: number;
  netMinor: number;
  count: number;
}

export interface CategorySlice {
  categoryId: string | null;
  name: string;
  totalMinor: number;
  color: string;
}

export interface EquityPoint {
  date: string;
  usdMinor: number;
  vesMinor: number;
}

/* ---------- Filas SQLite (snake_case) ---------- */

export interface WalletRow {
  id: string;
  name: string;
  currency: Currency;
  initial_balance_minor: number;
  created_at: string;
  status: WalletStatus;
  sort_order: number;
}

export interface CategoryRow {
  id: string;
  name: string;
  kind: CategoryKind;
  icon: string | null;
  color: string | null;
  is_system: number;
  created_at: string;
}

export interface TransactionRow {
  id: string;
  wallet_id: string;
  type: TransactionType;
  amount_minor: number;
  currency: Currency;
  description: string;
  category_id: string | null;
  notes: string | null;
  occurred_at: string;
  created_at: string;
  updated_at: string;
  transfer_id: string | null;
}

export interface TransferRow {
  id: string;
  from_tx_id: string;
  to_tx_id: string;
  from_wallet_id: string;
  to_wallet_id: string;
  from_amount_minor: number;
  to_amount_minor: number;
  from_currency: Currency;
  to_currency: Currency;
  rate: string;
  usd_ves_rate: string;
  created_at: string;
}

export interface ExchangeRateRow {
  id: string;
  usd_to_ves: string;
  effective_at: string;
  note: string | null;
}

export interface SettingsRow {
  id: string;
  display_currency: Currency;
  default_wallet_currency: Currency;
  theme: ThemeMode;
  updated_at: string;
}

export interface BackupData {
  version: 1;
  exportedAt: string;
  wallets: WalletRow[];
  categories: CategoryRow[];
  exchangeRates: ExchangeRateRow[];
  settings: SettingsRow;
  transactions: TransactionRow[];
  transfers: TransferRow[];
}
