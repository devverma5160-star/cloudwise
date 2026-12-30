import { CLOUDWISE_CONFIG } from "@/config/cloudwise";
import { formatINR } from "@/lib/format";

const { hybridPeakToAvgRatio, saasMaxPeakToAvgRatio } =
  CLOUDWISE_CONFIG.thresholds;

/**
 * Single source of truth for CloudWise recommendation rules.
 * Both src/lib/calculator.js and the /how-we-decide page consume this exact array
 * so live decisions and published documentation never drift apart.
 */
export const RECOMMENDATION_RULES = [
  // ── Service Model Rules (first match wins, outputs exactly 1 model) ──────
  {
    id: "SVC-01",
    category: "Service Model",
    priority: 1,
    output: "IaaS",
    title: "Custom OS or kernel-level control required",
    conditionText: "osControl === true",
    summary:
      "Workloads needing custom OS images, kernel flags, system packages, or direct hypervisor/VM control must run on Infrastructure as a Service (IaaS).",
    matches: (ctx) => ctx.workload.osControl === true,
    buildReason: (ctx) => {
      const vm = ctx.cheapestIaasOption;
      const mixed = ctx.mixedPlan;
      const planHint =
        mixed.monthlyTotal < vm.total
          ? `Optimal billing is a Mixed Plan (${mixed.vmLabel}: ${mixed.reservedCount} reserved + on-demand peak top-up at ${formatINR(mixed.monthlyTotal)}/mo).`
          : `Optimal billing is ${vm.label} (${vm.billingMode} at ${formatINR(vm.total)}/mo).`;
      return `OS-level control was requested, so IaaS is required to manage runtimes and system configuration directly. ${planHint}`;
    },
  },
  {
    id: "SVC-02",
    category: "Service Model",
    priority: 2,
    output: "SaaS",
    title: "Turnkey per-user SaaS economics beat PaaS",
    conditionText: `osControl === false && saas.total <= paas.total && peakToAvgRatio <= ${saasMaxPeakToAvgRatio.toFixed(1)}`,
    summary:
      "When OS access is unnecessary, traffic variability is moderate, and per-user SaaS pricing is less than or equal to managed PaaS compute, SaaS eliminates infrastructure operations entirely with unlimited capacity.",
    matches: (ctx) =>
      ctx.workload.osControl === false &&
      ctx.saasOption.total <= ctx.paasOption.total &&
      ctx.peakToAvgRatio <= saasMaxPeakToAvgRatio,
    buildReason: (ctx) =>
      `No OS control is needed, traffic variability is moderate (${ctx.peakToAvgRatio.toFixed(2)}× peak-to-average ≤ ${saasMaxPeakToAvgRatio.toFixed(1)}×), and SaaS (${formatINR(ctx.saasOption.total)}/mo for ${ctx.workload.users} users, unlimited capacity) is cheaper than or equal to PaaS (${formatINR(ctx.paasOption.total)}/mo).`,
  },
  {
    id: "SVC-03",
    category: "Service Model",
    priority: 3,
    output: "PaaS",
    title: "Managed elastic platform (default without OS control)",
    conditionText: "osControl === false (fallback)",
    summary:
      "For custom applications that do not require OS administration—especially when per-user SaaS is more expensive or traffic spikes exceed the SaaS variability threshold—PaaS provides managed auto-scaling with lower operational overhead than IaaS.",
    matches: (ctx) => ctx.workload.osControl === false,
    buildReason: (ctx) => {
      if (ctx.saasOption.total > ctx.paasOption.total) {
        return `No OS control is required, and PaaS (${formatINR(ctx.paasOption.total)}/mo) undercuts per-user SaaS (${formatINR(ctx.saasOption.total)}/mo) while automating scaling, patching, and runtime operations.`;
      }
      return `No OS control is required, but traffic is highly spiky (${ctx.peakToAvgRatio.toFixed(2)}× peak-to-average > ${saasMaxPeakToAvgRatio.toFixed(1)}×). PaaS delivers managed elasticity without VM administration overhead.`;
    },
  },

  // ── Deployment Model Rules (first match wins, outputs exactly 1 model) ───
  {
    id: "DEP-01",
    category: "Deployment Model",
    priority: 1,
    output: "Hybrid",
    title: "On-campus data residency with elastic peak bursting",
    conditionText: `dataOnCampus === true && peakToAvgRatio >= ${hybridPeakToAvgRatio.toFixed(1)}`,
    summary:
      "Sensitive data remains inside the campus private cloud for compliance, while high peak-to-average traffic bursts stateless compute safely into the public cloud instead of over-buying idle campus hardware.",
    matches: (ctx) =>
      ctx.workload.dataOnCampus === true &&
      ctx.peakToAvgRatio >= hybridPeakToAvgRatio,
    buildReason: (ctx) =>
      `Data must remain on campus, and the traffic curve has a high peak-to-average ratio (${ctx.peakToAvgRatio.toFixed(2)}× ≥ ${hybridPeakToAvgRatio.toFixed(1)}×). A Hybrid deployment keeps sensitive records on campus while bursting peak compute demand to the public cloud.`,
  },
  {
    id: "DEP-02",
    category: "Deployment Model",
    priority: 2,
    output: "Private",
    title: "Dedicated campus/private infrastructure",
    conditionText: `dataOnCampus === true && peakToAvgRatio < ${hybridPeakToAvgRatio.toFixed(1)}`,
    summary:
      "When data must remain on campus and traffic is relatively steady, a dedicated Private cloud guarantees strict physical/network isolation without unpredictable external bursting.",
    matches: (ctx) => ctx.workload.dataOnCampus === true,
    buildReason: (ctx) =>
      `Data must remain on campus and demand is steady (${ctx.peakToAvgRatio.toFixed(2)}× peak-to-average < ${hybridPeakToAvgRatio.toFixed(1)}×), making a dedicated Private deployment the cleanest fit for strict isolation and predictable utilisation.`,
  },
  {
    id: "DEP-03",
    category: "Deployment Model",
    priority: 3,
    output: "Community",
    title: "Shared academic or multi-institution cloud",
    conditionText: "dataOnCampus === false && sharedCampusCommunity === true",
    summary:
      "When campus-only data isolation is not required and multiple partner colleges/organizations share common governance and workloads, a Community cloud lowers cost while keeping shared policy control.",
    matches: (ctx) =>
      ctx.workload.dataOnCampus === false &&
      ctx.workload.sharedCampusCommunity === true,
    buildReason: (ctx) =>
      `Data does not require strict campus-only isolation and the shared multi-institution flag is enabled, making a Community cloud ideal for pooled academic infrastructure and shared governance.`,
  },
  {
    id: "DEP-04",
    category: "Deployment Model",
    priority: 4,
    output: "Public",
    title: "Full public cloud elasticity",
    conditionText: "dataOnCampus === false && sharedCampusCommunity === false",
    summary:
      "With no on-campus residency constraint, Public cloud offers instant horizontal scaling, pay-as-you-go billing, zero upfront CapEx, and the broadest selection of managed services.",
    matches: (ctx) => ctx.workload.dataOnCampus === false,
    buildReason: (ctx) =>
      `No on-campus data residency or shared community constraint is active, so Public cloud provides maximum elasticity, zero hardware CapEx, and lowest time-to-deploy.`,
  },
];

