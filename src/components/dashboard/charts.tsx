"use client";

import { useState, type ReactNode } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChoicePills } from "@/components/ui/form";
import { Card } from "@/components/ui/display";
import type { ActivityPoint } from "@/lib/utils/progress";

const axis = {
  stroke: "var(--muted-foreground)",
  fontSize: 12,
  tickLine: false,
  axisLine: false,
} as const;
const SERIES = "var(--chart-1)";

function Tip({
  active,
  label,
  payload,
  unit,
}: {
  active?: boolean;
  label?: ReactNode;
  payload?: readonly { value?: unknown }[];
  unit: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border bg-card px-3 py-2 text-sm shadow-soft">
      <p className="text-muted-foreground">{label}</p>
      <p className="font-semibold">
        {String(payload[0]?.value ?? 0)} {unit}
      </p>
    </div>
  );
}

/** The same numbers as text, for screen readers and anyone who prefers a table. */
function DataTable({
  caption,
  unit,
  rows,
}: {
  caption: string;
  unit: string;
  rows: [string, number][];
}) {
  return (
    <details className="mt-3 text-sm">
      <summary className="w-fit cursor-pointer rounded-sm text-muted-foreground hover:text-foreground">
        View as table
      </summary>
      <div
        className="mt-2 max-h-52 overflow-y-auto"
        tabIndex={0}
        role="region"
        aria-label={caption}
      >
        <table className="w-full">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="text-left text-muted-foreground">
              <th scope="col" className="py-1 font-medium">
                Period
              </th>
              <th scope="col" className="py-1 text-right font-medium">
                {unit}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([k, v]) => (
              <tr key={k} className="border-t">
                <td className="py-1.5">{k}</td>
                <td className="text-right tabular-nums">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

type Range = "daily" | "weekly" | "monthly";
const RANGES: { value: Range; label: string; summary: string }[] = [
  { value: "daily", label: "Daily", summary: "Minutes per day, last 30 days" },
  { value: "weekly", label: "Weekly", summary: "Minutes per week, last 12 weeks" },
  { value: "monthly", label: "Monthly", summary: "Minutes per month, last 6 months" },
];

export function MinutesChart({ series }: { series: Record<Range, ActivityPoint[]> }) {
  const [range, setRange] = useState<Range>("daily");
  const data = series[range];
  const { summary } = RANGES.find((r) => r.value === range)!;
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="heading-display text-2xl">Meditation minutes</h2>
          <p className="mt-1 text-sm text-muted-foreground">{summary}</p>
        </div>
        <ChoicePills
          legend="Time range"
          hideLegend
          options={RANGES}
          value={range}
          onChange={setRange}
        />
      </div>
      <div className="mt-6 h-64" aria-hidden>
        <ResponsiveContainer
          width="100%"
          height="100%"
          initialDimension={{ width: 600, height: 256 }}
        >
          <BarChart
            accessibilityLayer={false}
            data={data}
            margin={{ left: -20, right: 4, top: 8 }}
            barCategoryGap={2}
          >
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey="label" {...axis} minTickGap={24} />
            <YAxis {...axis} allowDecimals={false} />
            <Tooltip
              cursor={{ fill: "var(--muted)" }}
              content={(p) => <Tip {...p} unit="minutes" />}
            />
            <Bar
              dataKey="minutes"
              fill={SERIES}
              radius={[4, 4, 0, 0]}
              maxBarSize={28}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <DataTable caption={summary} unit="Minutes" rows={data.map((d) => [d.label, d.minutes])} />
    </Card>
  );
}

export function StreakChart({ data }: { data: { label: string; streak: number }[] }) {
  return (
    <Card>
      <h2 className="heading-display text-2xl">Streak history</h2>
      <p className="mt-1 text-sm text-muted-foreground">Days in a row, last 60 days</p>
      <div className="mt-6 h-52" aria-hidden>
        <ResponsiveContainer
          width="100%"
          height="100%"
          initialDimension={{ width: 500, height: 208 }}
        >
          <AreaChart
            accessibilityLayer={false}
            data={data}
            margin={{ left: -20, right: 4, top: 8 }}
          >
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey="label" {...axis} minTickGap={32} />
            <YAxis {...axis} allowDecimals={false} />
            <Tooltip
              cursor={{ stroke: "var(--muted-foreground)" }}
              content={(p) => <Tip {...p} unit="days" />}
            />
            <Area
              type="stepAfter"
              dataKey="streak"
              stroke={SERIES}
              strokeWidth={2}
              fill={SERIES}
              fillOpacity={0.14}
              isAnimationActive={false}
              activeDot={{ r: 5, stroke: "var(--card)", strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <DataTable
        caption="Streak length by day"
        unit="Days"
        rows={data.map((d) => [d.label, d.streak])}
      />
    </Card>
  );
}

/** Ranked bars, one hue: the length carries the value and the label carries the name. */
export function RankedBars({
  title,
  note,
  unit,
  data,
}: {
  title: string;
  note: string;
  unit: string;
  data: { name: string; value: number }[];
}) {
  return (
    <Card>
      <h2 className="heading-display text-2xl">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{note}</p>
      {data.length === 0 ? (
        <p className="mt-6 text-muted-foreground">Nothing to show yet.</p>
      ) : (
        <>
          <div className="mt-6" style={{ height: data.length * 38 + 8 }} aria-hidden>
            <ResponsiveContainer
              width="100%"
              height="100%"
              initialDimension={{ width: 500, height: 200 }}
            >
              <BarChart
                accessibilityLayer={false}
                data={data}
                layout="vertical"
                margin={{ left: 0, right: 44 }}
              >
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" {...axis} width={150} />
                <Tooltip
                  cursor={{ fill: "var(--muted)" }}
                  content={(p) => <Tip {...p} unit={unit.toLowerCase()} />}
                />
                <Bar
                  dataKey="value"
                  fill={SERIES}
                  radius={[0, 4, 4, 0]}
                  barSize={16}
                  isAnimationActive={false}
                >
                  <LabelList
                    dataKey="value"
                    position="right"
                    fill="var(--foreground)"
                    fontSize={12}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <DataTable caption={title} unit={unit} rows={data.map((d) => [d.name, d.value])} />
        </>
      )}
    </Card>
  );
}
