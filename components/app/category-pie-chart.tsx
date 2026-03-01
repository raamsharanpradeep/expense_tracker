'use client';

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from '@/components/ui/chart';
import { Pie, PieChart, Cell } from 'recharts';
import type { Expense } from '@/lib/types';
import { CATEGORY_MAP } from '@/lib/categories';
import { useMemo } from 'react';
import { startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';

const CHART_COLORS = [
  'hsl(var(--chart-1))',
  'hsl(var(--chart-2))',
  'hsl(var(--chart-3))',
  'hsl(var(--chart-4))',
  'hsl(var(--chart-5))',
];

export function CategoryPieChart({ expenses }: { expenses: Expense[] }) {
  const chartData = useMemo(() => {
    const now = new Date();
    const monthInterval = {
      start: startOfMonth(now),
      end: endOfMonth(now),
    };
    const expensesThisMonth = expenses.filter((e) =>
      isWithinInterval(new Date(e.date), monthInterval)
    );

    const categoryTotals = expensesThisMonth.reduce((acc, expense) => {
      acc[expense.category] = (acc[expense.category] || 0) + expense.amount;
      return acc;
    }, {} as Record<string, number>);

    if (Object.keys(categoryTotals).length === 0) {
      return [];
    }

    return Object.entries(categoryTotals)
      .map(([category, total]) => ({
        category: CATEGORY_MAP[category]?.label || 'Other',
        amount: total,
        fill: CHART_COLORS[
          Object.keys(categoryTotals).indexOf(category) % CHART_COLORS.length
        ],
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [expenses]);

  if (chartData.length === 0) {
    return (
      <div className="flex h-[250px] w-full items-center justify-center text-muted-foreground">
        No spending data for this month yet.
      </div>
    );
  }

  const chartConfig = chartData.reduce((acc, data) => {
    acc[data.category] = { label: data.category };
    return acc;
  }, {});

  return (
    <ChartContainer config={chartConfig} className="mx-auto aspect-square h-[250px]">
      <PieChart>
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent hideLabel />}
        />
        <Pie
          data={chartData}
          dataKey="amount"
          nameKey="category"
          innerRadius={60}
          strokeWidth={5}
        >
          {chartData.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.fill} />
          ))}
        </Pie>
        <ChartLegend
          content={<ChartLegendContent nameKey="category" />}
          className="-translate-y-2 flex-wrap gap-2 [&>*]:basis-1/4 [&>*]:justify-center"
        />
      </PieChart>
    </ChartContainer>
  );
}
