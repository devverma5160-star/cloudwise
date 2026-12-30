import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Database } from "lucide-react";
import {
  DatabaseNotConfiguredError,
  getScenarioById,
  isDatabaseConfigured,
} from "@/lib/db";
import ScenarioReportView from "@/components/ScenarioReportView";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function ScenarioDetailPage({ params }) {
  const { id } = await params;

  if (!isDatabaseConfigured()) {
    return (
      <div className="cw-card p-8 text-center space-y-4 max-w-xl mx-auto my-8">
        <Database className="h-8 w-8 text-amber-600 mx-auto" />
        <h1 className="text-xl font-bold text-slate-900">
          PostgreSQL not configured
        </h1>
        <p className="text-sm text-slate-600">
          Shareable scenario reports are loaded directly from PostgreSQL via{" "}
          <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
            DATABASE_URL
          </code>
          . Add your Neon or PostgreSQL connection string to{" "}
          <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
            .env.local
          </code>{" "}
          (or Vercel Environment Variables) and reload this page.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Advisor
        </Link>
      </div>
    );
  }

  let scenario = null;
  try {
    scenario = await getScenarioById(id);
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      notFound();
    }
    throw err;
  }

  if (!scenario) {
    notFound();
  }

  return <ScenarioReportView scenario={scenario} />;
}
