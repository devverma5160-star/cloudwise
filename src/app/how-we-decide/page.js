import Link from "next/link";
import { ArrowLeft, BookOpen, Calculator, Code2, IndianRupee, Settings2, Shield } from "lucide-react";
import { CLOUDWISE_CONFIG } from "@/config/cloudwise";
import { RECOMMENDATION_RULES } from "@/lib/rules";
import { formatINR } from "@/lib/format";

export const metadata = {
  title: `How We Decide — ${CLOUDWISE_CONFIG.meta.projectName}`,
  description:
    "Live documentation of CloudWise recommendation rules, ABES Cloud rate card, system parameters, and cost/elasticity formulas rendered directly from source code.",
};

export default function HowWeDecidePage() {
  const { system, pricing, iaasSizes } = CLOUDWISE_CONFIG;

  const serviceRules = RECOMMENDATION_RULES.filter(
    (r) => r.category === "Service Model"
  ).sort((a, b) => a.priority - b.priority);

  const deploymentRules = RECOMMENDATION_RULES.filter(
    (r) => r.category === "Deployment Model"
  ).sort((a, b) => a.priority - b.priority);

  const rateRows = [
    ...iaasSizes.map((key) => {
      const vm = pricing[key];
      return {
        label: vm.label,
        category: "IaaS (On-Demand)",
        rate: `₹${vm.pricePerHour} / hr`,
        capacity: `${vm.capacityRps} req/s`,
        notes: `Reserved: ${Math.round(pricing.reservedDiscount * 100)}% off across ${system.hoursInMonth} hrs/mo`,
      };
    }),
    {
      label: pricing.paas.label,
      category: "PaaS",
      rate: `₹${pricing.paas.pricePerHour} / hr`,
      capacity: `${pricing.paas.capacityRps} req/s`,
      notes: "Managed auto-scaling runtime billed hourly",
    },
    {
      label: pricing.saas.label,
      category: "SaaS",
      rate: `₹${pricing.saas.pricePerUserMonth} / user / mo`,
      capacity: "Unlimited",
      notes: "Storage & egress shown separately for apples-to-apples comparison",
    },
    {
      label: pricing.onPrem.label,
      category: "On-Premise",
      rate: `${formatINR(pricing.onPrem.capex)} CapEx + ${formatINR(pricing.onPrem.monthlyUpkeep)}/mo`,
      capacity: `${pricing.onPrem.capacityRps} req/s`,
      notes: `Amortised over ${pricing.onPrem.amortMonths} months (${formatINR(pricing.onPrem.capex / pricing.onPrem.amortMonths)}/mo + upkeep)`,
    },
    {
      label: "Block / Object Storage",
      category: "Shared Add-On",
      rate: `₹${pricing.storagePerGbMonth} / GB / mo`,
      capacity: "—",
      notes: "Applied identically to every option",
    },
    {
      label: "Data Transfer Out (Egress)",
      category: "Shared Add-On",
      rate: `₹${pricing.dataTransferOutPerGb} / GB`,
      capacity: "—",
      notes: "Applied identically to every option",
    },
  ];

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Advisor
        </Link>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 flex items-center gap-2.5">
          <BookOpen className="h-7 w-7 text-indigo-600" />
          How We Decide
        </h1>
        <p className="text-sm text-slate-600 max-w-3xl">
          Every rule, parameter, and rate below is rendered directly from{" "}
          <code className="rounded bg-slate-200/70 px-1.5 py-0.5 text-xs font-mono text-slate-800">
            src/lib/rules.js
          </code>{" "}
          and{" "}
          <code className="rounded bg-slate-200/70 px-1.5 py-0.5 text-xs font-mono text-slate-800">
            src/config/cloudwise.js
          </code>{" "}
          so documentation never drifts from the live calculation engine.
        </p>
      </header>

      {/* System Parameters */}
      <section
        id="parameters"
        className="cw-card p-5 sm:p-6 space-y-4 scroll-mt-20"
      >
        <div className="flex items-center gap-2">
          <Settings2 className="h-4 w-4 text-indigo-600" />
          <h2 className="text-base font-bold text-slate-900">
            System Parameters (Single Source of Truth)
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <ParamTile
            label="Target Utilisation"
            value={`${Math.round(system.targetUtilisation * 100)}%`}
            sub={`(${system.targetUtilisation})`}
          />
          <ParamTile
            label="Min Instances"
            value={`${system.minInstances}`}
            sub="floor / hour"
          />
          <ParamTile
            label="Scale-Up Delay"
            value={`${system.scaleUpDelayHours} hr`}
            sub="cyclic wrap"
          />
          <ParamTile
            label="Hours / Day"
            value={`${system.hoursPerDay}`}
            sub="00:00–23:00"
          />
          <ParamTile
            label="Days / Month"
            value={`${system.daysInMonth}`}
            sub={`${system.hoursInMonth} hrs/mo`}
          />
          <ParamTile
            label="Reserved Discount"
            value={`${Math.round(pricing.reservedDiscount * 100)}%`}
            sub="billed 720 hrs"
          />
        </div>
      </section>

      {/* Recommendation Rules */}
      <section className="space-y-6">
        <RuleGroup
          title="Service Model Rules (First Match Wins → Exactly 1 Output)"
          subtitle="Evaluated in priority order to choose between IaaS, PaaS, and SaaS."
          rules={serviceRules}
          badgeClass="bg-indigo-50 text-indigo-700 border-indigo-200"
        />

        <RuleGroup
          title="Deployment Model Rules (First Match Wins → Exactly 1 Output)"
          subtitle="Evaluated in priority order to choose between Hybrid, Private, Community, and Public."
          rules={deploymentRules}
          badgeClass="bg-emerald-50 text-emerald-700 border-emerald-200"
        />
      </section>

      {/* ABES Cloud Rate Card */}
      <section className="cw-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <IndianRupee className="h-4 w-4 text-indigo-600" />
          <h2 className="text-base font-bold text-slate-900">
            ABES Cloud Fictional Rate Card (INR ₹)
          </h2>
        </div>

        <div className="cw-scroll overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-sm text-left min-w-[640px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Resource</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Rate</th>
                <th className="px-4 py-3">Capacity</th>
                <th className="px-4 py-3">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rateRows.map((row) => (
                <tr key={row.label} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {row.label}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {row.category}
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-xs font-semibold text-indigo-700">
                    {row.rate}
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-xs text-slate-700">
                    {row.capacity}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {row.notes}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Formulas */}
      <section className="cw-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Calculator className="h-4 w-4 text-indigo-600" />
          <h2 className="text-base font-bold text-slate-900">
            Exact Formulas Used by the Engine
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormulaCard
            title="Instance Sizing"
            formula={`instancesNeeded(rps, capacity) =\n  Math.max(${system.minInstances}, Math.ceil(rps / (capacity × ${system.targetUtilisation})))`}
            note="Guarantees at least 1 running instance even when hourly traffic is 0 RPS."
          />
          <FormulaCard
            title="Cyclic 1-Hour Scale-Up Delay"
            formula={`prevNeeded = needed[(h + 23) % 24]\nactive[h] = needed[h] > prevNeeded\n  ? Math.max(${system.minInstances}, prevNeeded)\n  : needed[h]`}
            note="New instances requested at hour h serve traffic from hour h + 1; hour 0 wraps from hour 23. Any hour with needed[h] > active[h] is flagged as an SLA breach."
          />
          <FormulaCard
            title="On-Demand & Reserved Monthly Compute"
            formula={`onDemand = Σ needed[h] × pricePerHour × ${system.daysInMonth}\nreserved = max(needed) × pricePerHour × ${(1 - pricing.reservedDiscount).toFixed(2)} × ${system.hoursInMonth}`}
            note="Storage (GB × ₹2) and transfer out (GB × ₹5) are always added separately for full transparency."
          />
          <FormulaCard
            title="Over-Provisioning Waste & Monthly Savings"
            formula={`waste% = ((peak × 24 − Σ needed[h]) / (peak × 24)) × 100\nsaved₹ = (peak × 24 − Σ needed[h]) × pricePerHour × ${system.daysInMonth}`}
            note="Measures idle instance-hours avoided by scaling elastically compared to holding peak capacity 24×7."
          />
          <FormulaCard
            title="Bonus 1: Mixed Plan Optimizer"
            formula={`For each VM size & r in 0..peak:\n  cost(r) = r × price × ${(1 - pricing.reservedDiscount).toFixed(2)} × ${system.hoursInMonth}\n          + Σ max(0, needed[h] − r) × price × ${system.daysInMonth}`}
            note="Exhaustive integer search finds the globally cheapest Reserved base + On-demand peak top-up."
          />
          <FormulaCard
            title="Bonus 2: 48-Month Cumulative Break-Even"
            formula={`onPrem(m) = (servers × CapEx)\n  + m × (servers × upkeep + storage + transfer)\ncloud(m)  = m × bestCloudMonthlyTotal`}
            note="Break-even is the first month m ∈ [1..48] where onPrem(m) ≤ cloud(m)."
          />
        </div>
      </section>
    </div>
  );
}

