"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeftRight,
  Bookmark,
  Check,
  Copy,
  Database,
  ExternalLink,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { formatINR, formatPercent, formatShortDate } from "@/lib/format";

export default function SavedScenariosSection({
  scenarios = [],
  loading,
  dbConfigured = true,
  errorMessage,
  onRefresh,
  onDelete,
  onCopyShareLink,
  copiedShareUrl,
}) {
  const [scenarioAId, setScenarioAId] = useState("");
  const [scenarioBId, setScenarioBId] = useState("");

  // Resolve defaults cleanly once at least two saved scenarios exist
  const effectiveA =
    scenarios.find((s) => s.id === scenarioAId) || scenarios[0] || null;
  const effectiveB =
    scenarios.find((s) => s.id === scenarioBId) ||
    scenarios.find((s) => s.id !== effectiveA?.id) ||
    null;

  const deltaCheapest =
    effectiveA && effectiveB
      ? effectiveB.summary.cheapestTotal - effectiveA.summary.cheapestTotal
      : 0;
  const deltaMixed =
    effectiveA && effectiveB
      ? effectiveB.summary.mixedTotal - effectiveA.summary.mixedTotal
      : 0;

  return (
    <section
      id="saved"
      aria-label="Saved scenarios and comparison"
      className="no-print cw-card p-5 sm:p-6 space-y-6 scroll-mt-20"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Bookmark className="h-4 w-4 text-indigo-600" />
            Saved Scenarios &amp; Side-by-Side Comparison
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            All saved reports are persisted statelessly in PostgreSQL with shareable links.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer disabled:opacity-60 self-start sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Friendly DB-Not-Configured or Error Banner */}
      {!dbConfigured || errorMessage ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
          <Database className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-amber-900 space-y-1">
            <p className="font-bold">
              {!dbConfigured
                ? "PostgreSQL not connected yet (Local Preview Mode)"
                : "Could not load saved scenarios"}
            </p>
            <p className="text-amber-800/90 leading-relaxed">
              {errorMessage ||
                "Cost estimation, elasticity simulation, mixed-plan optimization, and break-even charts work fully right now. To save and compare scenarios across sessions, add DATABASE_URL to your .env.local file (or Vercel Environment Variables)."}
            </p>
          </div>
        </div>
      ) : scenarios.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-10 text-center space-y-2">
          <Bookmark className="h-6 w-6 text-slate-400 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">
            No saved scenarios yet
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Click <strong>Save &amp; Get Share Link</strong> in the workload form above to store your first analysis in PostgreSQL and compare two workloads side by side.
          </p>
        </div>
      ) : (
        <>
          {/* Saved Scenarios Table */}
          <div className="cw-scroll overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-xs text-left min-w-[680px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Scenario</th>
                  <th className="px-4 py-3">Recommended</th>
                  <th className="px-4 py-3 text-right">Cheapest / mo</th>
                  <th className="px-4 py-3 text-right">Waste %</th>
                  <th className="px-4 py-3 text-right">SLA Breaches</th>
                  <th className="px-4 py-3">Saved</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scenarios.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <Link
                        href={item.shareUrl}
                        className="font-semibold text-slate-900 hover:text-indigo-700 transition"
                      >
                        {item.name}
                      </Link>
                      <span className="block text-[10px] font-mono text-slate-400 mt-0.5">
                        ID: {item.id} · {item.summary.users} users · {item.summary.peakRps} peak RPS
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        <span className="rounded bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                          {item.summary.serviceModel}
                        </span>
                        <span className="rounded bg-slate-100 border border-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                          {item.summary.deploymentModel}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-bold text-slate-900">
                      {formatINR(item.summary.cheapestTotal)}
                      <span className="block text-[10px] font-normal text-slate-500">
                        {item.summary.cheapestLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-amber-700">
                      {formatPercent(item.summary.overProvisioningWastePct)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      <span
                        className={
                          item.summary.breachCount > 0
                            ? "text-rose-700 font-semibold"
                            : "text-emerald-700"
                        }
                      >
                        {item.summary.breachCount}h
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                      {formatShortDate(item.created_at)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href={item.shareUrl}
                          title="Open shareable report"
                          className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 hover:text-indigo-700 hover:border-indigo-300 transition"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                        <button
                          type="button"
                          title="Copy share link"
                          onClick={() => onCopyShareLink(item.shareUrl)}
                          className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 hover:text-emerald-700 hover:border-emerald-300 transition cursor-pointer"
                        >
                          {copiedShareUrl === item.shareUrl ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          title="Delete scenario"
                          onClick={() => onDelete(item.id)}
                          className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-500 hover:text-rose-700 hover:border-rose-300 transition cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Side-by-Side Comparison */}
          {scenarios.length >= 2 && effectiveA && effectiveB && (
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 sm:p-5 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <ArrowLeftRight className="h-4 w-4 text-indigo-600" />
                  Side-by-Side Scenario Comparison
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <select
                    aria-label="Select Scenario A"
                    value={effectiveA.id}
                    onChange={(e) => setScenarioAId(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
                  >
                    {scenarios.map((s) => (
                      <option key={s.id} value={s.id}>
                        A: {s.name} ({s.id})
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Select Scenario B"
                    value={effectiveB.id}
                    onChange={(e) => setScenarioBId(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
                  >
                    {scenarios.map((s) => (
                      <option key={s.id} value={s.id}>
                        B: {s.name} ({s.id})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="cw-scroll overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-xs text-left min-w-[560px]">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">Metric</th>
                      <th className="px-4 py-2.5">{effectiveA.name} (A)</th>
                      <th className="px-4 py-2.5">{effectiveB.name} (B)</th>
                      <th className="px-4 py-2.5 text-right">Delta (B − A)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <CompareRow
                      label="Users / Storage / Transfer Out"
                      a={`${effectiveA.summary.users} / ${effectiveA.summary.storageGb} GB / ${effectiveA.summary.dataOutGb} GB`}
                      b={`${effectiveB.summary.users} / ${effectiveB.summary.storageGb} GB / ${effectiveB.summary.dataOutGb} GB`}
                      delta="—"
                    />
                    <CompareRow
                      label="Recommended Models"
                      a={`${effectiveA.summary.serviceModel} · ${effectiveA.summary.deploymentModel}`}
                      b={`${effectiveB.summary.serviceModel} · ${effectiveB.summary.deploymentModel}`}
                      delta="—"
                    />
                    <CompareRow
                      label="Cheapest Monthly Cost"
                      a={`${formatINR(effectiveA.summary.cheapestTotal)} (${effectiveA.summary.cheapestLabel})`}
                      b={`${formatINR(effectiveB.summary.cheapestTotal)} (${effectiveB.summary.cheapestLabel})`}
                      delta={
                        deltaCheapest === 0
                          ? "₹0"
                          : `${deltaCheapest > 0 ? "+" : ""}${formatINR(deltaCheapest)}`
                      }
                      highlight={deltaCheapest !== 0 ? (deltaCheapest < 0 ? "emerald" : "rose") : undefined}
                    />
                    <CompareRow
                      label="Best Mixed Plan Cost"
                      a={`${formatINR(effectiveA.summary.mixedTotal)} (${effectiveA.summary.mixedLabel})`}
                      b={`${formatINR(effectiveB.summary.mixedTotal)} (${effectiveB.summary.mixedLabel})`}
                      delta={
                        deltaMixed === 0
                          ? "₹0"
                          : `${deltaMixed > 0 ? "+" : ""}${formatINR(deltaMixed)}`
                      }
                      highlight={deltaMixed !== 0 ? (deltaMixed < 0 ? "emerald" : "rose") : undefined}
                    />
                    <CompareRow
                      label="Over-Provisioning Waste"
                      a={formatPercent(effectiveA.summary.overProvisioningWastePct)}
                      b={formatPercent(effectiveB.summary.overProvisioningWastePct)}
                      delta={`${(effectiveB.summary.overProvisioningWastePct - effectiveA.summary.overProvisioningWastePct).toFixed(1)} pp`}
                    />
                    <CompareRow
                      label="SLA Breach Hours"
                      a={`${effectiveA.summary.breachCount} / 24h`}
                      b={`${effectiveB.summary.breachCount} / 24h`}
                      delta={`${effectiveB.summary.breachCount - effectiveA.summary.breachCount >= 0 ? "+" : ""}${effectiveB.summary.breachCount - effectiveA.summary.breachCount}h`}
                    />
                    <CompareRow
                      label="On-Prem Break-Even Month"
                      a={effectiveA.summary.breakEvenMonth ? `Month ${effectiveA.summary.breakEvenMonth}` : "> 48 mo"}
                      b={effectiveB.summary.breakEvenMonth ? `Month ${effectiveB.summary.breakEvenMonth}` : "> 48 mo"}
                      delta="—"
                    />
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function CompareRow({ label, a, b, delta, highlight }) {
  const deltaClass =
    highlight === "emerald"
      ? "text-emerald-700 font-bold"
      : highlight === "rose"
        ? "text-rose-700 font-bold"
        : "text-slate-600";

  return (
    <tr className="hover:bg-slate-50/70">
      <td className="px-4 py-2.5 font-semibold text-slate-700">{label}</td>
      <td className="px-4 py-2.5 font-mono tabular-nums text-slate-800">{a}</td>
      <td className="px-4 py-2.5 font-mono tabular-nums text-slate-800">{b}</td>
      <td className={`px-4 py-2.5 text-right font-mono tabular-nums ${deltaClass}`}>
        {delta}
      </td>
    </tr>
  );
}
