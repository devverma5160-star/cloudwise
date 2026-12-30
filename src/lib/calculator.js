import { CLOUDWISE_CONFIG } from "@/config/cloudwise";
import { evaluateRecommendation } from "@/lib/rules";

/**
 * Custom error raised when workload inputs fail validation.
 * API routes catch this to return HTTP 400 with structured details.
 */
export class ValidationError extends Error {
  constructor(message, details = []) {
    super(message);
    this.name = "ValidationError";
    this.details = details;
  }
}

function roundMoney(value) {
  return Math.round(value * 100) / 100;
}

/**
 * Helper to validate finite non-negative numbers with clear error messages.
 */
function assertNonNegativeFinite(value, fieldLabel, { max, integer = false } = {}) {
  if (value === null || value === undefined || value === "") {
    throw new ValidationError(`${fieldLabel} is required.`, [
      `${fieldLabel} must be a valid number.`,
    ]);
  }
  const num = Number(value);
  if (typeof value === "boolean" || !Number.isFinite(num)) {
    throw new ValidationError(`${fieldLabel} must be a finite number.`, [
      `${fieldLabel} received an invalid value: ${String(value)}.`,
    ]);
  }
  if (num < 0) {
    throw new ValidationError(`${fieldLabel} cannot be negative.`, [
      `${fieldLabel} must be ≥ 0 (received ${num}).`,
    ]);
  }
  if (integer && !Number.isInteger(num)) {
    throw new ValidationError(`${fieldLabel} must be a whole number.`, [
      `${fieldLabel} must be an integer (received ${num}).`,
    ]);
  }
  if (max !== undefined && num > max) {
    throw new ValidationError(
      `${fieldLabel} exceeds maximum supported value (${max.toLocaleString("en-IN")}).`,
      [`${fieldLabel} must be ≤ ${max.toLocaleString("en-IN")}.`]
    );
  }
  return num;
}

/**
 * Strictly validates and normalizes raw workload JSON.
 * Rejects negative numbers, non-finite values, wrong curve lengths (!= 24),
 * and non-numeric RPS values with descriptive error messages.
 */
export function validateWorkloadInput(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new ValidationError("Request payload must be a JSON object.", [
      "Expected an object containing users, trafficCurve, storageGb, dataOutGb, osControl, and dataOnCampus.",
    ]);
  }

  const errors = [];
  const { limits, system } = CLOUDWISE_CONFIG;

  const rawName = typeof raw.name === "string" ? raw.name.trim() : "Untitled Workload";
  const name = (rawName || "Untitled Workload").slice(0, limits.maxNameLength);
  const description =
    typeof raw.description === "string"
      ? raw.description.trim().slice(0, 280)
      : "";

  let users = 0;
  let storageGb = 0;
  let dataOutGb = 0;
  let trafficCurve = [];

  try {
    users = assertNonNegativeFinite(raw.users, "Users", {
      max: limits.maxUsers,
      integer: true,
    });
  } catch (err) {
    errors.push(err.message);
  }

  try {
    storageGb = assertNonNegativeFinite(raw.storageGb, "Storage (GB)", {
      max: limits.maxStorageGb,
    });
  } catch (err) {
    errors.push(err.message);
  }

  try {
    dataOutGb = assertNonNegativeFinite(
      raw.dataOutGb,
      "Data Transfer Out (GB)",
      { max: limits.maxDataOutGb }
    );
  } catch (err) {
    errors.push(err.message);
  }

  if (!Array.isArray(raw.trafficCurve)) {
    errors.push(
      `trafficCurve must be an array of exactly ${system.hoursPerDay} hourly RPS numbers.`
    );
  } else if (raw.trafficCurve.length !== system.hoursPerDay) {
    errors.push(
      `trafficCurve must contain exactly ${system.hoursPerDay} hourly values (received ${raw.trafficCurve.length}).`
    );
  } else {
    trafficCurve = raw.trafficCurve.map((val, idx) => {
      if (val === null || val === undefined || val === "" || typeof val === "boolean") {
        errors.push(`Hour ${idx} RPS must be a finite non-negative number.`);
        return 0;
      }
      const num = Number(val);
      if (!Number.isFinite(num)) {
        errors.push(`Hour ${idx} RPS must be a finite number (received ${String(val)}).`);
        return 0;
      }
      if (num < 0) {
        errors.push(`Hour ${idx} RPS cannot be negative (received ${num}).`);
        return 0;
      }
      if (num > limits.maxRps) {
        errors.push(
          `Hour ${idx} RPS exceeds maximum allowed (${limits.maxRps.toLocaleString("en-IN")}).`
        );
        return 0;
      }
      return num;
    });
  }

  if (typeof raw.osControl !== "boolean") {
    errors.push("osControl must be a boolean (true or false).");
  }
  if (typeof raw.dataOnCampus !== "boolean") {
    errors.push("dataOnCampus must be a boolean (true or false).");
  }
  if (
    raw.sharedCampusCommunity !== undefined &&
    typeof raw.sharedCampusCommunity !== "boolean"
  ) {
    errors.push("sharedCampusCommunity must be a boolean when provided.");
  }

  if (errors.length > 0) {
    throw new ValidationError(errors[0], errors);
  }

  return {
    name,
    description,
    users,
    storageGb,
    dataOutGb,
    trafficCurve,
    osControl: raw.osControl,
    dataOnCampus: raw.dataOnCampus,
    sharedCampusCommunity: Boolean(raw.sharedCampusCommunity),
  };
}

