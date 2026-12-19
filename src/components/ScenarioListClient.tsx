"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, ExternalLink } from "lucide-react";
import type { SavedScenario } from "@/lib/db";
import { formatInr } from "@/lib/format";

interface ScenarioListClientProps {
  scenarios: SavedScenario[];
}

export function ScenarioListClient({ scenarios }: ScenarioListClientProps) {
  const router = useRouter();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  function toggle(id: string) {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 2) {
        return [prev[1], id];
      }
      return [...prev, id];
    });
  }

  function handleCompare() {
    if (selectedIds.length !== 2) return;
    router.push(`/compare?a=${selectedIds[0]}&b=${selectedIds[1]}`);
  }

  if (scenarios.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <h2 className="text-base font-semibold text-slate-900">No saved scenarios yet</h2>
        <p className="mt-1 text-sm text-slate-500">
          Run an estimate on the Advisor page and save it to get a shareable URL.
        </p>
        <Link
          href="/"
          className="mt-4 inline-flex items-center rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-800"
        >
          Go to Advisor
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
        <p className="text-sm text-slate-600">
          Select any <strong>2</strong> scenarios to compare side by side. Selected:{" "}
          <span className="font-semibold text-slate-900">{selectedIds.length} / 2</span>
        </p>
        <button
          type="button"
          onClick={handleCompare}
          disabled={selectedIds.length !== 2}
          className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ArrowLeftRight className="h-4 w-4" />
          Compare selected
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[680px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <th className="w-12 px-4 py-3">Pick</th>
              <th className="px-4 py-3">Scenario</th>
              <th className="px-4 py-3">Recommendation</th>
              <th className="px-4 py-3 text-right">Cheapest / mo</th>
              <th className="px-4 py-3 text-right">Peak req/s</th>
              <th className="px-4 py-3 text-right">Saved</th>
              <th className="px-4 py-3 text-right">Link</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {scenarios.map((sc) => {
              const checked = selectedIds.includes(sc.id);
              const cheapest = sc.result.costs.options.find((o) => o.isCheapest);
              const savedDate = new Date(sc.created_at).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              });

              return (
                <tr
                  key={sc.id}
                  onClick={() => toggle(sc.id)}
                  className={`cursor-pointer transition ${
                    checked ? "bg-teal-50/70" : "hover:bg-slate-50/70"
                  }`}
                >
                  <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      aria-label={`Select ${sc.name}`}
                      checked={checked}
                      onChange={() => toggle(sc.id)}
                      className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                    />
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="font-semibold text-slate-900">{sc.name}</div>
                    <div className="text-xs text-slate-500">
                      {sc.input.users} users · {sc.input.storageGb} GB ·{" "}
                      {sc.input.dataOutGb} GB out
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="inline-flex rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
                      {sc.result.recommendation.serviceModel} ·{" "}
                      {sc.result.recommendation.deploymentModel}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-slate-900">
                    {cheapest ? formatInr(cheapest.total) : "—"}
                    {cheapest && (
                      <div className="text-[11px] font-normal text-slate-500">
                        {cheapest.label}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-right tabular-nums text-slate-700">
                    {sc.result.trafficStats.peakRps}
                  </td>
                  <td className="px-4 py-3.5 text-right text-xs text-slate-500">
                    {savedDate}
                  </td>
                  <td
                    className="px-4 py-3.5 text-right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Link
                      href={`/scenario/${sc.id}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-teal-700 transition hover:bg-teal-50"
                    >
                      View
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
