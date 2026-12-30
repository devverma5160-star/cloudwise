"use client";

import { useState } from "react";
import {
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceArea,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Activity, AlertTriangle, CheckCircle2, Info, PiggyBank, TrendingDown } from "lucide-react";
import { CLOUDWISE_CONFIG } from "@/config/cloudwise";
import { formatHour, formatINR, formatPercent } from "@/lib/format";
import ChartFrame from "@/components/ChartFrame";

export default function ElasticitySimulator({ analysis }) {
  const { elasticityByOption, defaultElasticityKey } = analysis;
  const [selection, setSelection] = useState({
    defaultKey: defaultElasticityKey,
    optionKey: defaultElasticityKey || "iaasMedium",
  });

  // Automatically snap back to the new recommended default whenever the recommendation changes
  const selectedKey =
    selection.defaultKey === defaultElasticityKey &&
    elasticityByOption[selection.optionKey]
      ? selection.optionKey
      : defaultElasticityKey || "iaasMedium";

  function handleSelectOption(key) {
    setSelection({ defaultKey: defaultElasticityKey, optionKey: key });
  }

  const sim = elasticityByOption[selectedKey] || analysis.elasticity;
  const { system, pricing, elasticityOptions } = CLOUDWISE_CONFIG;

  const chartData = sim.hourly.map((point) => ({
    ...point,
    breachMarker: point.isBreach ? point.active : null,
  }));

  return (
    <section
      aria-label="24-hour elasticity simulator"
      className="cw-card p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Activity className="h-4 w-4 text-indigo-600" />
            24-Hour Elasticity Simulator ({system.scaleUpDelayHours}h Scale-Up Delay)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Compares fixed peak provisioning against hourly needed instances and delayed active capacity at {Math.round(system.targetUtilisation * 100)}% target utilisation.
          </p>
        </div>

        {/* Option Selector Pills */}
        <div className="no-print flex flex-wrap items-center gap-1.5">
          {elasticityOptions.map((key) => {
            const spec = pricing[key];
            const isSelected = key === sim.optionKey;
            return (
              <button
                key={key}
                type="button"
                id={`elasticity-pill-${key}`}
                onClick={() => handleSelectOption(key)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition border cursor-pointer ${
                  isSelected
                    ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                    : "bg-white text-slate-700 border-slate-200 hover:border-indigo-300 hover:text-indigo-700"
                }`}
              >
                {spec.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-800">
              Over-Provisioning Waste
            </span>
            <TrendingDown className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-1.5 text-2xl font-extrabold font-mono tabular-nums text-slate-900">
            {formatPercent(sim.overProvisioningWastePct)}
          </p>
          <p className="text-[11px] text-amber-800/80 mt-0.5 tabular-nums">
            {sim.totalFixedInstanceHours - sim.totalNeededInstanceHours} idle instance-hours/day vs fixed peak ({sim.peakInstances})
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-800">
              Monthly Money Saved
            </span>
            <PiggyBank className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-1.5 text-2xl font-extrabold font-mono tabular-nums text-emerald-800">
            {formatINR(sim.moneySavedMonthly)}
          </p>
          <p className="text-[11px] text-emerald-800/80 mt-0.5 tabular-nums">
            Auto-scaling vs holding {sim.peakInstances} × {sim.shortLabel} all 720h
          </p>
        </div>

        <div
          className={`rounded-xl border p-4 ${
            sim.breachCount > 0
              ? "border-rose-200 bg-rose-50/60"
              : "border-emerald-200 bg-emerald-50/40"
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-xs font-semibold ${
                sim.breachCount > 0 ? "text-rose-800" : "text-emerald-800"
              }`}
            >
              SLA Breach Hours
            </span>
            {sim.breachCount > 0 ? (
              <AlertTriangle className="h-4 w-4 text-rose-600" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            )}
          </div>
          <p
            className={`mt-1.5 text-2xl font-extrabold font-mono tabular-nums ${
              sim.breachCount > 0 ? "text-rose-700" : "text-emerald-700"
            }`}
          >
            {sim.breachCount} / 24 hrs
          </p>
          <p
            className={`text-[11px] mt-0.5 ${
              sim.breachCount > 0 ? "text-rose-700/80" : "text-emerald-700/80"
            }`}
          >
            {sim.breachCount > 0
              ? "Hours where active instances lag behind needed demand"
              : "Zero SLA breaches under this workload curve"}
          </p>
        </div>
      </div>

      {/* Elasticity Chart */}
      <div className="rounded-xl border border-slate-100 bg-slate-50/40 p-3 sm:p-4">
        <ChartFrame heightClass="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={chartData}
              margin={{ top: 14, right: 16, left: -12, bottom: 6 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "#475569" }}
                tickLine={false}
                axisLine={{ stroke: "#cbd5e1" }}
                interval={1}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "#64748b" }}
                tickLine={false}
                axisLine={false}
                width={42}
              />

              {/* Subtle shaded regions marking breached hours */}
              {sim.breachHours.map((b) => {
                const startLabel = formatHour(b.hour);
                return (
                  <ReferenceArea
                    key={b.hour}
                    x1={startLabel}
                    x2={startLabel}
                    fill="#fecdd3"
                    fillOpacity={0.55}
                    ifOverflow="extendDomain"
                  />
                );
              })}

              <Tooltip
                contentStyle={{
                  borderRadius: "10px",
                  border: "1px solid #e2e8f0",
                  boxShadow: "0 4px 12px rgb(15 23 42 / 0.08)",
                  fontSize: "12px",
                }}
                formatter={(val, name) => {
                  if (name === "fixedPeak") return [val, "Fixed Peak"];
                  if (name === "needed") return [val, "Needed Instances"];
                  if (name === "active") return [val, "Active (1h Delay)"];
                  if (name === "breachMarker") return [val, "SLA Breach Active"];
                  return [val, name];
                }}
                labelFormatter={(label, payload) => {
                  const row = payload?.[0]?.payload;
                  if (!row) return label;
                  return `${label} · ${row.rps} RPS${row.isBreach ? " · SLA BREACH" : ""}`;
                }}
              />
              <Legend
                verticalAlign="top"
                height={32}
                wrapperStyle={{ fontSize: "12px" }}
                formatter={(val) =>
                  val === "fixedPeak"
                    ? "Fixed Peak (No Scaling)"
                    : val === "needed"
                      ? "Needed Instances"
                      : val === "active"
                        ? "Active (After 1h Delay)"
                        : "SLA Breach"
                }
              />
              <Line
                type="stepAfter"
                dataKey="fixedPeak"
                stroke="#94a3b8"
                strokeWidth={2}
                strokeDasharray="6 4"
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="stepAfter"
                dataKey="needed"
                stroke="#4f46e5"
                strokeWidth={2.5}
                dot={{ r: 2.5, fill: "#4f46e5" }}
                isAnimationActive={false}
              />
              <Line
                type="stepAfter"
                dataKey="active"
                stroke="#059669"
                strokeWidth={2.2}
                dot={false}
                isAnimationActive={false}
              />
              <Scatter
                dataKey="breachMarker"
                fill="#e11d48"
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </ChartFrame>
      </div>

      {/* Cyclic Wrap Explanation */}
      <div className="flex items-start gap-2 rounded-lg bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 text-xs text-slate-600">
        <Info className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
        <p>
          <strong>Cyclic 1-hour delay rule:</strong> New instances requested during hour <code>h</code> only serve traffic starting at hour <code>h + 1</code>. Hour <strong>00:00 wraps around from hour 23:00</strong> so continuous daily traffic is modelled accurately. Currently simulating <strong>{sim.optionLabel}</strong> ({sim.capacityRps} RPS/unit, ₹{sim.pricePerHour}/hr).
        </p>
      </div>

      {/* Breached Hours Table */}
      {sim.breachCount > 0 && (
        <div className="cw-scroll overflow-x-auto rounded-xl border border-rose-200">
          <table className="w-full text-xs text-left min-w-[540px]">
            <thead className="bg-rose-50 border-b border-rose-200 text-[11px] font-bold uppercase tracking-wider text-rose-800">
              <tr>
                <th className="px-4 py-2.5">Breached Hour</th>
                <th className="px-4 py-2.5 text-right">Traffic (RPS)</th>
                <th className="px-4 py-2.5 text-right">Needed</th>
                <th className="px-4 py-2.5 text-right">Active (1h Delay)</th>
                <th className="px-4 py-2.5 text-right">Instance Deficit</th>
                <th className="px-4 py-2.5 text-right">Target Capacity Gap (RPS)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rose-100 bg-white">
              {sim.breachHours.map((b) => (
                <tr key={b.hour} className="hover:bg-rose-50/40">
                  <td className="px-4 py-2 font-mono font-semibold text-rose-800">
                    {formatHour(b.hour)}
                    {b.wrappedFromHour23 && (
                      <span className="ml-2 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-sans font-semibold text-rose-700">
                        wraps from 23:00
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2 text-right font-mono tabular-nums text-slate-800">
                    {b.rps}
                  </td>
                  <td className="px-4 py-2 text-right font-mono tabular-nums text-indigo-700 font-semibold">
                    {b.needed}
                  </td>
                  <td className="px-4 py-2 text-right font-mono tabular-nums text-emerald-700 font-semibold">
                    {b.active}
                  </td>
                  <td className="px-4 py-2 text-right font-mono tabular-nums text-rose-700 font-bold">
                    -{b.deficitInstances}
                  </td>
                  <td className="px-4 py-2 text-right font-mono tabular-nums text-rose-700">
                    {b.capacityGapRps} RPS
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
