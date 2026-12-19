"use client";

import { AlertTriangle } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
      <AlertTriangle className="mx-auto h-8 w-8 text-rose-600" />
      <h2 className="mt-3 text-lg font-semibold text-rose-900">Something went wrong</h2>
      <p className="mt-1 text-sm text-rose-700">
        {error.message || "An unexpected error occurred while rendering this page."}
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-4 rounded-lg bg-rose-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-800"
      >
        Try again
      </button>
    </div>
  );
}
