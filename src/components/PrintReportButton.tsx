"use client";

import { Printer } from "lucide-react";

interface PrintReportButtonProps {
  label?: string;
}

export function PrintReportButton({
  label = "Export PDF / Print report",
}: PrintReportButtonProps) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="no-print inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
    >
      <Printer className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}