/**
 * Evaluates the ordered rule list to return exactly ONE service model
 * and ONE deployment model with matched rule IDs and plain-English reasoning.
 */
export function evaluateRecommendation(ctx) {
  const serviceRules = RECOMMENDATION_RULES.filter(
    (r) => r.category === "Service Model"
  ).sort((a, b) => a.priority - b.priority);

  const deploymentRules = RECOMMENDATION_RULES.filter(
    (r) => r.category === "Deployment Model"
  ).sort((a, b) => a.priority - b.priority);

  const matchedService = serviceRules.find((rule) => rule.matches(ctx));
  const matchedDeployment = deploymentRules.find((rule) => rule.matches(ctx));

  if (!matchedService || !matchedDeployment) {
    throw new Error(
      "Recommendation engine failed to match a service or deployment rule."
    );
  }

  const vmHint =
    matchedService.output === "IaaS"
      ? {
          recommendedVmKey: ctx.mixedPlan.vmKey,
          recommendedVmLabel: ctx.mixedPlan.vmLabel,
          recommendedBilling:
            ctx.mixedPlan.monthlyTotal < ctx.cheapestIaasOption.total
              ? `Mixed (${ctx.mixedPlan.reservedCount} Reserved + On-demand)`
              : ctx.cheapestIaasOption.billingMode,
          monthlyTotal: Math.min(
            ctx.mixedPlan.monthlyTotal,
            ctx.cheapestIaasOption.total
          ),
        }
      : matchedService.output === "PaaS"
        ? {
            recommendedVmKey: "paas",
            recommendedVmLabel: ctx.paasOption.label,
            recommendedBilling: "On-demand Elastic",
            monthlyTotal: ctx.paasOption.total,
          }
        : {
            recommendedVmKey: "saas",
            recommendedVmLabel: ctx.saasOption.label,
            recommendedBilling: "Per-user Monthly",
            monthlyTotal: ctx.saasOption.total,
          };

  return {
    serviceModel: matchedService.output,
    deploymentModel: matchedDeployment.output,
    matchedRuleIds: [matchedService.id, matchedDeployment.id],
    serviceRule: {
      id: matchedService.id,
      title: matchedService.title,
      conditionText: matchedService.conditionText,
      reason: matchedService.buildReason(ctx),
    },
    deploymentRule: {
      id: matchedDeployment.id,
      title: matchedDeployment.title,
      conditionText: matchedDeployment.conditionText,
      reason: matchedDeployment.buildReason(ctx),
    },
    reasons: [
      matchedService.buildReason(ctx),
      matchedDeployment.buildReason(ctx),
    ],
    sizingHint: vmHint,
    metrics: {
      peakRps: ctx.peakRps,
      avgRps: Number(ctx.avgRps.toFixed(2)),
      peakToAvgRatio: Number(ctx.peakToAvgRatio.toFixed(2)),
    },
  };
}
