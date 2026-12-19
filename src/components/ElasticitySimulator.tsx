"use client";

import { useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertTriangle, CheckCircle2, Gauge, PiggyBank } from "lucide-react";
import type { ElasticitySimulation } from "@/lib/engine";
import { formatHour, formatInr, formatPercent } from "@/lib/format";

interface ElasticitySimulatorProps {
  iaasSimulation: ElasticitySimulation;
  iaasLabel: string;
  paasSimulation: ElasticitySimulation;
}

export function ElasticitySimulator({
  iaasSimulation,
  iaasLabel,
  paasSimulation,
}: ElasticitySimulatorProps) {
  const [mode, setMode] = useState<"iaas" | "paas">("iaas");
  const sim = mode === "iaas" ? iaasSimulation : paasSimulation;
  const activeLabel = mode === "iaas" ? `On-demand ${iaasLabel}` : "PaaS Instance";

  const chartData = sim.hourly.map((point) => ({
    ...point,
    hourLabel: formatHour(point.hour),
  }));

  const maxInstances = Math.max(sim.fixedInstances + 1, 2);

  return (
    <section className="print-card rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">
            Elasticity Simulator (24 hours)
          </h3>
          <p className="text-sm text-slate-500">
            Compares hourly instances needed, active instances after a 1-hour scale-up
            delay, and fixed peak provisioning for {activeLabel} ({sim.capacityRps} req/s, ₹
            {sim.pricePerHour}/hr).
          </p>
        </div>

        <div className="no-print inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => setMode("iaas")}
            className={`rounded-md px-3 py-1.5 transition ${
              mode === "iaas"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {iaasLabel}
          </button>
          <button
            type="button"
            onClick={() => setMode("paas")}
            className={`rounded-md px-3 py-1.5 transition ${
              mode === "paas"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            PaaS
          </button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <Gauge className="h-4 w-4 text-teal-700" />
            Over-provisioning waste
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {formatPercent(sim.wastePercent)}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {sim.neededInstanceHours} needed vs {sim.fixedInstanceHours} fixed instance-hrs/day
          </p>
        </div>

        <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-teal-800">
            <PiggyBank className="h-4 w-4 text-teal-700" />
            Money saved by scaling
          </div>
          <div className="mt-2 text-2xl font-bold text-teal-900">
            {formatInr(sim.moneySavedMonthly)}
            <span className="text-sm font-medium text-teal-700"> /mo</span>
          </div>
          <p className="mt-1 text-xs text-teal-800/80">
            Fixed {formatInr(sim.fixedMonthlyCompute)} vs Elastic{" "}
            {formatInr(sim.elasticMonthlyCompute)}
          </p>
        </div>

        <div
          className={`rounded-xl border p-4 ${
            sim.breachHours.length > 0
              ? "border-amber-200 bg-amber-50/70"
              : "border-emerald-200 bg-emerald-50/60"
          }`}
        >
          <div
            className={`flex items-center gap-2 text-xs font-semibold uppercase tracking-wide ${
              sim.breachHours.length > 0 ? "text-amber-800" : "text-emerald-800"
            }`}
          >
            {sim.breachHours.length > 0 ? (
              <AlertTriangle className="h-4 w-4" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            SLA breach hours
          </div>
          <div
            className={`mt-2 text-2xl font-bold ${
              sim.breachHours.length > 0 ? "text-amber-900" : "text-emerald-900"
            }`}
          >
            {sim.breachHours.length}{" "}
            <span className="text-sm font-medium">/ 24 hrs</span>
          </div>
          <p
            className={`mt-1 text-xs ${
              sim.breachHours.length > 0 ? "text-amber-800/80" : "text-emerald-800/80"
            }`}
          >
            {sim.breachHours.length > 0
              ? "Hours where active instances lagged behind demand"
              : "No scale-up lag breaches detected on this curve"}
          </p>
        </div>
      </div>

      {/* Step chart */}
      <div className="mt-6 h-72 w-full sm:h-80">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis
              dataKey="hourLabel"
              tick={{ fontSize: 11, fill: "#475569" }}
              interval={1}
            />
            <YAxis
              domain={[0, maxInstances]}
              allowDecimals={false}
              tick={{ fontSize: 11, fill: "#475569" }}
              label={{
                value: "Instances",
                angle: -90,
                position: "insideLeft",
                style: { fontSize: 11, fill: "#64748b" },
              }}
            />
            <Tooltip
              contentStyle={{
                borderRadius: "0.75rem",
                borderColor: "#cbd5e1",
                fontSize: "12px",
              }}
              labelFormatter={(label, payload) => {
                const first = payload?.[0]?.payload as
                  | { rps?: number; isBreach?: boolean }
                  | undefined;
                if (!first) return String(label);
                return `${label} (${first.rps} req/s)${first.isBreach ? " — SLA Breach" : ""}`;
              }}
            />
            <Legend wrapperStyle={{ fontSize: "12px" }} />
            <Line
              type="stepAfter"
              dataKey="fixed"
              name="Fixed peak provisioning"
              stroke="#64748b"
              strokeWidth={2}
              strokeDasharray="6 4"
              dot={false}
              isAnimationActive={false}
            />
            <Line
              type="stepAfter"
              dataKey="needed"
              name="Instances needed"
              stroke="#0f766e"
              strokeWidth={2.5}
              dot={false}
              isAnimationActive={false}
            />
            <Line
              type="stepAfter"
              dataKey="active"
              name="Active (1-hr scale-up delay)"
              stroke="#d97706"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
            {sim.breachHours.map((b) => (
              <ReferenceDot
                key={b.hour}
                x={formatHour(b.hour)}
                y={b.active}
                r={5}
                fill="#dc2626"
                stroke="#ffffff"
                strokeWidth={1.5}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* SLA Breach hours list */}
      <div className="mt-6 border-t border-slate-100 pt-5">
        <h4 className="text-sm font-semibold text-slate-900">
          SLA Breach Hours ({sim.breachHours.length})
        </h4>
        {sim.breachHours.length === 0 ? (
          <div className="mt-2 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5 text-sm text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              Zero SLA breaches. Demand never rises faster than already-running capacity.
            </span>
          </div>
        ) : (
          <ul className="mt-3 space-y-2">
            {sim.breachHours.map((breach) => (
              <li
                key={breach.hour}
                className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/60 px-3.5 py-2.5 text-sm"
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <div>
                    <div className="font-semibold text-slate-900">
                      Hour {formatHour(breach.hour)} · {breach.rps} req/s
                    </div>
                    <div className="text-xs text-slate-700">{breach.reason}</div>
                  </div>
                </div>
                <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-800">
                  {breach.active} active / {breach.needed} needed
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
