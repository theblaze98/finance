import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import type { CategorySlice, Currency } from '@/types/finance';
import { formatMoney, MINOR_PER_UNIT } from '@/utils/money';

interface Props {
  slices: CategorySlice[];
  currency: Currency;
}

export function CategoryPie({ slices, currency }: Props) {
  if (slices.length === 0) {
    return <p className="py-10 text-center text-xs text-[var(--text-muted)]">Sin gastos este mes</p>;
  }
  const data = slices.map((slice, index) => ({
    ...slice,
    value: slice.totalMinor / MINOR_PER_UNIT,
    fill: `var(--chart-${(index % 6) + 1})`,
  }));

  return (
    <ResponsiveContainer width="100%" height={210}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius={58} outerRadius={86} paddingAngle={1} stroke="none">
          {data.map((slice) => (
            <Cell key={slice.name} fill={slice.fill} />
          ))}
        </Pie>
        <Tooltip formatter={(value) => formatMoney(Number(value) * MINOR_PER_UNIT, currency)} />
      </PieChart>
    </ResponsiveContainer>
  );
}
