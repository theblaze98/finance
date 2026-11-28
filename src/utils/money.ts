import Big from 'big.js';
import type { Currency } from '@/types/finance';

/**
 * Los saldos se guardan en centavos (enteros), pero las conversiones conservan
 * más precisión. La vista muestra dos decimales, igual que se registraron.
 */
export const MINOR_PER_UNIT = 100;
export const DISPLAY_DECIMALS = 2;
const EXACT_MINOR_DECIMALS = 12;

const SYMBOLS: Record<Currency, string> = { VES: 'Bs', USD: '$' };

/** Trunca hacia cero: nunca aumenta el importe real. */
function truncate(value: Big, decimals: number): Big {
  return value.round(decimals, Big.roundDown);
}

/**
 * Redondeo al más cercano solo para la vista. El cálculo y la persistencia
 * siguen truncando; los importes guardados no se alteran y un valor
 * 1888,2399… se muestra como 1888,24, igual que se registró.
 */
function roundForDisplay(value: Big, decimals: number): Big {
  return value.round(decimals, Big.roundHalfUp);
}

export function amountToMinor(input: string): number {
  const value = new Big(input.trim()).times(MINOR_PER_UNIT);
  return Number(truncate(value, 0).toString());
}

/** Representación editable de un importe ya almacenado (centavos). */
export function minorToDecimalString(minor: number): string {
  return new Big(minor).div(MINOR_PER_UNIT).toFixed(2);
}

/** Formateo con dos decimales y sin artefactos de punto flotante. */
export function formatMoney(
  minor: number,
  currency: Currency,
  options: { showSign?: boolean; showSymbol?: boolean } = {},
): string {
  const showSymbol = options.showSymbol !== false;
  const absolute = roundForDisplay(new Big(minor).abs().div(MINOR_PER_UNIT), DISPLAY_DECIMALS);
  const [whole, decimals] = absolute.toFixed(DISPLAY_DECIMALS).split('.');
  const grouped = new Intl.NumberFormat('es-VE', { maximumFractionDigits: 0 }).format(Number(whole));
  const sign = minor < 0 ? '-' : options.showSign === true && minor > 0 ? '+' : '';
  const body = `${grouped},${decimals ?? '000'}`;
  return showSymbol ? `${sign}${SYMBOLS[currency]} ${body}` : `${sign}${body}`;
}

export function formatCompactMoney(minor: number, currency: Currency): string {
  const units = new Big(minor).div(MINOR_PER_UNIT);
  const abs = units.abs();
  const suffix = abs.gte(1_000_000) ? 'MM' : abs.gte(1000) ? 'mil' : '';
  const divisor = suffix === 'MM' ? new Big(1_000_000) : suffix === 'mil' ? new Big(1000) : new Big(1);
  const [whole, decimals] = roundForDisplay(units.div(divisor), DISPLAY_DECIMALS)
    .toFixed(DISPLAY_DECIMALS)
    .split('.');
  const grouped = new Intl.NumberFormat('es-VE', { maximumFractionDigits: 0 }).format(Number(whole));
  return `${SYMBOLS[currency]} ${grouped},${decimals ?? '000'}${suffix ? ` ${suffix}` : ''}`;
}

/** `rate` = unidades de `to` por 1 unidad de `from`. */
export function rateBetween(from: Currency, to: Currency, usdToVes: string): string {
  if (from === to) return '1';
  const rate = new Big(usdToVes);
  if (rate.lte(0)) throw new Error('La tasa de cambio debe ser mayor a cero');
  if (from === 'USD' && to === 'VES') return rate.toFixed(10);
  return truncate(new Big(1).div(rate), 10).toFixed(10);
}

/** Quita ceros decimales para mostrar tasas sin alterar su precisión interna. */
export function formatRate(rate: string): string {
  return truncate(new Big(rate), 10).toFixed(10).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
}

/** Convierte un importe en unidades menores conservando los decimales exactos. */
export function convertMinor(amountMinor: number, rate: string): number {
  return Number(new Big(amountMinor).times(rate).toString());
}

/** Importe entero en centavos para persistir en SQLite; trunca, nunca redondea al alza. */
export function toStoredMinor(minor: number): number {
  return Number(truncate(new Big(minor), 0).toString());
}

export function toUsdMinor(minor: number, currency: Currency, usdToVes: string): number {
  if (currency === 'USD') return minor;
  const rate = new Big(usdToVes);
  if (rate.lte(0)) throw new Error('La tasa de cambio debe ser mayor a cero');
  return Number(truncate(new Big(minor).div(rate), EXACT_MINOR_DECIMALS).toString());
}

export function fromUsdMinor(usdMinor: number, currency: Currency, usdToVes: string): number {
  if (currency === 'USD') return usdMinor;
  return Number(new Big(usdMinor).times(usdToVes).toString());
}

export function sumMinor(values: readonly number[]): number {
  return Number(values.reduce<Big>((total, value) => total.plus(value), new Big(0)).toString());
}

export function isPositiveDecimal(input: string): boolean {
  return /^\d{1,12}(\.\d{1,2})?$/.test(input.trim()) && amountToMinor(input) > 0;
}

export function isNonNegativeDecimal(input: string): boolean {
  return /^\d{1,12}(\.\d{1,2})?$/.test(input.trim());
}
