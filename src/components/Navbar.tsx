import Link from "next/link";
import { Cloud } from "lucide-react";

export function Navbar() {
  return (
    <header className="no-print sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 font-semibold tracking-tight text-slate-900"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white">
            <Cloud className="h-4 w-4" />
          </span>
          <span>CloudWise</span>
        </Link>

        <nav className="flex items-center gap-4 text-sm font-medium text-slate-600 sm:gap-6">
          <Link href="/" className="transition hover:text-teal-700">
            Advisor
          </Link>
          <Link href="/scenarios" className="transition hover:text-teal-700">
            Scenarios
          </Link>
          <Link href="/how-we-decide" className="transition hover:text-teal-700">
            How we decide
          </Link>
        </nav>
      </div>
    </header>
  );
}
