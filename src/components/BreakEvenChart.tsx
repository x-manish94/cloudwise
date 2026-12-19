"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TrendingUp } from "lucide-react";
import { BREAK_EVEN_MONTHS } from "@/config/params";
import type { BreakEvenResult } from "@/lib/engine";
import { formatInr } from "@/lib/format";

interface BreakEvenChartProps {
  breakEven: BreakEvenResult;
}

function formatLakhsAxis(value: number): string {
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  if (value >= 1000) return `₹${Math.round(value / 1000)}k`;
  return `₹${value}`;
}

export function BreakEvenChart({ breakEven }: BreakEvenChartProps) {
  return (
    <section className="print-card rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-teal-700">
            <TrendingUp className="h-4 w-4" />
            Bonus · {BREAK_EVEN_MONTHS}-Month Break-Even Analysis
          </div>
          <h3 className="mt-1 text-lg font-semibold text-slate-900">
            On-Premise vs. {breakEven.cheapestCloudLabel}
          </h3>
          <p className="text-sm text-slate-500">
            Cumulative cost starting with {breakEven.onPremServers} server(s) upfront at
            month 0 plus monthly upkeep, storage, and transfer.
          </p>
        </div>

        <div
          className={`rounded-xl border px-3.5 py-2 text-sm font-semibold ${
            breakEven.breakEvenMonth !== null
              ? "border-amber-200 bg-amber-50 text-amber-900"
              : "border-emerald-200 bg-emerald-50 text-emerald-900"
          }`}
        >
          {breakEven.breakEvenMonth !== null
            ? `Break-even: Month ${breakEven.breakEvenMonth}`
            : `No break-even in ${BREAK_EVEN_MONTHS} mo`}
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <div className="text-xs text-slate-500">On-prem upfront (Month 0)</div>
          <div className="mt-1 text-lg font-bold text-slate-900">
            {formatInr(breakEven.onPremUpfront)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <div className="text-xs text-slate-500">On-prem ongoing / month</div>
          <div className="mt-1 text-lg font-bold text-slate-900">
            {formatInr(breakEven.onPremMonthlyOngoing)}
          </div>
        </div>
        <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-3">
          <div className="text-xs text-teal-800">{breakEven.cheapestCloudLabel} / month</div>
          <div className="mt-1 text-lg font-bold text-teal-900">
            {formatInr(breakEven.cheapestCloudMonthly)}
          </div>
        </div>
      </div>

      <div className="mt-6 h-72 w-full sm:h-80">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={breakEven.points} margin={{ top: 10, right: 20, left: 8, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis
              dataKey="month"
              tick={{ fontSize: 11, fill: "#475569" }}
              tickFormatter={(m) => `M${m}`}
              interval={5}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "#475569" }}
              tickFormatter={formatLakhsAxis}
              width={64}
            />
            <Tooltip
              contentStyle={{
                borderRadius: "0.75rem",
                borderColor: "#cbd5e1",
                fontSize: "12px",
              }}
              labelFormatter={(label) => `Month ${label}`}
              formatter={(value) => formatInr(Number(value))}
            />
            <Legend wrapperStyle={{ fontSize: "12px" }} />
            <Line
              type="monotone"
              dataKey="onPremCumulative"
              name="On-premise cumulative"
              stroke="#475569"
              strokeWidth={2.5}
              dot={false}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="cloudCumulative"
              name={`${breakEven.cheapestCloudLabel} cumulative`}
              stroke="#0f766e"
              strokeWidth={2.5}
              dot={false}
              isAnimationActive={false}
            />
            {breakEven.breakEvenMonth !== null && (
              <ReferenceLine
                x={breakEven.breakEvenMonth}
                stroke="#d97706"
                strokeDasharray="4 4"
                label={{
                  value: `M${breakEven.breakEvenMonth}`,
                  position: "top",
                  fill: "#b45309",
                  fontSize: 11,
                }}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
