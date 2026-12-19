import { Loader2 } from "lucide-react";

export default function Loading() {
  return (
    <div className="flex min-h-[260px] items-center justify-center">
      <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-600 shadow-sm">
        <Loader2 className="h-4 w-4 animate-spin text-teal-700" />
        <span>Loading CloudWise...</span>
      </div>
    </div>
  );
}
