import { getDatabase, seedDefaults } from '@/database/connection';
import { verifyIntegrity } from '@/database/reconciliation';
import type { DbTransaction } from '@/database/types';
import { backupSchema, type BackupInput } from '@/schemas/finance';
import type {
  BackupData,
  CategoryRow,
  ExchangeRateRow,
  SettingsRow,
  TransactionRow,
  TransferRow,
  WalletRow,
} from '@/types/finance';

export async function exportBackup(): Promise<string> {
  const database = await getDatabase();
  const [wallets, categories, exchangeRates, settings, transactions, transfers] = await Promise.all([
    database.query<WalletRow>('SELECT * FROM wallets ORDER BY sort_order'),
    database.query<CategoryRow>('SELECT * FROM categories ORDER BY name'),
    database.query<ExchangeRateRow>('SELECT * FROM exchange_rates ORDER BY effective_at'),
    database.query<SettingsRow>("SELECT * FROM settings WHERE id = 'app'"),
    database.query<TransactionRow>('SELECT * FROM transactions ORDER BY occurred_at'),
    database.query<TransferRow>('SELECT * FROM transfers ORDER BY created_at'),
  ]);
  const settingsRow = settings[0];
  if (!settingsRow) throw new Error('No se pudo exportar la configuración');

  const data: BackupData = {
    version: 1,
    exportedAt: new Date().toISOString(),
    wallets,
    categories,
    exchangeRates,
    settings: settingsRow,
    transactions,
    transfers,
  };
  return JSON.stringify(data, null, 2);
}

async function clearAll(tx: DbTransaction): Promise<void> {
  await tx.execute('DELETE FROM transfers');
  await tx.execute('DELETE FROM transactions');
  await tx.execute('DELETE FROM wallets');
  await tx.execute('DELETE FROM categories');
  await tx.execute('DELETE FROM exchange_rates');
  await tx.execute("DELETE FROM settings WHERE id = 'app'");
}

export async function importBackup(json: string): Promise<void> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error('El archivo no contiene JSON válido');
  }
  const data: BackupInput = backupSchema.parse(parsed);
  const database = await getDatabase();

  await database.transaction(async (tx) => {
    await clearAll(tx);

    for (const wallet of data.wallets) {
      await tx.execute(
        `INSERT INTO wallets (id, name, currency, initial_balance_minor, created_at, status, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [wallet.id, wallet.name, wallet.currency, wallet.initial_balance_minor, wallet.created_at, wallet.status, wallet.sort_order],
      );
    }
    for (const category of data.categories) {
      await tx.execute(
        `INSERT INTO categories (id, name, kind, icon, color, is_system, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [category.id, category.name, category.kind, category.icon, category.color, category.is_system, category.created_at],
      );
    }
    for (const rate of data.exchangeRates) {
      await tx.execute(
        'INSERT INTO exchange_rates (id, usd_to_ves, effective_at, note) VALUES (?, ?, ?, ?)',
        [rate.id, rate.usd_to_ves, rate.effective_at, rate.note],
      );
    }
    const settings = data.settings;
    await tx.execute(
      `INSERT INTO settings (id, display_currency, default_wallet_currency, theme, updated_at)
       VALUES ('app', ?, ?, ?, ?)`,
      [settings.display_currency, settings.default_wallet_currency, settings.theme, settings.updated_at],
    );
    for (const transaction of data.transactions) {
      await tx.execute(
        `INSERT INTO transactions
           (id, wallet_id, type, amount_minor, currency, description, category_id,
            notes, occurred_at, created_at, updated_at, transfer_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [transaction.id, transaction.wallet_id, transaction.type, transaction.amount_minor,
         transaction.currency, transaction.description, transaction.category_id, transaction.notes,
         transaction.occurred_at, transaction.created_at, transaction.updated_at, transaction.transfer_id],
      );
    }
    for (const transfer of data.transfers) {
      await tx.execute(
        `INSERT INTO transfers
           (id, from_tx_id, to_tx_id, from_wallet_id, to_wallet_id, from_amount_minor,
            to_amount_minor, from_currency, to_currency, rate, usd_ves_rate, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [transfer.id, transfer.from_tx_id, transfer.to_tx_id, transfer.from_wallet_id,
         transfer.to_wallet_id, transfer.from_amount_minor, transfer.to_amount_minor,
         transfer.from_currency, transfer.to_currency, transfer.rate, transfer.usd_ves_rate,
         transfer.created_at],
      );
    }
  });

  const issues = await verifyIntegrity(database);
  if (issues.length > 0) {
    throw new Error(`Copia de seguridad inconsistente: ${issues[0]?.detail ?? 'error desconocido'}`);
  }
}

/** Restablece la app a un estado limpio, previa confirmación desde la UI. */
export async function resetApp(): Promise<void> {
  const database = await getDatabase();
  await database.transaction(async (tx) => {
    await clearAll(tx);
    await seedDefaults(tx);
  });
}