/**
 * Core instance sizing formula:
 * instancesNeeded(rps, capacity) = Math.max(minInstances, Math.ceil(rps / (capacity * targetUtilisation)))
 */
export function instancesNeeded(rps, capacityRps) {
  const { minInstances, targetUtilisation } = CLOUDWISE_CONFIG.system;
  if (!Number.isFinite(rps) || rps < 0) {
    throw new ValidationError(`Invalid RPS value: ${rps}`);
  }
  if (!Number.isFinite(capacityRps) || capacityRps <= 0) {
    throw new ValidationError(`Invalid instance capacity: ${capacityRps}`);
  }
  return Math.max(minInstances, Math.ceil(rps / (capacityRps * targetUtilisation)));
}

/**
 * Computes hourly elasticity metrics for a specific compute option (VM Small/Medium/Large or PaaS).
 * Models continuous cyclic traffic with a 1-hour scale-up delay where hour 0 wraps from hour 23.
 */
export function computeElasticity(trafficCurve, optionKey) {
  const { system, pricing } = CLOUDWISE_CONFIG;
  const spec = pricing[optionKey];
  if (!spec || !spec.capacityRps || !spec.pricePerHour) {
    throw new ValidationError(`Unsupported elasticity option: ${optionKey}`);
  }

  const needed = trafficCurve.map((rps) => instancesNeeded(rps, spec.capacityRps));
  const fixedPeak = Math.max(...needed);
  const totalNeededInstanceHours = needed.reduce((acc, n) => acc + n, 0);
  const totalFixedInstanceHours = fixedPeak * system.hoursPerDay;

  const breachHours = [];
  const hourly = needed.map((reqCount, h) => {
    // Cyclic wrap-around: hour 0 depends on hour 23 for scale-up readiness
    const prevNeeded = needed[(h + system.hoursPerDay - system.scaleUpDelayHours) % system.hoursPerDay];
    const active = reqCount > prevNeeded ? Math.max(system.minInstances, prevNeeded) : reqCount;
    const effectiveTargetCapacity = active * spec.capacityRps * system.targetUtilisation;
    const isBreach = reqCount > active;
    const deficitInstances = isBreach ? reqCount - active : 0;
    const capacityGapRps = isBreach
      ? Math.max(0, roundMoney(trafficCurve[h] - effectiveTargetCapacity))
      : 0;

    if (isBreach) {
      breachHours.push({
        hour: h,
        rps: trafficCurve[h],
        needed: reqCount,
        active,
        deficitInstances,
        effectiveTargetCapacity: roundMoney(effectiveTargetCapacity),
        capacityGapRps,
        wrappedFromHour23: h === 0,
      });
    }

    return {
      hour: h,
      label: `${String(h).padStart(2, "0")}:00`,
      rps: trafficCurve[h],
      needed: reqCount,
      active,
      fixedPeak,
      isBreach,
      deficitInstances,
      capacityGapRps,
    };
  });

  const overProvisioningWastePct =
    totalFixedInstanceHours > 0
      ? roundMoney(
          ((totalFixedInstanceHours - totalNeededInstanceHours) /
            totalFixedInstanceHours) *
            100
        )
      : 0;

  const moneySavedMonthly = roundMoney(
    (totalFixedInstanceHours - totalNeededInstanceHours) *
      spec.pricePerHour *
      system.daysInMonth
  );

  return {
    optionKey: spec.key,
    optionLabel: spec.label,
    shortLabel: spec.shortLabel,
    pricePerHour: spec.pricePerHour,
    capacityRps: spec.capacityRps,
    peakInstances: fixedPeak,
    totalNeededInstanceHours,
    totalFixedInstanceHours,
    overProvisioningWastePct,
    moneySavedMonthly,
    breachCount: breachHours.length,
    breachHours,
    hourly,
    wrapsFromHour23: true,
    note: "Continuous 24-hour cyclic traffic: hour 0 uses hour 23 as the previous hour when modelling the 1-hour scale-up delay.",
  };
}

