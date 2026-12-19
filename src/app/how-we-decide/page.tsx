import Link from "next/link";
import { ArrowLeft, BookOpen, CheckCircle2, SlidersHorizontal } from "lucide-react";
import {
  ASSUMPTIONS,
  DAYS_PER_MONTH,
  HOURS_PER_MONTH,
  IAAS_VM_SIZES,
  MIN_INSTANCES,
  RATE_CARD,
  SCALE_UP_DELAY_HOURS,
  SPIKY_PEAK_TO_AVG_THRESHOLD,
  TARGET_UTILISATION,
} from "@/config/params";
import { RECOMMENDATION_RULES } from "@/lib/engine";
import { formatInr } from "@/lib/format";

export default function HowWeDecidePage() {
  const deploymentRules = RECOMMENDATION_RULES.filter((r) => r.category === "deployment");
  const serviceRules = RECOMMENDATION_RULES.filter((r) => r.category === "service");

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/"
          className="no-print inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Advisor
        </Link>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          How We Decide
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-600">
          Every recommendation rule, assumption, and pricing constant below is rendered
          directly from the live engine modules (
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
            src/lib/engine.ts
          </code>{" "}
          and{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
            src/config/params.ts
          </code>
          ), so documentation can never drift from calculations.
        </p>
      </div>

      {/* Deployment rules */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-teal-700" />
          <h2 className="text-lg font-semibold text-slate-900">Deployment Model Rules</h2>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {deploymentRules.map((rule) => (
            <article
              key={rule.id}
              className="print-card rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
                  {rule.outcome}
                </span>
                <code className="text-[11px] text-slate-400">{rule.id}</code>
              </div>
              <p className="mt-3 text-sm font-medium text-slate-900">
                When: {rule.condition}
              </p>
              <p className="mt-1.5 text-sm text-slate-600">{rule.explanation}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Service model rules */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-teal-700" />
          <h2 className="text-lg font-semibold text-slate-900">Service Model Rules</h2>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {serviceRules.map((rule) => (
            <article
              key={rule.id}
              className="print-card rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-semibold text-white">
                  {rule.outcome}
                </span>
                <code className="text-[11px] text-slate-400">{rule.id}</code>
              </div>
              <p className="mt-3 text-sm font-medium text-slate-900">
                When: {rule.condition}
              </p>
              <p className="mt-1.5 text-sm text-slate-600">{rule.explanation}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Assumptions */}
      <section className="print-card rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold text-slate-900">Modelling Assumptions</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {ASSUMPTIONS.map((item) => (
            <li
              key={item.id}
              className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Live rate card & constants */}
      <section className="print-card rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-5 w-5 text-teal-700" />
          <h2 className="text-lg font-semibold text-slate-900">
            Live System Parameters &amp; Rate Card
          </h2>
        </div>

        <div className="mt-4 grid gap-2 text-sm sm:grid-cols-3 lg:grid-cols-5">
          <div className="rounded-lg bg-slate-50 p-3">
            <div className="text-xs text-slate-500">Target Utilisation</div>
            <div className="font-semibold text-slate-900">
              {Math.round(TARGET_UTILISATION * 100)}%
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <div className="text-xs text-slate-500">Min Instances</div>
            <div className="font-semibold text-slate-900">{MIN_INSTANCES}</div>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <div className="text-xs text-slate-500">Scale-up Delay</div>
            <div className="font-semibold text-slate-900">
              {SCALE_UP_DELAY_HOURS} hr
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <div className="text-xs text-slate-500">Billing Window</div>
            <div className="font-semibold text-slate-900">
              {DAYS_PER_MONTH} d / {HOURS_PER_MONTH} hrs
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <div className="text-xs text-slate-500">Spiky Threshold</div>
            <div className="font-semibold text-slate-900">
              Peak/Avg &gt; {SPIKY_PEAK_TO_AVG_THRESHOLD}
            </div>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[480px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="py-2 pr-4">Resource</th>
                <th className="px-3 py-2 text-right">Capacity</th>
                <th className="py-2 pl-3 text-right">Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {IAAS_VM_SIZES.map((vm) => (
                <tr key={vm.id}>
                  <td className="py-2 pr-4 font-medium text-slate-900">
                    IaaS {vm.label}
                  </td>
                  <td className="px-3 py-2 text-right text-slate-600">
                    {vm.capacityRps} req/s
                  </td>
                  <td className="py-2 pl-3 text-right tabular-nums text-slate-900">
                    {formatInr(vm.pricePerHour)}/hr
                  </td>
                </tr>
              ))}
              <tr>
                <td className="py-2 pr-4 font-medium text-slate-900">Reserved IaaS</td>
                <td className="px-3 py-2 text-right text-slate-600">
                  Same as on-demand ({HOURS_PER_MONTH} hrs billed)
                </td>
                <td className="py-2 pl-3 text-right text-slate-900">
                  {Math.round(RATE_CARD.iaas.reservedDiscount * 100)}% discount
                </td>
              </tr>
              <tr>
                <td className="py-2 pr-4 font-medium text-slate-900">
                  {RATE_CARD.paas.label}
                </td>
                <td className="px-3 py-2 text-right text-slate-600">
                  {RATE_CARD.paas.capacityRps} req/s
                </td>
                <td className="py-2 pl-3 text-right tabular-nums text-slate-900">
                  {formatInr(RATE_CARD.paas.pricePerHour)}/hr
                </td>
              </tr>
              <tr>
                <td className="py-2 pr-4 font-medium text-slate-900">
                  {RATE_CARD.saas.label}
                </td>
                <td className="px-3 py-2 text-right text-slate-600">Unlimited</td>
                <td className="py-2 pl-3 text-right tabular-nums text-slate-900">
                  {formatInr(RATE_CARD.saas.pricePerUserPerMonth)}/user/mo
                </td>
              </tr>
              <tr>
                <td className="py-2 pr-4 font-medium text-slate-900">
                  {RATE_CARD.onPremise.label}
                </td>
                <td className="px-3 py-2 text-right text-slate-600">
                  {RATE_CARD.onPremise.capacityRps} req/s
                </td>
                <td className="py-2 pl-3 text-right tabular-nums text-slate-900">
                  {formatInr(RATE_CARD.onPremise.capexUpfront)} /{" "}
                  {RATE_CARD.onPremise.amortisationMonths} mo +{" "}
                  {formatInr(RATE_CARD.onPremise.monthlyUpkeep)}/mo
                </td>
              </tr>
              <tr>
                <td className="py-2 pr-4 font-medium text-slate-900">Storage</td>
                <td className="px-3 py-2 text-right text-slate-600">Per GB-month</td>
                <td className="py-2 pl-3 text-right tabular-nums text-slate-900">
                  {formatInr(RATE_CARD.storagePerGbMonth)}/GB-mo
                </td>
              </tr>
              <tr>
                <td className="py-2 pr-4 font-medium text-slate-900">
                  Outbound Data Transfer
                </td>
                <td className="px-3 py-2 text-right text-slate-600">Per GB</td>
                <td className="py-2 pl-3 text-right tabular-nums text-slate-900">
                  {formatInr(RATE_CARD.dataTransferOutPerGb)}/GB
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
