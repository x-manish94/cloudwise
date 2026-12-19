"use client";

import { useRef, useState } from "react";
import { AlertCircle } from "lucide-react";
import type { EstimateResult } from "@/lib/engine";
import type { WorkloadInput } from "@/lib/validation";
import { WorkloadForm } from "@/components/WorkloadForm";
import { RecommendationCard } from "@/components/RecommendationCard";
import { CostComparisonTable } from "@/components/CostComparisonTable";
import { ElasticitySimulator } from "@/components/ElasticitySimulator";
import { SaveScenarioBar } from "@/components/SaveScenarioBar";
import { BreakEvenChart } from "@/components/BreakEvenChart";
import { MixedPlanCard } from "@/components/MixedPlanCard";
import { PrintReportButton } from "@/components/PrintReportButton";

export function CloudWiseAdvisor() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [estimate, setEstimate] = useState<EstimateResult | null>(null);
  const [lastInput, setLastInput] = useState<WorkloadInput | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  async function handleEstimate(input: WorkloadInput) {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error ?? "Could not calculate estimate. Please check your inputs.");
        setEstimate(null);
        setLastInput(null);
        return;
      }
      setEstimate(data as EstimateResult);
      setLastInput(input);
      requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } catch {
      setError("Network error while contacting /api/estimate. Please try again.");
      setEstimate(null);
      setLastInput(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <WorkloadForm onEstimate={handleEstimate} loading={loading} />

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading && !estimate && (
        <div className="space-y-4">
          <div className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-slate-100" />
          <div className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-slate-100" />
        </div>
      )}

      {estimate && lastInput && (
        <div ref={resultsRef} className="scroll-mt-20 space-y-6">
          <div className="no-print flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-slate-900">Analysis Results</h2>
            <PrintReportButton />
          </div>
          <SaveScenarioBar input={lastInput} />
          <RecommendationCard recommendation={estimate.recommendation} />
          <CostComparisonTable costs={estimate.costs} />
          <ElasticitySimulator
            iaasSimulation={estimate.elasticity}
            iaasLabel={
              estimate.costs.onDemandIaasVariants.find(
                (v) => v.size === estimate.costs.chosenOnDemandVm,
              )?.label ?? "VM"
            }
            paasSimulation={estimate.paasElasticity}
          />
          <BreakEvenChart breakEven={estimate.breakEven} />
          <MixedPlanCard mixedPlan={estimate.mixedPlan} />
        </div>
      )}
    </div>
  );
}
