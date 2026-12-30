"use client";

import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

/**
 * Delays Recharts ResponsiveContainer mounting until after hydration so
 * Next.js SSR never emits -1 width/height warnings while preserving layout height.
 */
export default function ChartFrame({ heightClass = "h-72", children }) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  return (
    <div className={`w-full min-w-0 ${heightClass}`}>
      {mounted ? (
        children
      ) : (
        <div className="h-full w-full rounded-xl bg-slate-100/70 animate-pulse flex items-center justify-center text-xs text-slate-400">
          Loading chart…
        </div>
      )}
    </div>
  );
}
