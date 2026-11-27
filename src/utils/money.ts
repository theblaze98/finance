import Big from 'big.js';
import type { Currency } from '@/types/finance';

/** Toda aritmética monetaria se hace con big.js y enteros en unidades menores. */
export const MINOR_PER_UNIT = 100;

const SYMBOLS: Record<Currency, string> = { VES: 'Bs', USD: '$' };

export function amountToMinor(input: string): number {
  const value = new Big(input.trim()).times(MINOR_PER_UNIT);
  return Number(value.round(0, Big.roundHalfUp).toString());
}

export function minorToDecimalString(minor: number): string {
  return new Big(minor).div(MINOR_PER_UNIT).toFixed(2);
}

/** Formateo puramente entero (sin punto flotante) para evitar artefactos. */
export function formatMoney(
  minor: number,
  currency: Currency,
  options: { showSign?: boolean; showSymbol?: boolean } = {},
): string {
  const showSymbol = options.showSymbol !== false;
  const absolute = Math.abs(Math.trunc(minor));
  const whole = Math.floor(absolute / MINOR_PER_UNIT);
  const cents = absolute % MINOR_PER_UNIT;
  const grouped = new Intl.NumberFormat('es-VE', { maximumFractionDigits: 0 }).format(whole);
  const sign = minor < 0 ? '-' : options.showSign === true && minor > 0 ? '+' : '';
  const body = `${grouped},${String(cents).padStart(2, '0')}`;
  return showSymbol ? `${sign}${SYMBOLS[currency]} ${body}` : `${sign}${body}`;
}

export function formatCompactMoney(minor: number, currency: Currency): string {
  const units = new Big(Math.trunc(minor)).div(MINOR_PER_UNIT);
  const abs = units.abs();
  const suffix = abs.gte(1_000_000) ? 'MM' : abs.gte(1000) ? 'mil' : '';
  const divisor = abs.gte(1_000_000) ? new Big(1_000_000) : abs.gte(1000) ? new Big(1000) : new Big(1);
  const value = units.div(divisor).round(2, Big.roundHalfUp).toFixed(2).replace(/\.00$/, '');
  return `${SYMBOLS[currency]} ${value}${suffix ? ` ${suffix}` : ''}`;
}

/** `rate` = unidades de `to` por 1 unidad de `from`. */
export function rateBetween(from: Currency, to: Currency, usdToVes: string): string {
  if (from === to) return '1';
  const rate = new Big(usdToVes);
  if (rate.lte(0)) throw new Error('La tasa de cambio debe ser mayor a cero');
  if (from === 'USD' && to === 'VES') return rate.toFixed(6);
  return new Big(1).div(rate).round(10, Big.roundHalfUp).toFixed(10);
}

/** Quita ceros decimales para mostrar tasas sin alterar su precisión interna. */
export function formatRate(rate: string): string {
  return new Big(rate).toFixed(10).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
}

/** Convierte un importe en unidades menores aplicando una tasa ya resuelta. */
export function convertMinor(amountMinor: number, rate: string): number {
  const result = new Big(amountMinor).times(rate).round(0, Big.roundHalfUp);
  return Number(result.toString());
}

export function toUsdMinor(minor: number, currency: Currency, usdToVes: string): number {
  if (currency === 'USD') return minor;
  const rate = new Big(usdToVes);
  if (rate.lte(0)) throw new Error('La tasa de cambio debe ser mayor a cero');
  return Number(new Big(minor).div(rate).round(0, Big.roundHalfUp).toString());
}

export function fromUsdMinor(usdMinor: number, currency: Currency, usdToVes: string): number {
  if (currency === 'USD') return usdMinor;
  return Number(new Big(usdMinor).times(usdToVes).round(0, Big.roundHalfUp).toString());
}

export function sumMinor(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

export function isPositiveDecimal(input: string): boolean {
  return /^\d{1,12}(\.\d{1,2})?$/.test(input.trim()) && amountToMinor(input) > 0;
}

export function isNonNegativeDecimal(input: string): boolean {
  return /^\d{1,12}(\.\d{1,2})?$/.test(input.trim());
}
