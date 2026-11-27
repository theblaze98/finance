import { useUiStore } from '@/store/uiStore';
import type { Currency } from '@/types/finance';
import { formatMoney } from '@/utils/money';

interface Props {
  minor: number;
  currency: Currency;
  showSign?: boolean;
  className?: string;
}

export function CurrencyAmount({ minor, currency, showSign = false, className = '' }: Props) {
  const hidden = useUiStore((state) => state.hideAmounts);

  return (
    <span className={`tabular-nums ${className}`}>
      {hidden ? '••••••' : formatMoney(minor, currency, { showSign })}
    </span>
  );
}
