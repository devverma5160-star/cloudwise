import Link from "next/link";
import { CLOUDWISE_CONFIG } from "@/config/cloudwise";

export default function Footer() {
  const { meta, system } = CLOUDWISE_CONFIG;

  return (
    <footer className="border-t border-slate-200 bg-white mt-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
        <div>
          <p className="font-semibold text-slate-700">
            {meta.projectName} · {meta.event}
          </p>
          <p className="mt-0.5">
            {meta.studentName} · Roll No{" "}
            <span className="font-mono text-slate-700">{meta.rollNo}</span> ·
            Problem {meta.problemNumber}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="font-mono text-slate-600 tabular-nums">
            Target {Math.round(system.targetUtilisation * 100)}% · Min{" "}
            {system.minInstances} · {system.scaleUpDelayHours}h delay ·{" "}
            {system.hoursInMonth}h/mo
          </span>
          <Link
            href="/how-we-decide"
            className="no-print text-indigo-600 hover:text-indigo-800 font-medium"
          >
            Rules &amp; Rate Card
          </Link>
          <Link
            href="/health"
            target="_blank"
            className="no-print text-slate-600 hover:text-slate-900 font-mono"
          >
            /health
          </Link>
        </div>
      </div>
    </footer>
  );
}
