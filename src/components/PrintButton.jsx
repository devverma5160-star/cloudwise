"use client";

import { Printer } from "lucide-react";

export default function PrintButton({ label = "Export Report PDF", className = "" }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className={`no-print inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 hover:text-slate-900 cursor-pointer ${className}`}
    >
      <Printer className="h-4 w-4 text-slate-500" />
      <span>{label}</span>
    </button>
  );
}
