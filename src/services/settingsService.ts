import { getSettings, updateSettings } from '@/repositories/settingsRepository';
import { settingsInputSchema, type SettingsInput } from '@/schemas/finance';
import type { AppSettings } from '@/types/finance';
import { nowIso } from '@/utils/dates';

export async function getAppSettings(): Promise<AppSettings> {
  return getSettings();
}

export async function saveSettings(input: SettingsInput): Promise<AppSettings> {
  const data = settingsInputSchema.parse(input);
  const current = await getSettings();
  const updated: AppSettings = {
    ...current,
    displayCurrency: data.displayCurrency,
    defaultWalletCurrency: data.defaultWalletCurrency,
    theme: data.theme,
    updatedAt: nowIso(),
  };
  await updateSettings(updated);
  return updated;
}
