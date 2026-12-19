import Link from "next/link";
import { Award, CheckCircle2 } from "lucide-react";
import type { RecommendationResult } from "@/lib/engine";

interface RecommendationCardProps {
  recommendation: RecommendationResult;
}

export function RecommendationCard({ recommendation }: RecommendationCardProps) {
  return (
    <section className="print-card rounded-2xl border border-teal-200 bg-gradient-to-br from-teal-50 via-white to-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-teal-700">
            <Award className="h-4 w-4" />
            Recommended Architecture
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <span className="rounded-xl bg-teal-700 px-3.5 py-1.5 text-xl font-bold text-white">
              {recommendation.serviceModel}
            </span>
            <span className="text-slate-400">+</span>
            <span className="rounded-xl border border-teal-300 bg-white px-3.5 py-1.5 text-xl font-bold text-teal-900">
              {recommendation.deploymentModel} Cloud
            </span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
            <div className="text-slate-500">Peak</div>
            <div className="mt-0.5 font-semibold text-slate-900">
              {recommendation.peakRps} req/s
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
            <div className="text-slate-500">Average</div>
            <div className="mt-0.5 font-semibold text-slate-900">
              {recommendation.avgRps} req/s
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
            <div className="text-slate-500">Peak / Avg</div>
            <div
              className={`mt-0.5 font-semibold ${
                recommendation.isSpiky ? "text-amber-700" : "text-slate-900"
              }`}
            >
              {recommendation.peakToAvgRatio}x{" "}
              <span className="font-normal text-[11px]">
                ({recommendation.isSpiky ? "spiky" : "steady"})
              </span>
            </div>
          </div>
        </div>
      </div>

      <ul className="mt-5 space-y-2.5">
        {recommendation.reasons.map((reason, idx) => (
          <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
            <span>{reason}</span>
          </li>
        ))}
      </ul>

      <div className="no-print mt-4 text-xs text-slate-500">
        Rules are fully transparent —{" "}
        <Link href="/how-we-decide" className="font-medium text-teal-700 hover:underline">
          view how CloudWise decides →
        </Link>
      </div>
    </section>
  );
}
