"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Award, Info, Layers } from "lucide-react";
import { formatCompactINR, formatINR } from "@/lib/format";
import ChartFrame from "@/components/ChartFrame";

export default function CostComparisonSection({ analysis }) {
  const { costComparison, cheapestOption, cheapestIaasOption } = analysis;

  const chartData = costComparison.map((item) => ({
    name: item.shortLabel,
    fullLabel: item.label,
    compute: item.compute,
    storage: item.storage,
    transfer: item.transfer,
    total: item.total,
  }));

  return (
    <section
      aria-label="Monthly cost comparison"
      className="cw-card p-5 sm:p-6 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Layers className="h-4 w-4 text-indigo-600" />
            Monthly Cost Comparison (30 Days / 720 Hours)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Compute, storage, and data transfer out are kept strictly separate for every option in INR (₹).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 font-semibold text-emerald-800">
            <Award className="h-3.5 w-3.5" />
            Cheapest: {cheapestOption.shortLabel} ({formatINR(cheapestOption.total)})
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 px-3 py-1 font-semibold text-blue-800">
            Best IaaS: {cheapestIaasOption.shortLabel} ({formatINR(cheapestIaasOption.total)})
          </span>
        </div>
      </div>

      {/* Stacked Bar Chart */}
      <div className="rounded-xl border border-slate-100 bg-slate-50/40 p-3 sm:p-4">
        <ChartFrame heightClass="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 12, right: 16, left: 6, bottom: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: "#475569", fontWeight: 500 }}
                tickLine={false}
                axisLine={{ stroke: "#cbd5e1" }}
                interval={0}
                angle={-18}
                textAnchor="end"
                height={50}
              />
              <YAxis
                tickFormatter={formatCompactINR}
                tick={{ fontSize: 11, fill: "#64748b" }}
                tickLine={false}
                axisLine={false}
                width={68}
              />
              <Tooltip
                formatter={(val, name) => [
                  formatINR(val),
                  name === "compute"
                    ? "Compute"
                    : name === "storage"
                      ? "Storage"
                      : "Data Transfer Out",
                ]}
                labelFormatter={(_, payload) =>
                  payload?.[0]?.payload?.fullLabel || ""
                }
                contentStyle={{
                  borderRadius: "10px",
                  border: "1px solid #e2e8f0",
                  boxShadow: "0 4px 12px rgb(15 23 42 / 0.08)",
                  fontSize: "12px",
                }}
              />
              <Legend
                verticalAlign="top"
                height={30}
                formatter={(val) =>
                  val === "compute"
                    ? "Compute"
                    : val === "storage"
                      ? "Storage"
                      : "Data Transfer Out"
                }
                wrapperStyle={{ fontSize: "12px" }}
              />
              <Bar
                dataKey="compute"
                stackId="cost"
                fill="#4f46e5"
                radius={[0, 0, 0, 0]}
                isAnimationActive={false}
              />
              <Bar
                dataKey="storage"
                stackId="cost"
                fill="#0ea5e9"
                radius={[0, 0, 0, 0]}
                isAnimationActive={false}
              />
              <Bar
                dataKey="transfer"
                stackId="cost"
                fill="#f59e0b"
                radius={[6, 6, 0, 0]}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </ChartFrame>
      </div>

      {/* Cost Breakdown Table */}
      <div className="cw-scroll overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-sm text-left min-w-[680px]">
          <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Option</th>
              <th className="px-4 py-3">Model / Billing</th>
              <th className="px-4 py-3 text-right">Peak Units</th>
              <th className="px-4 py-3 text-right">Compute (₹)</th>
              <th className="px-4 py-3 text-right">Storage (₹)</th>
              <th className="px-4 py-3 text-right">Transfer Out (₹)</th>
              <th className="px-4 py-3 text-right">Monthly Total (₹)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {costComparison.map((row) => {
              const isCheapest = row.id === cheapestOption.id;
              const isBestIaas =
                row.id === cheapestIaasOption.id && !isCheapest;

              return (
                <tr
                  key={row.id}
                  className={
                    isCheapest
                      ? "bg-emerald-50/70 font-medium"
                      : isBestIaas
                        ? "bg-blue-50/40"
                        : "hover:bg-slate-50/70"
                  }
                >
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    <div className="flex flex-wrap items-center gap-2">
                      <span>{row.label}</span>
                      {isCheapest && (
                        <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                          Winner
                        </span>
                      )}
                      {isBestIaas && (
                        <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                          Best IaaS
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {row.group} · {row.billingMode}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-xs text-slate-700">
                    {row.peakInstances === null ? "Unlimited" : row.peakInstances}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-800">
                    {formatINR(row.compute)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600">
                    {formatINR(row.storage)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600">
                    {formatINR(row.transfer)}
                  </td>
                  <td
                    className={`px-4 py-3 text-right font-mono tabular-nums font-bold ${
                      isCheapest ? "text-emerald-700" : "text-slate-900"
                    }`}
                  >
                    {formatINR(row.total)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Transparency Note */}
      <div className="flex items-start gap-2 rounded-lg bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 text-xs text-slate-600">
        <Info className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
        <p>
          <strong>Apples-to-apples transparency:</strong> SaaS includes unlimited RPS capacity priced strictly per user. Storage (₹2/GB/mo) and outbound data transfer (₹5/GB) are displayed separately on every row—including SaaS and On-premise—so totals remain directly comparable. On-premise compute amortises CapEx (₹2,40,000 / 36 mo = ₹6,667/server/mo) plus ₹3,000/server/mo upkeep.
        </p>
      </div>
    </section>
  );
}
