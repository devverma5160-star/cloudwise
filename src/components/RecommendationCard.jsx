import Link from "next/link";
import { ArrowRight, CheckCircle2, CloudCog, Globe2, Shield, Sparkles } from "lucide-react";
import { formatINR } from "@/lib/format";

const SERVICE_STYLES = {
  IaaS: { badge: "bg-blue-50 text-blue-700 border-blue-200", accent: "text-blue-700" },
  PaaS: { badge: "bg-indigo-50 text-indigo-700 border-indigo-200", accent: "text-indigo-700" },
  SaaS: { badge: "bg-emerald-50 text-emerald-700 border-emerald-200", accent: "text-emerald-700" },
};

const DEPLOYMENT_STYLES = {
  Public: { badge: "bg-sky-50 text-sky-700 border-sky-200" },
  Private: { badge: "bg-amber-50 text-amber-800 border-amber-200" },
  Hybrid: { badge: "bg-violet-50 text-violet-700 border-violet-200" },
  Community: { badge: "bg-teal-50 text-teal-700 border-teal-200" },
};

export default function RecommendationCard({ analysis }) {
  const { recommendation, cheapestOption, mixedPlan, workload } = analysis;
  const svcStyle = SERVICE_STYLES[recommendation.serviceModel] || SERVICE_STYLES.PaaS;
  const depStyle =
    DEPLOYMENT_STYLES[recommendation.deploymentModel] || DEPLOYMENT_STYLES.Public;

  return (
    <section
      aria-label="CloudWise recommendation"
      className="cw-card overflow-hidden"
    >
      <div className="bg-slate-900 px-5 sm:px-6 py-5 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Recommended Architecture</span>
            <span className="text-slate-600">·</span>
            <span className="font-mono text-slate-300">{workload.name}</span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-xl bg-white/10 border border-white/15 px-3.5 py-2">
              <CloudCog className="h-4 w-4 text-indigo-300" />
              <span className="text-xs text-slate-300">Service Model</span>
              <span className="text-lg font-extrabold tracking-tight text-white">
                {recommendation.serviceModel}
              </span>
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-white/10 border border-white/15 px-3.5 py-2">
              <Globe2 className="h-4 w-4 text-emerald-300" />
              <span className="text-xs text-slate-300">Deployment Model</span>
              <span className="text-lg font-extrabold tracking-tight text-white">
                {recommendation.deploymentModel}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            {recommendation.matchedRuleIds.map((ruleId) => (
              <span
                key={ruleId}
                className="inline-flex items-center gap-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 px-2.5 py-0.5 text-[11px] font-mono font-semibold text-indigo-200"
              >
                <Shield className="h-3 w-3" />
                Rule {ruleId}
              </span>
            ))}
            <span className="text-xs text-slate-400 tabular-nums">
              Peak {recommendation.metrics.peakRps} RPS · Avg {recommendation.metrics.avgRps} RPS ·{" "}
              {recommendation.metrics.peakToAvgRatio}× ratio
            </span>
          </div>
        </div>

        {/* Cost Summary Highlight */}
        <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-2 shrink-0 border-t lg:border-t-0 lg:border-l border-white/15 pt-4 lg:pt-0 lg:pl-6">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Cheapest Monthly Option ({cheapestOption.shortLabel})
          </span>
          <div className="text-3xl sm:text-4xl font-extrabold font-mono tabular-nums tracking-tight text-emerald-400">
            {formatINR(cheapestOption.total)}
            <span className="text-sm font-normal text-slate-400">/mo</span>
          </div>
          <span className="text-xs text-slate-300 font-mono tabular-nums">
            Mixed Plan Best: {formatINR(mixedPlan.monthlyTotal)}/mo ({mixedPlan.shortLabel})
          </span>
        </div>
      </div>

      {/* Reasoning Body */}
      <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Plain-English Reasoning
          </h3>
          <div className="space-y-2.5">
            <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 border border-slate-100 p-3.5">
              <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
              <div className="text-sm text-slate-700 leading-relaxed">
                <span
                  className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] font-mono font-semibold mr-2 ${svcStyle.badge}`}
                >
                  {recommendation.serviceRule.id}
                </span>
                <span>{recommendation.serviceRule.reason}</span>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 border border-slate-100 p-3.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <div className="text-sm text-slate-700 leading-relaxed">
                <span
                  className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] font-mono font-semibold mr-2 ${depStyle.badge}`}
                >
                  {recommendation.deploymentRule.id}
                </span>
                <span>{recommendation.deploymentRule.reason}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 space-y-2.5">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-indigo-700">
            Recommended Sizing Hint
          </span>
          <p className="text-sm font-bold text-slate-900">
            {recommendation.sizingHint.recommendedVmLabel}
          </p>
          <p className="text-xs text-slate-600">
            Billing strategy:{" "}
            <strong className="text-slate-800">
              {recommendation.sizingHint.recommendedBilling}
            </strong>
          </p>
          <p className="text-lg font-extrabold font-mono tabular-nums text-indigo-700">
            {formatINR(recommendation.sizingHint.monthlyTotal)}
            <span className="text-xs font-medium text-indigo-500">/mo</span>
          </p>
          <Link
            href="/how-we-decide"
            className="no-print inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900 pt-1"
          >
            Inspect exact rules &amp; formula
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
