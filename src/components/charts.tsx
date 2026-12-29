"use client";

import { useState, type ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatDay, formatMonth } from "@/lib/format";

type Series = { key: string; label: string; color: string };
type Row = Record<string, string | number>;

const axis = { tickLine: false, axisLine: false, tick: { fill: "#5b6676", fontSize: 12 } } as const;
const tooltip = {
  contentStyle: { borderRadius: 6, border: "1px solid #dfe3e9", fontSize: 13, padding: "8px 12px" },
  labelStyle: { color: "#5b6676" },
  itemStyle: { color: "#17202e", padding: 0 },
  isAnimationActive: false,
} as const;

/** Card with a chart and an equivalent table for screen readers, print and exact values. */
function ChartCard({ title, rows, labelKey, labelTitle, series, children }: { title: string; rows: Row[]; labelKey: string; labelTitle: string; series: Series[]; children: ReactNode }) {
  const [table, setTable] = useState(false);
  return (
    <section className="card min-w-0 p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-medium">{title}</h2>
        <button type="button" className="text-sm text-accent hover:underline" onClick={() => setTable(!table)}>
          {table ? "Show chart" : "Show table"}
        </button>
      </div>
      <div className="mt-2 flex h-5 gap-4 text-sm text-muted">
        {series.length > 1 && !table && series.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4" style={{ background: s.color }} aria-hidden /> {s.label}
          </span>
        ))}
      </div>
      <div className={`mt-2 h-60 ${table ? "overflow-y-auto" : ""}`}>
        {table ? (
          <table className="w-full text-sm tabular-nums">
            <thead>
              <tr className="border-b border-line text-muted">
                <th className="py-1.5 text-left font-medium">{labelTitle}</th>
                {series.map((s) => <th key={s.key} className="py-1.5 text-right font-medium">{s.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r[labelKey]} className="border-b border-line last:border-0">
                  <td className="py-1">{r[labelKey]}</td>
                  {series.map((s) => <td key={s.key} className="py-1 text-right">{r[s.key]}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        ) : children}
      </div>
    </section>
  );
}

export function CustomersChart({ data }: { data: { month: string; count: number }[] }) {
  const rows = data.map((d) => ({ label: formatMonth(d.month), count: d.count }));
  const series = [{ key: "count", label: "New customers", color: "var(--series-1)" }];
  return (
    <ChartCard title="New customers by month" rows={rows} labelKey="label" labelTitle="Month" series={series}>
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 400, height: 240 }}>
        <BarChart data={rows} margin={{ top: 8, right: 4, left: -28, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#e9ecf0" />
          <XAxis dataKey="label" {...axis} />
          <YAxis allowDecimals={false} {...axis} />
          <Tooltip {...tooltip} cursor={{ fill: "#f0f2f5" }} />
          <Bar dataKey="count" name="New customers" fill="var(--series-1)" radius={[4, 4, 0, 0]} maxBarSize={32} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function TasksChart({ data }: { data: { week: string; created: number; completed: number }[] }) {
  const rows = data.map((d) => ({ label: formatDay(d.week), created: d.created, completed: d.completed }));
  const series = [
    { key: "created", label: "Created", color: "var(--series-1)" },
    { key: "completed", label: "Completed", color: "var(--series-2)" },
  ];
  return (
    <ChartCard title="Tasks per week" rows={rows} labelKey="label" labelTitle="Week of" series={series}>
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 400, height: 240 }}>
        <LineChart data={rows} margin={{ top: 8, right: 16, left: -28, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#e9ecf0" />
          <XAxis dataKey="label" {...axis} minTickGap={16} />
          <YAxis allowDecimals={false} {...axis} />
          <Tooltip {...tooltip} labelFormatter={(l) => `Week of ${l}`} cursor={{ stroke: "#b8c0cc" }} />
          {series.map((s) => (
            <Line key={s.key} dataKey={s.key} name={s.label} stroke={s.color} strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: "#fff", strokeWidth: 2 }} isAnimationActive={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
