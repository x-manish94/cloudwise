import Link from "next/link";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { getScenarioById, isDatabaseConfigured } from "@/lib/db";
import { formatInr, formatPercent } from "@/lib/format";

export const dynamic = "force-dynamic";

function formatDiff(diff: number): { text: string; className: string } {
  if (Math.abs(diff) < 0.01) {
    return { text: "Same", className: "text-slate-500" };
  }
  const sign = diff > 0 ? "+" : "−";
  return {
    text: `${sign}${formatInr(Math.abs(diff))}`,
    className: diff > 0 ? "text-rose-700 font-medium" : "text-emerald-700 font-medium",
  };
}

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ a?: string; b?: string }>;
}) {
  const { a: idA, b: idB } = await searchParams;

  if (!isDatabaseConfigured()) {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
        <div>
          <p className="font-semibold">Database not connected yet</p>
          <p className="mt-1">
            Add <code className="rounded bg-white px-1.5 py-0.5 text-xs">DATABASE_URL</code>{" "}
            to compare saved scenarios.
          </p>
        </div>
      </div>
    );
  }

  if (!idA || !idB) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">Compare Scenarios</h1>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
          Provide two scenario IDs using{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
            /compare?a=ID1&amp;b=ID2
          </code>{" "}
          or select two from the{" "}
          <Link href="/scenarios" className="font-semibold text-teal-700 hover:underline">
            Scenarios list
          </Link>
          .
        </div>
      </div>
    );
  }

  const [scenarioA, scenarioB] = await Promise.all([
    getScenarioById(idA),
    getScenarioById(idB),
  ]);

  if (!scenarioA || !scenarioB) {
    return (
      <div className="space-y-4">
        <Link
          href="/scenarios"
          className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to saved scenarios
        </Link>
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>
            Could not find one or both scenarios ({!scenarioA ? `missing "${idA}"` : ""}{" "}
            {!scenarioB ? `missing "${idB}"` : ""}).
          </span>
        </div>
      </div>
    );
  }

  const costsA = Object.fromEntries(
    scenarioA.result.costs.options.map((opt) => [opt.key, opt]),
  );
  const costsB = Object.fromEntries(
    scenarioB.result.costs.options.map((opt) => [opt.key, opt]),
  );

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/scenarios"
          className="no-print inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to saved scenarios
        </Link>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Scenario Comparison
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Differences are shown as <strong>Scenario B − Scenario A</strong> (green = cheaper in
          B).
        </p>
      </div>

      {/* Header summary cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        {[
          { tag: "Scenario A", sc: scenarioA },
          { tag: "Scenario B", sc: scenarioB },
        ].map(({ tag, sc }) => (
          <div
            key={sc.id}
            className="print-card rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="text-xs font-semibold uppercase tracking-wide text-teal-700">
              {tag}
            </div>
            <Link
              href={`/scenario/${sc.id}`}
              className="mt-1 block text-lg font-bold text-slate-900 hover:text-teal-700"
            >
              {sc.name}
            </Link>
            <div className="mt-2 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-teal-700 px-2.5 py-0.5 font-semibold text-white">
                {sc.result.recommendation.serviceModel}
              </span>
              <span className="rounded-full border border-teal-300 bg-teal-50 px-2.5 py-0.5 font-semibold text-teal-900">
                {sc.result.recommendation.deploymentModel} Cloud
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Inputs & Elasticity comparison */}
      <section className="print-card overflow-x-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-base font-semibold text-slate-900">
          Inputs &amp; Elasticity
        </h2>
        <table className="w-full min-w-[560px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <th className="py-2.5 pr-4">Metric</th>
              <th className="px-3 py-2.5 text-right">{scenarioA.name}</th>
              <th className="px-3 py-2.5 text-right">{scenarioB.name}</th>
              <th className="py-2.5 pl-3 text-right">B − A</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            <tr>
              <td className="py-2.5 pr-4 text-slate-700">Users</td>
              <td className="px-3 py-2.5 text-right tabular-nums">{scenarioA.input.users}</td>
              <td className="px-3 py-2.5 text-right tabular-nums">{scenarioB.input.users}</td>
              <td className="py-2.5 pl-3 text-right tabular-nums text-slate-600">
                {scenarioB.input.users - scenarioA.input.users >= 0 ? "+" : ""}
                {scenarioB.input.users - scenarioA.input.users}
              </td>
            </tr>
            <tr>
              <td className="py-2.5 pr-4 text-slate-700">Storage (GB)</td>
              <td className="px-3 py-2.5 text-right tabular-nums">
                {scenarioA.input.storageGb}
              </td>
              <td className="px-3 py-2.5 text-right tabular-nums">
                {scenarioB.input.storageGb}
              </td>
              <td className="py-2.5 pl-3 text-right tabular-nums text-slate-600">
                {scenarioB.input.storageGb - scenarioA.input.storageGb >= 0 ? "+" : ""}
                {scenarioB.input.storageGb - scenarioA.input.storageGb}
              </td>
            </tr>
            <tr>
              <td className="py-2.5 pr-4 text-slate-700">Data Transfer Out (GB/mo)</td>
              <td className="px-3 py-2.5 text-right tabular-nums">
                {scenarioA.input.dataOutGb}
              </td>
              <td className="px-3 py-2.5 text-right tabular-nums">
                {scenarioB.input.dataOutGb}
              </td>
              <td className="py-2.5 pl-3 text-right tabular-nums text-slate-600">
                {scenarioB.input.dataOutGb - scenarioA.input.dataOutGb >= 0 ? "+" : ""}
                {scenarioB.input.dataOutGb - scenarioA.input.dataOutGb}
              </td>
            </tr>
            <tr>
              <td className="py-2.5 pr-4 text-slate-700">Peak req/s</td>
              <td className="px-3 py-2.5 text-right tabular-nums">
                {scenarioA.result.trafficStats.peakRps}
              </td>
              <td className="px-3 py-2.5 text-right tabular-nums">
                {scenarioB.result.trafficStats.peakRps}
              </td>
              <td className="py-2.5 pl-3 text-right tabular-nums text-slate-600">
                {scenarioB.result.trafficStats.peakRps -
                  scenarioA.result.trafficStats.peakRps >=
                0
                  ? "+"
                  : ""}
                {scenarioB.result.trafficStats.peakRps -
                  scenarioA.result.trafficStats.peakRps}
              </td>
            </tr>
            <tr>
              <td className="py-2.5 pr-4 text-slate-700">Over-provisioning Waste</td>
              <td className="px-3 py-2.5 text-right tabular-nums">
                {formatPercent(scenarioA.result.elasticity.wastePercent)}
              </td>
              <td className="px-3 py-2.5 text-right tabular-nums">
                {formatPercent(scenarioB.result.elasticity.wastePercent)}
              </td>
              <td className="py-2.5 pl-3 text-right tabular-nums text-slate-600">
                {(
                  scenarioB.result.elasticity.wastePercent -
                  scenarioA.result.elasticity.wastePercent
                ).toFixed(1)}{" "}
                pp
              </td>
            </tr>
            <tr>
              <td className="py-2.5 pr-4 text-slate-700">SLA Breach Hours</td>
              <td className="px-3 py-2.5 text-right tabular-nums">
                {scenarioA.result.elasticity.breachHours.length}
              </td>
              <td className="px-3 py-2.5 text-right tabular-nums">
                {scenarioB.result.elasticity.breachHours.length}
              </td>
              <td className="py-2.5 pl-3 text-right tabular-nums text-slate-600">
                {scenarioB.result.elasticity.breachHours.length -
                  scenarioA.result.elasticity.breachHours.length >=
                0
                  ? "+"
                  : ""}
                {scenarioB.result.elasticity.breachHours.length -
                  scenarioA.result.elasticity.breachHours.length}
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* Monthly Cost comparison */}
      <section className="print-card overflow-x-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-base font-semibold text-slate-900">
          Monthly Total Costs (30 days)
        </h2>
        <table className="w-full min-w-[560px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <th className="py-2.5 pr-4">Option</th>
              <th className="px-3 py-2.5 text-right">{scenarioA.name}</th>
              <th className="px-3 py-2.5 text-right">{scenarioB.name}</th>
              <th className="py-2.5 pl-3 text-right">Difference (B − A)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {scenarioA.result.costs.options.map((optA) => {
              const optB = costsB[optA.key];
              const diff = formatDiff((optB?.total ?? 0) - optA.total);
              return (
                <tr key={optA.key}>
                  <td className="py-3 pr-4 font-semibold text-slate-900">{optA.label}</td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    <span className={optA.isCheapest ? "font-bold text-teal-700" : ""}>
                      {formatInr(costsA[optA.key].total)}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    <span className={optB?.isCheapest ? "font-bold text-teal-700" : ""}>
                      {formatInr(optB?.total ?? 0)}
                    </span>
                  </td>
                  <td className={`py-3 pl-3 text-right tabular-nums ${diff.className}`}>
                    {diff.text}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
