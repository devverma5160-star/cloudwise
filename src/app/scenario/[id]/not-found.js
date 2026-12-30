import Link from "next/link";
import { ArrowLeft, FileQuestion } from "lucide-react";

export default function ScenarioNotFound() {
  return (
    <div className="cw-card p-8 sm:p-10 text-center space-y-4 max-w-lg mx-auto my-10">
      <FileQuestion className="h-9 w-9 text-slate-400 mx-auto" />
      <h1 className="text-xl font-bold text-slate-900">Scenario not found</h1>
      <p className="text-sm text-slate-600">
        No saved CloudWise report matches this ID. It may have been deleted or the share link may be incomplete.
      </p>
      <Link
        href="/"
        className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition"
      >
        <ArrowLeft className="h-4 w-4" />
        Return to Advisor
      </Link>
    </div>
  );
}
