import { Layers } from "lucide-react";
import type { MixedPlanResult } from "@/lib/engine";
import { formatInr } from "@/lib/format";

interface MixedPlanCardProps {
  mixedPlan: MixedPlanResult;
}

export function MixedPlanCard({ mixedPlan }: MixedPlanCardProps) {
  return (
    <section className="print-card rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-teal-700">
          <Layers className="h-4 w-4" />
          Bonus · Mixed Plan Optimiser (Reserved Base + On-Demand Burst)
        </div>
        <h3 className="mt-1 text-lg font-semibold text-slate-900">
          Optimal split for {mixedPlan.vmLabel}:{" "}
          <span className="text-teal-700">{mixedPlan.bestReservedCount} reserved</span> +
          on-demand peaks
        </h3>
        <p className="text-sm text-slate-500">
          Tested every reserved base count from 0 to peak ({mixedPlan.peakInstances} VMs)
          to find the lowest 30-day total including storage and transfer.
        </p>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-teal-800">
            Best mixed total
          </div>
          <div className="mt-1.5 text-2xl font-bold text-teal-900">
            {formatInr(mixedPlan.bestTotal)}
            <span className="text-sm font-medium text-teal-700"> /mo</span>
          </div>
          <p className="mt-1 text-xs text-teal-800/80">
            {formatInr(mixedPlan.bestReservedCompute)} reserved +{" "}
            {formatInr(mixedPlan.bestOnDemandCompute)} burst compute
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Saving vs all on-demand
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900">
            {formatInr(mixedPlan.savingVsOnDemand)}
            <span className="text-sm font-medium text-slate-500"> /mo</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            All on-demand (r=0): {formatInr(mixedPlan.allOnDemandTotal)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Saving vs all reserved
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900">
            {formatInr(mixedPlan.savingVsReserved)}
            <span className="text-sm font-medium text-slate-500"> /mo</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            All reserved (r={mixedPlan.peakInstances}):{" "}
            {formatInr(mixedPlan.allReservedTotal)}
          </p>
        </div>
      </div>

      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[520px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 font-semibold uppercase tracking-wide text-slate-500">
              <th className="py-2 pr-3">Reserved Count (r)</th>
              <th className="px-3 py-2 text-right">Reserved Compute</th>
              <th className="px-3 py-2 text-right">On-Demand Burst</th>
              <th className="py-2 pl-3 text-right">Monthly Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {mixedPlan.candidates.map((cand) => {
              const isBest = cand.reservedCount === mixedPlan.bestReservedCount;
              return (
                <tr
                  key={cand.reservedCount}
                  className={isBest ? "bg-teal-50/80 font-semibold text-teal-900" : ""}
                >
                  <td className="py-2 pr-3">
                    {cand.reservedCount}
                    {cand.reservedCount === 0 && " (all on-demand)"}
                    {cand.reservedCount === mixedPlan.peakInstances && " (all reserved)"}
                    {isBest && (
                      <span className="ml-2 rounded-full bg-teal-700 px-2 py-0.5 text-[10px] font-semibold text-white">
                        Best
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {formatInr(cand.reservedCompute)}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {formatInr(cand.onDemandCompute)}
                  </td>
                  <td className="py-2 pl-3 text-right tabular-nums">
                    {formatInr(cand.total)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