function ParamTile({ label, value, sub }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
        {label}
      </span>
      <span className="mt-1 block text-xl font-extrabold font-mono tabular-nums text-slate-900">
        {value}
      </span>
      <span className="block text-[11px] font-mono text-slate-500">{sub}</span>
    </div>
  );
}

function RuleGroup({ title, subtitle, rules, badgeClass }) {
  return (
    <div className="cw-card p-5 sm:p-6 space-y-4">
      <div>
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Shield className="h-4 w-4 text-indigo-600" />
          {title}
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
      </div>

      <div className="space-y-3">
        {rules.map((rule) => (
          <div
            key={rule.id}
            className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-md border px-2 py-0.5 text-xs font-mono font-bold ${badgeClass}`}
                >
                  {rule.id}
                </span>
                <span className="text-sm font-bold text-slate-900">
                  {rule.title}
                </span>
              </div>
              <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                → {rule.output}
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <Code2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <code className="rounded bg-white border border-slate-200 px-2 py-0.5 font-mono text-[11px] text-slate-700 overflow-x-auto">
                {rule.conditionText}
              </code>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {rule.summary}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function FormulaCard({ title, formula, note }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2">
      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
        {title}
      </h3>
      <pre className="rounded-lg bg-slate-900 text-indigo-100 p-3 text-xs font-mono overflow-x-auto leading-relaxed">
        {formula}
      </pre>
      <p className="text-xs text-slate-500 leading-relaxed">{note}</p>
    </div>
  );
}
