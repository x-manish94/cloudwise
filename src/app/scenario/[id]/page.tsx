import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { getScenarioById, isDatabaseConfigured } from "@/lib/db";
import { RecommendationCard } from "@/components/RecommendationCard";
import { CostComparisonTable } from "@/components/CostComparisonTable";
import { ElasticitySimulator } from "@/components/ElasticitySimulator";
import { BreakEvenChart } from "@/components/BreakEvenChart";
import { MixedPlanCard } from "@/components/MixedPlanCard";
import { CopyLinkButton } from "@/components/CopyLinkButton";
import { PrintReportButton } from "@/components/PrintReportButton";

export const dynamic = "force-dynamic";

export default async function ScenarioDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!isDatabaseConfigured()) {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
        <div>
          <p className="font-semibold">Database not connected yet</p>
          <p className="mt-1">
            Add <code className="rounded bg-white px-1.5 py-0.5 text-xs">DATABASE_URL</code>{" "}
            to load saved scenario <strong>{id}</strong>.
          </p>
        </div>
      </div>
    );
  }

  const scenario = await getScenarioById(id);
  if (!scenario) {
    notFound();
  }

  const { input, result } = scenario;
  const iaasLabel =
    result.costs.onDemandIaasVariants.find((v) => v.size === result.costs.chosenOnDemandVm)
      ?.label ?? "VM";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/scenarios"
            className="no-print inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All saved scenarios
          </Link>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {scenario.name}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            ID: <code>{scenario.id}</code> · Saved{" "}
            {new Date(scenario.created_at).toLocaleString("en-IN")}
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <CopyLinkButton path={`/scenario/${scenario.id}`} />
          <Link
            href={`/scenario/${scenario.id}/report`}
            className="inline-flex items-center rounded-lg border border-teal-300 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-800 transition hover:bg-teal-100"
          >
            Print report view
          </Link>
          <PrintReportButton label="Export PDF" />
        </div>
      </div>

      {/* Input summary strip */}
      <section className="print-card grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm shadow-sm sm:grid-cols-4">
        <div>
          <div className="text-xs text-slate-500">Users</div>
          <div className="font-semibold text-slate-900">{input.users}</div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Storage</div>
          <div className="font-semibold text-slate-900">{input.storageGb} GB</div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Data Transfer Out</div>
          <div className="font-semibold text-slate-900">{input.dataOutGb} GB/mo</div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Flags</div>
          <div className="text-xs font-medium text-slate-800">
            {[
              input.needsOsControl && "OS control",
              input.dataMustStayOnCampus && "On-campus data",
              input.sharedWithColleges && "Shared/community",
              input.readyMadeSoftwareEnough && "Ready-made SaaS",
            ]
              .filter(Boolean)
              .join(", ") || "None"}
          </div>
        </div>
      </section>

      <RecommendationCard recommendation={result.recommendation} />
      <CostComparisonTable costs={result.costs} />
      <ElasticitySimulator
        iaasSimulation={result.elasticity}
        iaasLabel={iaasLabel}
        paasSimulation={result.paasElasticity}
      />
      <BreakEvenChart breakEven={result.breakEven} />
      <MixedPlanCard mixedPlan={result.mixedPlan} />
    </div>
  );
}
