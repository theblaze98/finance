import { describe, expect, it } from 'vitest';
import {
  amountToMinor,
  convertMinor,
  formatCompactMoney,
  formatMoney,
  formatRate,
  fromUsdMinor,
  rateBetween,
  sumMinor,
  toStoredMinor,
  toUsdMinor,
} from '@/utils/money';

describe('operaciones monetarias exactas', () => {
  it('convierte decimales a unidades menores sin redondear al alza', () => {
    expect(amountToMinor('0.1') + amountToMinor('0.2')).toBe(30);
    expect(amountToMinor('450.005')).toBe(45000);
    expect(amountToMinor('1234567890.99')).toBe(123456789099);
  });

  it('muestra siempre tres decimales sin artefactos ni aumentos', () => {
    expect(formatMoney(45000, 'VES')).toContain('450,000');
    expect(formatMoney(1, 'USD')).toContain('0,010');
    expect(formatMoney(450.123456, 'VES')).toContain('4,501');
    expect(formatMoney(188823.999, 'USD')).toContain('1.888,240');
    expect(formatMoney(-1234, 'USD')).toContain('-');
    expect(formatCompactMoney(1234000, 'USD')).toContain('12,340');
  });

  it('muestra tasas sin ceros decimales sobrantes y sin redondear al alza', () => {
    expect(formatRate('450.0000000000')).toBe('450');
    expect(formatRate(rateBetween('VES', 'USD', '450'))).toBe('0.0022222222');
  });

  it('resuelve tasas en ambos sentidos conservando la precisión de entrada', () => {
    expect(rateBetween('USD', 'VES', '450')).toBe('450.0000000000');
    expect(Number(rateBetween('VES', 'USD', '450'))).toBeCloseTo(0.0022222222, 8);
    expect(rateBetween('USD', 'USD', '450')).toBe('1');
  });

  it('convierte y consolida sin perder decimales ni redondear hacia arriba', () => {
    expect(convertMinor(1000, '450')).toBe(450000);
    expect(convertMinor(1, '0.009')).toBe(0.009);
    expect(toStoredMinor(450.999)).toBe(450);
    expect(toUsdMinor(450000, 'VES', '450')).toBe(1000);
    expect(toUsdMinor(1, 'VES', '3')).toBeCloseTo(0.333333333333, 10);
    expect(fromUsdMinor(1000, 'VES', '450')).toBe(450000);
    expect(fromUsdMinor(1, 'VES', '450.123456')).toBe(450.123456);
    expect(sumMinor([0.1, 0.2])).toBe(0.3);
  });
});
