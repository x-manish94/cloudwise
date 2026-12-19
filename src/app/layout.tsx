import type { Metadata } from "next";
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
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
