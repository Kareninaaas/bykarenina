import type { ReactNode } from "react";
import Link from "next/link";
import CMSAuthGuard from "@/components/cms/CMSAuthGuard";

export const metadata = {
  title: "CMS Dashboard | Studio Karenina",
  description: "Content Management System for Portfolio Case Studies",
  robots: {
    index: false,
    follow: false,
  },
};

export default function CMSLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#FBFBFB] font-mono text-[#363636] antialiased selection:bg-neutral-900 selection:text-white">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-black/10 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-6">
            <Link
              href="/cms"
              className="flex items-center gap-2.5 text-sm font-semibold tracking-tight text-neutral-900 hover:opacity-80 transition-opacity"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded bg-black text-[11px] font-bold text-white">
                K
              </span>
              <span>Portfolio Studio CMS</span>
            </Link>
            <span className="text-neutral-300">/</span>
            <nav className="flex items-center gap-4 text-xs font-medium">
              <Link
                href="/cms"
                className="text-neutral-900 transition-colors hover:text-black font-semibold"
              >
                Case Studies
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-4 text-xs font-medium">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3.5 py-1.5 text-neutral-600 transition hover:border-black/30 hover:text-black"
            >
              <span>View Landing Site</span>
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M7 17l9.2-9.2M17 17V7H7" />
              </svg>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Container Protected by Firebase Auth */}
      <main className="mx-auto max-w-7xl px-6 py-8">
        <CMSAuthGuard>{children}</CMSAuthGuard>
      </main>
    </div>
  );
}
