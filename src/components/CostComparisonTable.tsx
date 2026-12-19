import { Trophy } from "lucide-react";
import type { EstimateResult } from "@/lib/engine";
import { formatInr } from "@/lib/format";

interface CostComparisonTableProps {
  costs: EstimateResult["costs"];
}

export function CostComparisonTable({ costs }: CostComparisonTableProps) {
  return (
    <section className="print-card rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-slate-900">
          Monthly Cost Comparison (30 days)
        </h3>
        <p className="text-sm text-slate-500">
          All options include the same storage and outbound data transfer rates, except SaaS
          where both are bundled as ₹0.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <th className="py-3 pr-4">Option</th>
              <th className="px-3 py-3 text-right">Compute</th>
              <th className="px-3 py-3 text-right">Storage</th>
              <th className="px-3 py-3 text-right">Transfer Out</th>
              <th className="py-3 pl-3 text-right">Monthly Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {costs.options.map((option) => (
              <tr
                key={option.key}
                className={
                  option.isCheapest ? "bg-teal-50/80 font-medium" : "hover:bg-slate-50/70"
                }
              >
                <td className="py-3.5 pr-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900">{option.label}</span>
                    {option.isCheapest && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-teal-700 px-2 py-0.5 text-[11px] font-semibold text-white">
                        <Trophy className="h-3 w-3" />
                        Cheapest
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-xs font-normal text-slate-500">
                    {option.details}
                  </div>
                </td>
                <td className="px-3 py-3.5 text-right tabular-nums text-slate-700">
                  {formatInr(option.compute)}
                </td>
                <td className="px-3 py-3.5 text-right tabular-nums text-slate-700">
                  {formatInr(option.storage)}
                </td>
                <td className="px-3 py-3.5 text-right tabular-nums text-slate-700">
                  {formatInr(option.transfer)}
                </td>
                <td className="py-3.5 pl-3 text-right tabular-nums font-bold text-slate-900">
                  {formatInr(option.total)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* IaaS VM size comparison */}
      <div className="mt-5 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            On-demand IaaS VM Sizes (compute / 30 days)
          </h4>
          <ul className="mt-2 space-y-1.5 text-xs">
            {costs.onDemandIaasVariants.map((v) => {
              const chosen = v.size === costs.chosenOnDemandVm;
              return (
                <li
                  key={v.size}
                  className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 ${
                    chosen
                      ? "border border-teal-200 bg-teal-50 font-semibold text-teal-900"
                      : "bg-slate-50 text-slate-600"
                  }`}
                >
                  <span>
                    {v.label} ({v.capacityRps} req/s, ₹{v.pricePerHour}/hr){" "}
                    {chosen ? "· chosen" : ""}
                  </span>
                  <span className="tabular-nums">{formatInr(v.compute)}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Reserved IaaS VM Sizes (720 hrs, 40% off)
          </h4>
          <ul className="mt-2 space-y-1.5 text-xs">
            {costs.reservedIaasVariants.map((v) => {
              const chosen = v.size === costs.chosenReservedVm;
              return (
                <li
                  key={v.size}
                  className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 ${
                    chosen
                      ? "border border-teal-200 bg-teal-50 font-semibold text-teal-900"
                      : "bg-slate-50 text-slate-600"
                  }`}
                >
                  <span>
                    {v.label} × {v.instances} peak VM(s) {chosen ? "· chosen" : ""}
                  </span>
                  <span className="tabular-nums">{formatInr(v.compute)}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