/**
 * Computes full monthly (30-day / 720-hour) cost breakdown for every option,
 * keeping compute, storage, transfer, and total strictly separate.
 */
export function computeCostComparison(workload) {
  const { system, pricing, iaasSizes } = CLOUDWISE_CONFIG;
  const storageCost = roundMoney(workload.storageGb * pricing.storagePerGbMonth);
  const transferCost = roundMoney(
    workload.dataOutGb * pricing.dataTransferOutPerGb
  );

  const options = [];

  for (const key of iaasSizes) {
    const vm = pricing[key];
    const needed = workload.trafficCurve.map((rps) =>
      instancesNeeded(rps, vm.capacityRps)
    );
    const sumNeeded = needed.reduce((acc, n) => acc + n, 0);
    const peak = Math.max(...needed);

    // On-demand IaaS
    const odCompute = roundMoney(sumNeeded * vm.pricePerHour * system.daysInMonth);
    options.push({
      id: `${key}_ondemand`,
      group: "IaaS On-Demand",
      vmKey: key,
      billingMode: "On-Demand",
      shortLabel: `${vm.shortLabel} (OD)`,
      label: `${vm.label} — On-Demand`,
      serviceModel: "IaaS",
      capacityRps: vm.capacityRps,
      peakInstances: peak,
      instanceHoursPerDay: sumNeeded,
      compute: odCompute,
      storage: storageCost,
      transfer: transferCost,
      total: roundMoney(odCompute + storageCost + transferCost),
    });

    // Reserved IaaS (40% discount across all 720 hours/month)
    const resCompute = roundMoney(
      peak *
        vm.pricePerHour *
        (1 - pricing.reservedDiscount) *
        system.hoursInMonth
    );
    options.push({
      id: `${key}_reserved`,
      group: "IaaS Reserved",
      vmKey: key,
      billingMode: "Reserved",
      shortLabel: `${vm.shortLabel} (Res)`,
      label: `${vm.label} — Reserved (${Math.round(pricing.reservedDiscount * 100)}% off)`,
      serviceModel: "IaaS",
      capacityRps: vm.capacityRps,
      peakInstances: peak,
      instanceHoursPerDay: peak * system.hoursPerDay,
      compute: resCompute,
      storage: storageCost,
      transfer: transferCost,
      total: roundMoney(resCompute + storageCost + transferCost),
    });
  }

  // PaaS
  const paasNeeded = workload.trafficCurve.map((rps) =>
    instancesNeeded(rps, pricing.paas.capacityRps)
  );
  const paasSum = paasNeeded.reduce((acc, n) => acc + n, 0);
  const paasPeak = Math.max(...paasNeeded);
  const paasCompute = roundMoney(
    paasSum * pricing.paas.pricePerHour * system.daysInMonth
  );
  options.push({
    id: "paas",
    group: "PaaS",
    vmKey: "paas",
    billingMode: "On-Demand Elastic",
    shortLabel: "PaaS",
    label: pricing.paas.label,
    serviceModel: "PaaS",
    capacityRps: pricing.paas.capacityRps,
    peakInstances: paasPeak,
    instanceHoursPerDay: paasSum,
    compute: paasCompute,
    storage: storageCost,
    transfer: transferCost,
    total: roundMoney(paasCompute + storageCost + transferCost),
  });

  // SaaS (unlimited capacity; storage & transfer retained for apples-to-apples transparency)
  const saasCompute = roundMoney(
    workload.users * pricing.saas.pricePerUserMonth
  );
  options.push({
    id: "saas",
    group: "SaaS",
    vmKey: "saas",
    billingMode: "Per-user Monthly",
    shortLabel: "SaaS",
    label: `${pricing.saas.label} (Unlimited RPS)`,
    serviceModel: "SaaS",
    capacityRps: null,
    peakInstances: null,
    instanceHoursPerDay: null,
    compute: saasCompute,
    storage: storageCost,
    transfer: transferCost,
    total: roundMoney(saasCompute + storageCost + transferCost),
    note: "SaaS has unlimited RPS capacity. Separate storage & data transfer are shown for apples-to-apples comparison.",
  });

  // On-premise (= VM Large, 400 req/s)
  const onPremNeeded = workload.trafficCurve.map((rps) =>
    instancesNeeded(rps, pricing.onPrem.capacityRps)
  );
  const servers = Math.max(...onPremNeeded);
  const monthlyCapexAmort = pricing.onPrem.capex / pricing.onPrem.amortMonths;
  const onPremMonthlyUpkeepTotal = servers * pricing.onPrem.monthlyUpkeep;
  const onPremCompute = roundMoney(
    servers * (monthlyCapexAmort + pricing.onPrem.monthlyUpkeep)
  );
  options.push({
    id: "onprem",
    group: "On-Premise",
    vmKey: "onPrem",
    billingMode: "36-mo Amortised",
    shortLabel: "On-Prem",
    label: `${pricing.onPrem.label} × ${servers}`,
    serviceModel: "On-Premise",
    capacityRps: pricing.onPrem.capacityRps,
    peakInstances: servers,
    servers,
    monthlyCapexAmort: roundMoney(servers * monthlyCapexAmort),
    monthlyUpkeep: roundMoney(onPremMonthlyUpkeepTotal),
    compute: onPremCompute,
    storage: storageCost,
    transfer: transferCost,
    total: roundMoney(onPremCompute + storageCost + transferCost),
  });

  const sortedByTotal = [...options].sort((a, b) => a.total - b.total);
  const cheapestOption = sortedByTotal[0];

  const iaasOptions = options
    .filter((o) => o.serviceModel === "IaaS")
    .sort((a, b) => a.total - b.total);
  const cheapestIaasOption = iaasOptions[0];

  const cloudOptions = options
    .filter((o) => o.serviceModel !== "On-Premise")
    .sort((a, b) => a.total - b.total);
  const cheapestCloudOption = cloudOptions[0];

  return {
    storageCost,
    transferCost,
    options,
    cheapestOption,
    cheapestIaasOption,
    cheapestCloudOption,
    onPremOption: options.find((o) => o.id === "onprem"),
    paasOption: options.find((o) => o.id === "paas"),
    saasOption: options.find((o) => o.id === "saas"),
  };
}

