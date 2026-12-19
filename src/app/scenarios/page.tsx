import { AlertCircle } from "lucide-react";
import {
  DatabaseConfigError,
  isDatabaseConfigured,
  listScenarios,
  type SavedScenario,
} from "@/lib/db";
import { ScenarioListClient } from "@/components/ScenarioListClient";

export const dynamic = "force-dynamic";

export default async function ScenariosPage() {
  if (!isDatabaseConfigured()) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Saved Scenarios
        </h1>
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div>
            <p className="font-semibold">Database not connected yet</p>
            <p className="mt-1">
              Set <code className="rounded bg-white px-1.5 py-0.5 text-xs">DATABASE_URL</code>{" "}
              in your environment variables (Neon Postgres) to save, browse, and compare
              scenarios.
            </p>
          </div>
        </div>
      </div>
    );
  }

  let scenarios: SavedScenario[] = [];
  let loadError: string | null = null;
  try {
    scenarios = await listScenarios();
  } catch (err) {
    loadError =
      err instanceof DatabaseConfigError
        ? err.message
        : "Could not load scenarios from Neon Postgres.";
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Saved Scenarios
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Re-open any shared snapshot or pick two scenarios to compare side by side.
        </p>
      </div>

      {loadError ? (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      ) : (
        <ScenarioListClient scenarios={scenarios} />
      )}
    </div>
  );
}
