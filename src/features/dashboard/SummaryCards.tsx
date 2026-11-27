import type { ReactNode } from 'react';
import { useUiStore } from '@/store/uiStore';
import type { Currency } from '@/types/finance';
import { formatCompactMoney, formatMoney } from '@/utils/money';
import { CurrencyAmount } from '@/components/CurrencyAmount';

interface Props {
  usdMinor: number;
  vesMinor: number;
  incomeMinor: number;
  expenseMinor: number;
  netMinor: number;
  displayCurrency: Currency;
  incomeCurrency: Currency;
  expenseCurrency: Currency;
}

interface CardProps {
  label: string;
  value: ReactNode;
  sublabel?: string;
  tone?: 'neutral' | 'success' | 'danger';
}

function Card({ label, value, sublabel, tone = 'neutral' }: CardProps) {
  const hidden = useUiStore((state) => state.hideAmounts);
  const toneClass =
    tone === 'success' ? 'value-positive'
    : tone === 'danger' ? 'value-negative'
    : '';

  return (
    <div className="metric-card animate-in">
      <div className="metric-label">{label}</div>
      <div className={`metric-value ${toneClass}`}>{hidden ? '••••••' : value}</div>
      {sublabel ? <div className="metric-sub">{sublabel}</div> : null}
    </div>
  );
}

export function SummaryCards({
  usdMinor,
  vesMinor,
  incomeMinor,
  expenseMinor,
  netMinor,
  displayCurrency,
  incomeCurrency,
  expenseCurrency,
}: Props) {
  return (
    <div className="metric-grid">
      <Card
        label="Patrimonio total"
        value={formatCompactMoney(displayCurrency === 'USD' ? usdMinor : vesMinor, displayCurrency)}
        sublabel={`Moneda de vista: ${displayCurrency}`}
      />
      <Card
        label="Saldo total USD"
        value={formatCompactMoney(usdMinor, 'USD')}
        sublabel="Consolidado a la tasa actual"
      />
      <Card
        label="Saldo total VES"
        value={formatCompactMoney(vesMinor, 'VES')}
        sublabel="Consolidado a la tasa actual"
      />
      <Card
        label="Ingresos del mes"
        value={<CurrencyAmount minor={incomeMinor} currency={incomeCurrency} />}
        tone="success"
      />
      <Card
        label="Gastos del mes"
        value={<CurrencyAmount minor={expenseMinor} currency={expenseCurrency} />}
        tone="danger"
      />
      <div className="col-span-2">
        <Card
          label="Balance neto"
          value={<CurrencyAmount minor={netMinor} currency={displayCurrency} showSign />}
          sublabel={`${formatMoney(incomeMinor, incomeCurrency)} ingresos − ${formatMoney(expenseMinor, expenseCurrency)} gastos`}
          tone={netMinor >= 0 ? 'success' : 'danger'}
        />
      </div>
    </div>
  );
}
