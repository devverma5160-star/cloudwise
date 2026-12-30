"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CalendarClock, Combine, TrendingUp } from "lucide-react";
import { formatCompactINR, formatINR } from "@/lib/format";
import ChartFrame from "@/components/ChartFrame";

export default function BonusOptimizationSection({ analysis }) {
  const { mixedPlan, breakEven } = analysis;

  return (
    <section
      aria-label="Mixed plan optimization and break-even analysis"
      className="grid grid-cols-1 xl:grid-cols-12 gap-6"
    >
      {/* Bonus 1: Mixed Plan Optimizer */}
      <div className="cw-card p-5 sm:p-6 xl:col-span-5 flex flex-col gap-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-700 mb-2">
            Bonus 1 · Mixed Plan Optimizer
          </span>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Combine className="h-4 w-4 text-indigo-600" />
            Optimal Reserved + On-Demand Split
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Tests every integer reserved base (0 to peak) across Small, Medium, and Large IaaS VMs.
          </p>
        </div>

        <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-indigo-700 uppercase tracking-wider">
                Globally Cheapest Mix
              </p>
              <p className="text-sm font-bold text-slate-900 mt-0.5">
                {mixedPlan.vmLabel}
              </p>
            </div>
            <span className="text-xl font-extrabold font-mono tabular-nums text-indigo-800">
              {formatINR(mixedPlan.monthlyTotal)}
              <span className="text-xs font-normal text-indigo-600">/mo</span>
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-lg bg-white border border-indigo-100 px-3 py-2">
              <span className="block text-[10px] font-semibold uppercase text-slate-400">
                Reserved Base (720h)
              </span>
              <span className="text-sm font-bold font-mono tabular-nums text-slate-900">
                {mixedPlan.reservedCount} VM{mixedPlan.reservedCount === 1 ? "" : "s"}
              </span>
              <span className="block text-[11px] font-mono text-slate-500 tabular-nums">
                {formatINR(mixedPlan.reservedCost)}/mo
              </span>
            </div>

            <div className="rounded-lg bg-white border border-indigo-100 px-3 py-2">
              <span className="block text-[10px] font-semibold uppercase text-slate-400">
                On-Demand Peak Top-Up
              </span>
              <span className="text-sm font-bold font-mono tabular-nums text-slate-900">
                Up to +{mixedPlan.maxOnDemandBurst}
              </span>
              <span className="block text-[11px] font-mono text-slate-500 tabular-nums">
                {formatINR(mixedPlan.onDemandTopUpCost)}/mo
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1 text-xs">
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2">
              <span className="block text-[10px] font-semibold uppercase text-emerald-700">
                vs Pure On-Demand
              </span>
              <span className="font-mono font-bold tabular-nums text-emerald-800">
                Save {formatINR(mixedPlan.savingsVsOnDemand)}/mo
              </span>
            </div>
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2">
              <span className="block text-[10px] font-semibold uppercase text-emerald-700">
                vs Pure Reserved
              </span>
              <span className="font-mono font-bold tabular-nums text-emerald-800">
                Save {formatINR(mixedPlan.savingsVsReserved)}/mo
              </span>
            </div>
          </div>
        </div>

        {/* Comparison across all 3 VM sizes */}
        <div className="cw-scroll overflow-x-auto rounded-xl border border-slate-200 mt-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-3 py-2">VM Size</th>
                <th className="px-3 py-2 text-right">Res / Peak</th>
                <th className="px-3 py-2 text-right">Compute (₹)</th>
                <th className="px-3 py-2 text-right">Total (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {mixedPlan.byVmSize.map((cand) => {
                const isBest = cand.vmKey === mixedPlan.vmKey;
                return (
                  <tr
                    key={cand.vmKey}
                    className={isBest ? "bg-indigo-50/50 font-semibold" : ""}
                  >
                    <td className="px-3 py-2 text-slate-800">
                      {cand.shortLabel}
                      {isBest && (
                        <span className="ml-1.5 rounded bg-indigo-600 px-1.5 py-0.5 text-[9px] font-bold text-white uppercase">
                          Best
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-600">
                      {cand.reservedCount} / {cand.peakInstances}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-800">
                      {formatINR(cand.monthlyCompute)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-900">
                      {formatINR(cand.monthlyTotal)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bonus 2: Break-Even Analysis (Months 1-48) */}
      <div className="cw-card p-5 sm:p-6 xl:col-span-7 flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 mb-2">
              Bonus 2 · 48-Month TCO Break-Even
            </span>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-600" />
              On-Premise vs Cloud Cumulative Spend
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              On-prem includes {breakEven.servers} server{breakEven.servers === 1 ? "" : "s"} ({formatINR(breakEven.upfrontCapex)} upfront CapEx) + {formatINR(breakEven.monthlyOnPremCash)}/mo cash upkeep, storage &amp; transfer.
            </p>
          </div>

          <div className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-right">
            <span className="flex items-center justify-end gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <CalendarClock className="h-3.5 w-3.5 text-slate-400" />
              Break-Even Month
            </span>
            <p
              className={`text-lg font-extrabold font-mono tabular-nums ${
                breakEven.breakEvenMonth ? "text-emerald-700" : "text-slate-600"
              }`}
            >
              {breakEven.breakEvenMonth
                ? `Month ${breakEven.breakEvenMonth}`
                : "> 48 months"}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-100 bg-slate-50/40 p-3 sm:p-4 flex-1">
          <ChartFrame heightClass="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={breakEven.series}
                margin={{ top: 14, right: 16, left: 6, bottom: 6 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="month"
                  tickFormatter={(m) => `M${m}`}
                  tick={{ fontSize: 11, fill: "#475569" }}
                  tickLine={false}
                  axisLine={{ stroke: "#cbd5e1" }}
                  interval={5}
                />
                <YAxis
                  tickFormatter={formatCompactINR}
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  tickLine={false}
                  axisLine={false}
                  width={72}
                />
                {breakEven.breakEvenMonth && (
                  <ReferenceLine
                    x={breakEven.breakEvenMonth}
                    stroke="#059669"
                    strokeDasharray="4 4"
                    label={{
                      value: `BE: M${breakEven.breakEvenMonth}`,
                      position: "top",
                      fill: "#059669",
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  />
                )}
                <Tooltip
                  formatter={(val, name) => [
                    formatINR(val),
                    name === "onPremCumulative"
                      ? "On-Premise Cumulative"
                      : name === "cloudCumulative"
                        ? `Best Cloud (${breakEven.bestCloudLabel})`
                        : "Best Mixed Plan",
                  ]}
                  labelFormatter={(m) => `Month ${m}`}
                  contentStyle={{
                    borderRadius: "10px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                  }}
                />
                <Legend
                  verticalAlign="top"
                  height={30}
                  wrapperStyle={{ fontSize: "12px" }}
                  formatter={(val) =>
                    val === "onPremCumulative"
                      ? "On-Premise"
                      : val === "cloudCumulative"
                        ? `Best Cloud (${breakEven.bestCloudLabel})`
                        : "Mixed Plan"
                  }
                />
                <Line
                  type="monotone"
                  dataKey="onPremCumulative"
                  stroke="#d97706"
                  strokeWidth={2.5}
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="cloudCumulative"
                  stroke="#4f46e5"
                  strokeWidth={2.5}
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="mixedCumulative"
                  stroke="#059669"
                  strokeWidth={2}
                  strokeDasharray="5 4"
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartFrame>
        </div>

        <p className="text-xs text-slate-600 rounded-lg bg-slate-50 border border-slate-200/80 px-3.5 py-2.5">
          <strong>Verdict:</strong> {breakEven.explanation}
        </p>
      </div>
    </section>
  );
}
