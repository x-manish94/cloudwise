"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, BookmarkPlus, CheckCircle2, ExternalLink, Loader2 } from "lucide-react";
import { INPUT_LIMITS } from "@/config/params";
import type { WorkloadInput } from "@/lib/validation";
import { CopyLinkButton } from "@/components/CopyLinkButton";

interface SaveScenarioBarProps {
  input: WorkloadInput;
}

export function SaveScenarioBar({ input }: SaveScenarioBarProps) {
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [savedName, setSavedName] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Please enter a name before saving.");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const response = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed, input }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error ?? "Could not save scenario.");
        return;
      }
      setSavedId(data.id);
      setSavedName(data.name);
      setName("");
    } catch {
      setError("Network error while saving scenario.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="no-print rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <form
        onSubmit={handleSave}
        className="flex flex-col gap-3 sm:flex-row sm:items-center"
      >
        <div className="flex-1">
          <label htmlFor="scenario-name" className="sr-only">
            Scenario name
          </label>
          <input
            id="scenario-name"
            type="text"
            maxLength={INPUT_LIMITS.maxScenarioNameLength}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
            placeholder='Name this scenario (e.g. "College ERP — 100 users")'
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <BookmarkPlus className="h-4 w-4" />
          )}
          {saving ? "Saving..." : "Save scenario"}
        </button>
      </form>

      {error && (
        <div
          role="alert"
          className="mt-3 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {savedId && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-sm">
          <div className="flex items-center gap-2 text-emerald-900">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              Saved <strong>{savedName}</strong> as{" "}
              <code className="rounded bg-white px-1.5 py-0.5 text-xs">/scenario/{savedId}</code>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <CopyLinkButton path={`/scenario/${savedId}`} />
            <Link
              href={`/scenario/${savedId}`}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-800"
            >
              Open
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