/**
 * Bonus 1 — Mixed Plan Optimizer
 * Tests every integer reservedCount from 0..peakInstances across VM Small, Medium, and Large
 * to find the globally cheapest Reserved base + On-Demand top-up combination.
 */
export function computeMixedPlan(workload, storageCost, transferCost) {
  const { system, pricing, iaasSizes } = CLOUDWISE_CONFIG;
  const candidates = [];

  for (const key of iaasSizes) {
    const vm = pricing[key];
    const needed = workload.trafficCurve.map((rps) =>
      instancesNeeded(rps, vm.capacityRps)
    );
    const peak = Math.max(...needed);
    const sumNeeded = needed.reduce((acc, n) => acc + n, 0);

    const pureOnDemandCompute = roundMoney(
      sumNeeded * vm.pricePerHour * system.daysInMonth
    );
    const pureReservedCompute = roundMoney(
      peak *
        vm.pricePerHour *
        (1 - pricing.reservedDiscount) *
        system.hoursInMonth
    );

    let bestForVm = null;

    for (let reservedCount = 0; reservedCount <= peak; reservedCount++) {
      const reservedCost = roundMoney(
        reservedCount *
          vm.pricePerHour *
          (1 - pricing.reservedDiscount) *
          system.hoursInMonth
      );
      const onDemandInstanceHours = needed.reduce(
        (acc, n) => acc + Math.max(0, n - reservedCount),
        0
      );
      const onDemandTopUpCost = roundMoney(
        onDemandInstanceHours * vm.pricePerHour * system.daysInMonth
      );
      const monthlyCompute = roundMoney(reservedCost + onDemandTopUpCost);

      if (!bestForVm || monthlyCompute < bestForVm.monthlyCompute) {
        bestForVm = {
          vmKey: key,
          vmLabel: vm.label,
          shortLabel: vm.shortLabel,
          reservedCount,
          peakInstances: peak,
          maxOnDemandBurst: Math.max(0, peak - reservedCount),
          onDemandInstanceHoursPerDay: onDemandInstanceHours,
          reservedCost,
          onDemandTopUpCost,
          monthlyCompute,
          storageCost,
          transferCost,
          monthlyTotal: roundMoney(monthlyCompute + storageCost + transferCost),
          pureOnDemandCompute,
          pureReservedCompute,
          pureOnDemandTotal: roundMoney(
            pureOnDemandCompute + storageCost + transferCost
          ),
          pureReservedTotal: roundMoney(
            pureReservedCompute + storageCost + transferCost
          ),
          savingsVsOnDemand: roundMoney(pureOnDemandCompute - monthlyCompute),
          savingsVsReserved: roundMoney(pureReservedCompute - monthlyCompute),
        };
      }
    }

    candidates.push(bestForVm);
  }

  candidates.sort((a, b) => a.monthlyTotal - b.monthlyTotal);
  return {
    ...candidates[0],
    byVmSize: candidates,
  };
}

