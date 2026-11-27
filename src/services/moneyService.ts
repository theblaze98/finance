import type { Currency, WalletWithBalance } from '@/types/finance';
import { convertMinor, fromUsdMinor, rateBetween, toUsdMinor } from '@/utils/money';

export interface ConsolidatedTotals {
  usdMinor: number;
  vesMinor: number;
}

/** Consolida todos los saldos con la tasa configurada actualmente. */
export function consolidate(
  wallets: readonly WalletWithBalance[],
  usdToVes: string,
): ConsolidatedTotals {
  const usdMinor = wallets.reduce(
    (total, wallet) => total + toUsdMinor(wallet.balanceMinor, wallet.currency, usdToVes),
    0,
  );
  return { usdMinor, vesMinor: fromUsdMinor(usdMinor, 'VES', usdToVes) };
}

export function amountInCurrency(
  minor: number,
  from: Currency,
  to: Currency,
  usdToVes: string,
): number {
  return convertMinor(minor, rateBetween(from, to, usdToVes));
}

export function displayAmount(
  minor: number,
  from: Currency,
  display: Currency,
  usdToVes: string,
): number {
  return amountInCurrency(minor, from, display, usdToVes);
}
