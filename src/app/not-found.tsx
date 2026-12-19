import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">404</p>
      <h1 className="mt-1 text-2xl font-bold text-slate-900">Page or scenario not found</h1>
      <p className="mt-2 text-sm text-slate-600">
        The link you opened does not exist or the scenario ID could not be found.
      </p>
      <div className="mt-5 flex justify-center gap-3">
        <Link
          href="/"
          className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-800"
        >
          Advisor
        </Link>
        <Link
          href="/scenarios"
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Saved scenarios
        </Link>
      </div>
    </div>
  );
}
