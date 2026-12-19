import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { getScenarioById, isDatabaseConfigured } from "@/lib/db";
import { RecommendationCard } from "@/components/RecommendationCard";
import { CostComparisonTable } from "@/components/CostComparisonTable";
import { ElasticitySimulator } from "@/components/ElasticitySimulator";
import { BreakEvenChart } from "@/components/BreakEvenChart";
import { MixedPlanCard } from "@/components/MixedPlanCard";
import { PrintReportButton } from "@/components/PrintReportButton";

export const dynamic = "force-dynamic";

export default async function ScenarioReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!isDatabaseConfigured()) {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
        <p>
          Configure <code>DATABASE_URL</code> to view the printable report for scenario{" "}
          <strong>{id}</strong>.
        </p>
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
    <div className="space-y-6 bg-white sm:p-2">
      <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <Link
          href={`/scenario/${scenario.id}`}
          className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to scenario
        </Link>
        <PrintReportButton label="Print / Save as PDF" />
      </div>

      <header className="border-b border-slate-300 pb-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
          CloudWise Architecture &amp; Cost Report · ABES Cloud Hackathon 2026
        </p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">{scenario.name}</h1>
        <p className="mt-1 text-xs text-slate-500">
          Scenario ID: {scenario.id} · Generated from saved snapshot (
          {new Date(scenario.created_at).toLocaleString("en-IN")})
        </p>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-700">
          <span>
            <strong>Users:</strong> {input.users}
          </span>
          <span>
            <strong>Storage:</strong> {input.storageGb} GB
          </span>
          <span>
            <strong>Data out:</strong> {input.dataOutGb} GB/mo
          </span>
          <span>
            <strong>OS control:</strong> {input.needsOsControl ? "Yes" : "No"}
          </span>
          <span>
            <strong>On-campus data:</strong> {input.dataMustStayOnCampus ? "Yes" : "No"}
          </span>
          <span>
            <strong>Shared/community:</strong> {input.sharedWithColleges ? "Yes" : "No"}
          </span>
          <span>
            <strong>Ready-made SaaS:</strong>{" "}
            {input.readyMadeSoftwareEnough ? "Yes" : "No"}
          </span>
        </div>
      </header>

      <RecommendationCard recommendation={result.recommendation} />
      <CostComparisonTable costs={result.costs} />
      <div className="print-page-break space-y-6">
        <ElasticitySimulator
          iaasSimulation={result.elasticity}
          iaasLabel={iaasLabel}
          paasSimulation={result.paasElasticity}
        />
        <BreakEvenChart breakEven={result.breakEven} />
      </div>
      <div className="print-page-break">
        <MixedPlanCard mixedPlan={result.mixedPlan} />
      </div>
    </div>
  );
}
