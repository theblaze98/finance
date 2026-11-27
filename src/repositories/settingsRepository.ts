import { getDatabase } from '@/database/connection';
import type { DbTransaction } from '@/database/types';
import type { AppSettings, SettingsRow } from '@/types/finance';

function mapSettings(row: SettingsRow): AppSettings {
  return {
    displayCurrency: row.display_currency,
    defaultWalletCurrency: row.default_wallet_currency,
    theme: row.theme,
    updatedAt: row.updated_at,
  };
}

export async function getSettings(ctx?: DbTransaction): Promise<AppSettings> {
  const db = ctx ?? (await getDatabase());
  const rows = await db.query<SettingsRow>("SELECT * FROM settings WHERE id = 'app'");
  const row = rows[0];
  if (!row) throw new Error('Configuración no inicializada');
  return mapSettings(row);
}

export async function updateSettings(settings: AppSettings, ctx?: DbTransaction): Promise<void> {
  const db = ctx ?? (await getDatabase());
  await db.execute(
    `UPDATE settings SET display_currency = ?, default_wallet_currency = ?, theme = ?, updated_at = ?
     WHERE id = 'app'`,
    [settings.displayCurrency, settings.defaultWalletCurrency, settings.theme, settings.updatedAt],
  );
}
