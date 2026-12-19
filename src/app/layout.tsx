import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

export const metadata: Metadata = {
  title: "CloudWise — Cloud Service-Model & Cost Advisor",
  description:
    "Compare IaaS, Reserved IaaS, PaaS, SaaS, and On-premise costs, elasticity, and deployment recommendations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col antialiased">
        <Navbar />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
          {children}
        </main>
        <footer className="no-print border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-slate-500 sm:px-6">
            <span>CloudWise · ABES Cloud Hackathon 2026 (Problem 2)</span>
            <div className="flex items-center gap-4">
              <Link href="/how-we-decide" className="hover:text-teal-700">
                Rules &amp; assumptions
              </Link>
              <a href="/health" className="hover:text-teal-700">
                /health
              </a>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
