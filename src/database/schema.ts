/** Esquema v1. Ejecutado dentro de una transacción por `migrate()`. */

export const SCHEMA_VERSION = 1;

export const V1_STATEMENTS: readonly string[] = [
  `CREATE TABLE schema_migrations (
     version INTEGER PRIMARY KEY,
     description TEXT NOT NULL,
     applied_at TEXT NOT NULL
   )`,
  `CREATE TABLE wallets (
     id TEXT PRIMARY KEY,
     name TEXT NOT NULL,
     currency TEXT NOT NULL CHECK (currency IN ('VES','USD')),
     initial_balance_minor INTEGER NOT NULL DEFAULT 0,
     created_at TEXT NOT NULL,
     status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','archived')),
     sort_order INTEGER NOT NULL DEFAULT 0
   )`,
  `CREATE TABLE categories (
     id TEXT PRIMARY KEY,
     name TEXT NOT NULL,
     kind TEXT NOT NULL CHECK (kind IN ('income','expense')),
     icon TEXT,
     color TEXT,
     is_system INTEGER NOT NULL DEFAULT 0,
     created_at TEXT NOT NULL
   )`,
  `CREATE UNIQUE INDEX ux_categories_name_kind ON categories(lower(name), kind)`,
  `CREATE TABLE exchange_rates (
     id TEXT PRIMARY KEY,
     usd_to_ves TEXT NOT NULL,
     effective_at TEXT NOT NULL,
     note TEXT
   )`,
  `CREATE TABLE settings (
     id TEXT PRIMARY KEY CHECK (id = 'app'),
     display_currency TEXT NOT NULL CHECK (display_currency IN ('VES','USD')),
     default_wallet_currency TEXT NOT NULL CHECK (default_wallet_currency IN ('VES','USD')),
     theme TEXT NOT NULL CHECK (theme IN ('light','dark','system')),
     updated_at TEXT NOT NULL
   )`,
  `CREATE TABLE transactions (
     id TEXT PRIMARY KEY,
     wallet_id TEXT NOT NULL REFERENCES wallets(id) ON DELETE RESTRICT,
     type TEXT NOT NULL CHECK (type IN ('income','expense','adjustment','transfer_out','transfer_in')),
     amount_minor INTEGER NOT NULL CHECK (amount_minor <> 0),
     currency TEXT NOT NULL CHECK (currency IN ('VES','USD')),
     description TEXT NOT NULL,
     category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
     notes TEXT,
     occurred_at TEXT NOT NULL,
     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL,
     transfer_id TEXT
   )`,
  `CREATE TABLE transfers (
     id TEXT PRIMARY KEY,
     from_tx_id TEXT NOT NULL UNIQUE REFERENCES transactions(id) ON DELETE CASCADE,
     to_tx_id TEXT NOT NULL UNIQUE REFERENCES transactions(id) ON DELETE CASCADE,
     from_wallet_id TEXT NOT NULL REFERENCES wallets(id) ON DELETE RESTRICT,
     to_wallet_id TEXT NOT NULL REFERENCES wallets(id) ON DELETE RESTRICT,
     from_amount_minor INTEGER NOT NULL CHECK (from_amount_minor > 0),
     to_amount_minor INTEGER NOT NULL CHECK (to_amount_minor > 0),
     from_currency TEXT NOT NULL CHECK (from_currency IN ('VES','USD')),
     to_currency TEXT NOT NULL CHECK (to_currency IN ('VES','USD')),
     rate TEXT NOT NULL,
     usd_ves_rate TEXT NOT NULL,
     created_at TEXT NOT NULL,
     CHECK (from_wallet_id <> to_wallet_id)
   )`,
  `CREATE VIEW v_wallet_balances AS
     SELECT w.id AS wallet_id,
            w.initial_balance_minor + COALESCE(SUM(t.amount_minor), 0) AS balance_minor
     FROM wallets w
     LEFT JOIN transactions t ON t.wallet_id = w.id
     GROUP BY w.id`,
  `CREATE INDEX ix_tx_wallet_date ON transactions(wallet_id, occurred_at DESC)`,
  `CREATE INDEX ix_tx_date ON transactions(occurred_at DESC)`,
  `CREATE INDEX ix_tx_type_date ON transactions(type, occurred_at DESC)`,
  `CREATE INDEX ix_tx_category ON transactions(category_id)`,
  `CREATE INDEX ix_tx_transfer ON transactions(transfer_id)`,
  `CREATE INDEX ix_rates_date ON exchange_rates(effective_at DESC)`,
  `CREATE INDEX ix_transfers_date ON transfers(created_at DESC)`,
];

interface DefaultCategory {
  id: string;
  name: string;
  kind: 'income' | 'expense';
  icon: string;
  color: string;
}

export const DEFAULT_CATEGORIES: readonly DefaultCategory[] = [
  { id: '00000000-0000-4000-8000-000000000001', name: 'Salario', kind: 'income', icon: 'cash-outline', color: '#10b981' },
  { id: '00000000-0000-4000-8000-000000000002', name: 'Freelance', kind: 'income', icon: 'briefcase-outline', color: '#14b8a6' },
  { id: '00000000-0000-4000-8000-000000000003', name: 'Regalos', kind: 'income', icon: 'gift-outline', color: '#84cc16' },
  { id: '00000000-0000-4000-8000-000000000004', name: 'Otros ingresos', kind: 'income', icon: 'add-circle-outline', color: '#22c55e' },
  { id: '00000000-0000-4000-8000-000000000005', name: 'Alimentación', kind: 'expense', icon: 'restaurant-outline', color: '#f97316' },
  { id: '00000000-0000-4000-8000-000000000006', name: 'Transporte', kind: 'expense', icon: 'car-outline', color: '#f59e0b' },
  { id: '00000000-0000-4000-8000-000000000007', name: 'Vivienda', kind: 'expense', icon: 'home-outline', color: '#ef4444' },
  { id: '00000000-0000-4000-8000-000000000008', name: 'Servicios', kind: 'expense', icon: 'flash-outline', color: '#eab308' },
  { id: '00000000-0000-4000-8000-000000000009', name: 'Salud', kind: 'expense', icon: 'heart-outline', color: '#ec4899' },
  { id: '00000000-0000-4000-8000-000000000010', name: 'Entretenimiento', kind: 'expense', icon: 'game-controller-outline', color: '#8b5cf6' },
  { id: '00000000-0000-4000-8000-000000000011', name: 'Compras', kind: 'expense', icon: 'cart-outline', color: '#6366f1' },
  { id: '00000000-0000-4000-8000-000000000012', name: 'Otros gastos', kind: 'expense', icon: 'receipt-outline', color: '#64748b' },
];

export const DEFAULT_EXCHANGE_RATE_ID = '00000000-0000-4000-8000-000000000090';
export const DEFAULT_RATE = '450';
