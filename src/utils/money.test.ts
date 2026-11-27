import { describe, expect, it } from 'vitest';
import {
  amountToMinor,
  convertMinor,
  formatMoney,
  formatRate,
  fromUsdMinor,
  rateBetween,
  toUsdMinor,
} from '@/utils/money';

describe('operaciones monetarias exactas', () => {
  it('convierte decimales a unidades menores sin error de punto flotante', () => {
    expect(amountToMinor('0.1') + amountToMinor('0.2')).toBe(30);
    expect(amountToMinor('450.005')).toBe(45001);
    expect(amountToMinor('1234567890.99')).toBe(123456789099);
  });

  it('formatea sin artefactos decimales', () => {
    expect(formatMoney(45000, 'VES')).toContain('450,00');
    expect(formatMoney(-1234, 'USD')).toContain('-');
  });

  it('muestra tasas sin ceros decimales sobrantes', () => {
    expect(formatRate('450.000000')).toBe('450');
    expect(formatRate(rateBetween('VES', 'USD', '450'))).toBe('0.0022222222');
  });

  it('resuelve tasas en ambos sentidos', () => {
    expect(rateBetween('USD', 'VES', '450')).toBe('450.000000');
    expect(Number(rateBetween('VES', 'USD', '450'))).toBeCloseTo(0.0022222222, 8);
    expect(rateBetween('USD', 'USD', '450')).toBe('1');
  });

  it('convierte y consolida usando la tasa', () => {
    expect(convertMinor(1000, '450')).toBe(450000);
    expect(toUsdMinor(450000, 'VES', '450')).toBe(1000);
    expect(fromUsdMinor(1000, 'VES', '450')).toBe(450000);
  });
});
