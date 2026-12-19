"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Cloud } from "lucide-react";

const NAV_LINKS = [
  { href: "/", label: "Advisor" },
  { href: "/scenarios", label: "Scenarios" },
  { href: "/how-we-decide", label: "How we decide" },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="no-print sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 font-semibold tracking-tight text-slate-900"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white">
            <Cloud className="h-4 w-4" />
          </span>
          <span>CloudWise</span>
        </Link>

        <nav className="flex items-center gap-1 text-xs font-medium sm:gap-2 sm:text-sm">
          {NAV_LINKS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href) ||
                  (item.href === "/scenarios" && pathname.startsWith("/scenario"));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-2.5 py-1.5 transition sm:px-3 ${
                  active
                    ? "bg-teal-50 text-teal-800"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
