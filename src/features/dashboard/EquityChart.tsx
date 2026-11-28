import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Currency, EquityPoint } from '@/types/finance';
import { formatCompactMoney, formatMoney, MINOR_PER_UNIT } from '@/utils/money';

interface Props {
  data: EquityPoint[];
  currency: Currency;
}

export function EquityChart({ data, currency }: Props) {
  const chartData = data.map((point) => ({
    label: point.date.slice(5),
    patrimonio: (currency === 'USD' ? point.usdMinor : point.vesMinor) / MINOR_PER_UNIT,
  }));

  return (
    <ResponsiveContainer width="100%" height={200}>
      <AreaChart data={chartData} margin={{ top: 8, right: 6, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} className="chart-axis" />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={50}
          tickFormatter={(value: number) => formatCompactMoney(value * MINOR_PER_UNIT, currency)}
          className="chart-axis"
        />
        <Tooltip formatter={(value) => formatMoney(Number(value) * MINOR_PER_UNIT, currency)} />
        <Area
          type="monotone"
          dataKey="patrimonio"
          name="Patrimonio"
          stroke="var(--chart-1)"
          strokeWidth={2}
          fill="var(--chart-1)"
          fillOpacity={0.08}
          dot={false}
          activeDot={{ r: 3, fill: 'var(--chart-1)', stroke: 'var(--bg)', strokeWidth: 2 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