/**
 * Bonus 2 — On-Premise vs Cloud Break-Even Analysis (Months 1..48)
 */
export function computeBreakEven(workload, cheapestCloudOption, mixedPlan) {
  const { system, pricing } = CLOUDWISE_CONFIG;
  const storageCost = roundMoney(workload.storageGb * pricing.storagePerGbMonth);
  const transferCost = roundMoney(
    workload.dataOutGb * pricing.dataTransferOutPerGb
  );
  const servers = Math.max(
    ...workload.trafficCurve.map((rps) =>
      instancesNeeded(rps, pricing.onPrem.capacityRps)
    )
  );

  const upfrontCapex = servers * pricing.onPrem.capex;
  const monthlyOnPremCash =
    servers * pricing.onPrem.monthlyUpkeep + storageCost + transferCost;

  const series = [];
  let breakEvenMonthCloud = null;
  let breakEvenMonthMixed = null;

  for (let m = 1; m <= system.breakEvenMonths; m++) {
    const onPremCumulative = roundMoney(upfrontCapex + m * monthlyOnPremCash);
    const cloudCumulative = roundMoney(m * cheapestCloudOption.total);
    const mixedCumulative = roundMoney(m * mixedPlan.monthlyTotal);

    if (breakEvenMonthCloud === null && onPremCumulative <= cloudCumulative) {
      breakEvenMonthCloud = m;
    }
    if (breakEvenMonthMixed === null && onPremCumulative <= mixedCumulative) {
      breakEvenMonthMixed = m;
    }

    series.push({
      month: m,
      label: `M${m}`,
      onPremCumulative,
      cloudCumulative,
      mixedCumulative,
    });
  }

  return {
    horizonMonths: system.breakEvenMonths,
    servers,
    upfrontCapex: roundMoney(upfrontCapex),
    monthlyOnPremCash: roundMoney(monthlyOnPremCash),
    bestCloudLabel: cheapestCloudOption.shortLabel,
    bestCloudMonthlyTotal: cheapestCloudOption.total,
    mixedPlanLabel: `${mixedPlan.shortLabel} (${mixedPlan.reservedCount} Res + OD)`,
    mixedPlanMonthlyTotal: mixedPlan.monthlyTotal,
    breakEvenMonth: breakEvenMonthCloud,
    breakEvenMonthMixed,
    explanation:
      breakEvenMonthCloud !== null
        ? `On-premise breaks even with ${cheapestCloudOption.shortLabel} at Month ${breakEvenMonthCloud} (${breakEvenMonthMixed !== null ? `and Month ${breakEvenMonthMixed} vs Mixed Plan` : "does not break even vs Mixed Plan within 48 months"}).`
        : "Does not break even within 48 months",
    series,
  };
}

