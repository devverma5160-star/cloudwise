"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Cloud, BookOpen, Bookmark, SlidersHorizontal } from "lucide-react";
import { CLOUDWISE_CONFIG } from "@/config/cloudwise";

const NAV_ITEMS = [
  { href: "/", label: "Advisor", icon: SlidersHorizontal, matchExact: true },
  { href: "/how-we-decide", label: "How We Decide", icon: BookOpen },
  { href: "/#saved", label: "Saved & Compare", icon: Bookmark, isAnchor: true },
];

export default function Navbar() {
  const pathname = usePathname();
  const { targetUtilisation, minInstances, scaleUpDelayHours } =
    CLOUDWISE_CONFIG.system;

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Brand */}
          <Link
            href="/"
            id="nav-brand-link"
            className="flex items-center gap-2.5 group shrink-0"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-200 transition group-hover:bg-indigo-700">
              <Cloud className="h-5 w-5" strokeWidth={2.2} />
            </div>
            <div className="leading-tight">
              <span className="block text-base font-bold tracking-tight text-slate-900">
                {CLOUDWISE_CONFIG.meta.projectName}
              </span>
              <span className="hidden sm:block text-[11px] font-medium text-slate-500">
                Problem {CLOUDWISE_CONFIG.meta.problemNumber} · Service &amp; Cost Advisor
              </span>
            </div>
          </Link>

          {/* Navigation */}
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-1 sm:gap-1.5"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = item.matchExact
                ? pathname === item.href
                : !item.isAnchor && pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-sm font-medium transition ${
                    isActive
                      ? "bg-indigo-50 text-indigo-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="hidden md:inline">{item.label}</span>
                  <span className="md:hidden">
                    {item.href === "/"
                      ? "Advisor"
                      : item.href === "/how-we-decide"
                        ? "Rules"
                        : "Saved"}
                  </span>
                </Link>
              );
            })}
          </nav>

          {/* Live Config Badge sourced from src/config/cloudwise.js */}
          <Link
            href="/how-we-decide#parameters"
            title="Live system parameters from src/config/cloudwise.js"
            className="hidden lg:inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 hover:border-indigo-200 hover:bg-indigo-50/50 transition shrink-0 font-mono tabular-nums"
          >
            <span>{Math.round(targetUtilisation * 100)}% target</span>
            <span className="text-slate-300">·</span>
            <span>Min {minInstances}</span>
            <span className="text-slate-300">·</span>
            <span>{scaleUpDelayHours}h delay</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
