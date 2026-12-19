import { CloudWiseAdvisor } from "@/components/CloudWiseAdvisor";

export default function HomePage() {
  return (
    <div className="space-y-6">
      <section className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
          ABES Cloud Hackathon 2026 · Problem 2
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          CloudWise
        </h1>
        <p className="mt-2 text-base text-slate-600">
          Model your 24-hour traffic curve to pick the right service model, deployment
          model, and lowest monthly infrastructure cost.
        </p>
      </section>

      <CloudWiseAdvisor />
    </div>
  );
}
