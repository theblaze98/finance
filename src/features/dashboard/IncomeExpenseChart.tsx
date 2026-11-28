import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Currency } from '@/types/finance';
import { formatCompactMoney, formatMoney, MINOR_PER_UNIT } from '@/utils/money';
import type { ComparisonPoint } from '@/services/statsService';

interface Props {
  data: ComparisonPoint[];
  currency: Currency;
}

export function IncomeExpenseChart({ data, currency }: Props) {
  const chartData = data.map((point) => ({
    label: point.label,
    ingresos: point.incomeMinor / MINOR_PER_UNIT,
    gastos: point.expenseMinor / MINOR_PER_UNIT,
  }));

  return (
    <ResponsiveContainer width="100%" height={210}>
      <BarChart data={chartData} margin={{ top: 8, right: 6, left: 0, bottom: 0 }} barGap={2}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} className="chart-axis" />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={52}
          tickFormatter={(value: number) => formatCompactMoney(value * MINOR_PER_UNIT, currency)}
          className="chart-axis"
        />
        <Tooltip formatter={(value) => formatMoney(Number(value) * MINOR_PER_UNIT, currency)} />
        <Legend wrapperStyle={{ fontSize: 10 }} />
        <Bar dataKey="ingresos" name="Ingresos" fill="var(--positive)" radius={[4, 4, 0, 0]} />
        <Bar dataKey="gastos" name="Gastos" fill="var(--negative)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
