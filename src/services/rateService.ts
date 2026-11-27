import { getCurrentRate, insertRate, listRates } from '@/repositories/rateRepository';
import { rateInputSchema } from '@/schemas/finance';
import type { ExchangeRate } from '@/types/finance';
import { newId } from '@/utils/id';
import { nowIso } from '@/utils/dates';

export async function getRate(): Promise<ExchangeRate> {
  return getCurrentRate();
}

export async function getRateValue(): Promise<string> {
  return (await getCurrentRate()).usdToVes;
}

/** Cada cambio inserta una nueva fila: el historial nunca se reescribe. */
export async function setRate(value: string, note: string | null = null): Promise<ExchangeRate> {
  const validated = rateInputSchema.parse(value);
  const current = await getCurrentRate();
  if (current.usdToVes === validated && note === null) return current;
  const rate: ExchangeRate = {
    id: newId(),
    usdToVes: validated,
    effectiveAt: nowIso(),
    note,
  };
  await insertRate(rate);
  return rate;
}

export async function getRateHistory(): Promise<ExchangeRate[]> {
  return listRates();
}