/**
 * Master entry point: validates input and computes the complete CloudWise report.
 */
export function analyzeWorkload(rawInput) {
  const workload = validateWorkloadInput(rawInput);
  const { system, pricing, elasticityOptions } = CLOUDWISE_CONFIG;

  const costs = computeCostComparison(workload);
  const mixedPlan = computeMixedPlan(
    workload,
    costs.storageCost,
    costs.transferCost
  );

  // Compute elasticity across all selectable options so UI pills switch instantaneously
  const elasticityByOption = {};
  for (const key of elasticityOptions) {
    elasticityByOption[key] = computeElasticity(workload.trafficCurve, key);
  }

  const peakRps = Math.max(...workload.trafficCurve);
  const sumRps = workload.trafficCurve.reduce((acc, v) => acc + v, 0);
  const avgRps = sumRps / system.hoursPerDay;
  const peakToAvgRatio = avgRps > 0 ? peakRps / avgRps : 1;

  const recommendation = evaluateRecommendation({
    workload,
    peakRps,
    avgRps,
    peakToAvgRatio,
    cheapestOption: costs.cheapestOption,
    cheapestIaasOption: costs.cheapestIaasOption,
    paasOption: costs.paasOption,
    saasOption: costs.saasOption,
    mixedPlan,
  });

  // Default elasticity view tracks recommended VM (or PaaS when PaaS/SaaS recommended)
  const defaultElasticityKey =
    recommendation.serviceModel === "IaaS"
      ? mixedPlan.vmKey
      : recommendation.serviceModel === "PaaS"
        ? "paas"
        : costs.cheapestIaasOption.vmKey;

  const breakEven = computeBreakEven(
    workload,
    costs.cheapestCloudOption,
    mixedPlan
  );

  return {
    workload,
    parametersUsed: {
      targetUtilisation: system.targetUtilisation,
      minInstances: system.minInstances,
      scaleUpDelayHours: system.scaleUpDelayHours,
      hoursPerDay: system.hoursPerDay,
      daysInMonth: system.daysInMonth,
      hoursInMonth: system.hoursInMonth,
      reservedDiscount: pricing.reservedDiscount,
      storagePerGbMonth: pricing.storagePerGbMonth,
      dataTransferOutPerGb: pricing.dataTransferOutPerGb,
    },
    recommendation,
    costComparison: costs.options,
    cheapestOption: costs.cheapestOption,
    cheapestIaasOption: costs.cheapestIaasOption,
    cheapestCloudOption: costs.cheapestCloudOption,
    mixedPlan,
    defaultElasticityKey,
    elasticity: elasticityByOption[defaultElasticityKey],
    elasticityByOption,
    breakEven,
  };
}
