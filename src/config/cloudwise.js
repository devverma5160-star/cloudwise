/**
 * CloudWise — Single Source of Truth Configuration
 * Problem 2: Service-Model and Cost Advisor (Cloud Hackathon 2026, ABES Engineering College)
 *
 * All system parameters, pricing rates (INR ₹), presets, and metadata live in this
 * single file so any assumption can be modified in seconds during evaluation or viva.
 */

export const CLOUDWISE_CONFIG = {
  meta: {
    projectName: "CloudWise",
    studentName: "Dev Verma",
    rollNo: "2500320100431",
    problemNumber: 2,
    event: "Cloud Hackathon 2026 · ABES Engineering College, Ghaziabad",
    currency: "INR",
    currencySymbol: "₹",
  },

  system: {
    targetUtilisation: 0.7, // 70% target CPU/RPS utilisation ceiling
    minInstances: 1, // Never scale below 1 running instance
    scaleUpDelayHours: 1, // New instances requested at hour h serve traffic from h + 1
    hoursPerDay: 24,
    daysInMonth: 30,
    hoursInMonth: 720,
    breakEvenMonths: 48, // Horizon for on-premise vs cloud TCO analysis
  },

  // Safety validation bounds to keep inputs realistic and prevent runaway loops
  limits: {
    maxUsers: 10_000_000,
    maxRps: 500_000,
    maxStorageGb: 10_000_000,
    maxDataOutGb: 10_000_000,
    maxNameLength: 80,
  },

  // ABES Cloud fictional rate card (all monetary amounts in INR ₹)
  pricing: {
    iaasSmall: {
      key: "iaasSmall",
      shortLabel: "VM Small",
      label: "IaaS VM Small (2 vCPU, 4 GB)",
      pricePerHour: 4,
      capacityRps: 100,
      vcpu: 2,
      ramGb: 4,
    },
    iaasMedium: {
      key: "iaasMedium",
      shortLabel: "VM Medium",
      label: "IaaS VM Medium (4 vCPU, 8 GB)",
      pricePerHour: 8,
      capacityRps: 200,
      vcpu: 4,
      ramGb: 8,
    },
    iaasLarge: {
      key: "iaasLarge",
      shortLabel: "VM Large",
      label: "IaaS VM Large (8 vCPU, 16 GB)",
      pricePerHour: 16,
      capacityRps: 400,
      vcpu: 8,
      ramGb: 16,
    },
    reservedDiscount: 0.4, // 40% discount billed for all 720 hours/month
    paas: {
      key: "paas",
      shortLabel: "PaaS",
      label: "PaaS App Instance",
      pricePerHour: 6,
      capacityRps: 150,
    },
    saas: {
      key: "saas",
      shortLabel: "SaaS",
      label: "SaaS Subscription",
      pricePerUserMonth: 150, // Unlimited RPS capacity
    },
    onPrem: {
      key: "onPrem",
      shortLabel: "On-Prem",
      label: "On-premise Server (= VM Large)",
      capex: 240000,
      amortMonths: 36,
      monthlyUpkeep: 3000,
      capacityRps: 400,
    },
    storagePerGbMonth: 2,
    dataTransferOutPerGb: 5,
  },

  // Convenience order arrays used consistently across calculator, charts, and docs
  iaasSizes: ["iaasSmall", "iaasMedium", "iaasLarge"],
  elasticityOptions: ["iaasSmall", "iaasMedium", "iaasLarge", "paas"],

  // Recommendation threshold parameters (referenced directly by src/lib/rules.js)
  thresholds: {
    hybridPeakToAvgRatio: 2.0, // On-campus workloads above this ratio benefit from Hybrid bursting
    saasMaxPeakToAvgRatio: 2.5, // Standard/steady workloads below this ratio fit per-user SaaS cleanly
  },
};

/**
 * Built-in 24-hour workload presets (indices 0..23 represent 00:00..23:00).
 */
export const WORKLOAD_PRESETS = [
  {
    id: "college-erp",
    name: "College ERP",
    tagline: "Campus hours peak, sensitive student records on campus",
    users: 1200,
    storageGb: 500,
    dataOutGb: 200,
    osControl: false,
    dataOnCampus: true,
    sharedCampusCommunity: false,
    trafficCurve: [
      18, 12, 10, 10, 14, 24, 52, 110, 220, 310, 340, 290, 180, 260, 325, 295,
      210, 130, 85, 68, 55, 42, 30, 22,
    ],
  },
  {
    id: "food-delivery",
    name: "Food Delivery",
    tagline: "Sharp lunch & dinner demand surges with elastic public reach",
    users: 2500,
    storageGb: 300,
    dataOutGb: 800,
    osControl: false,
    dataOnCampus: false,
    sharedCampusCommunity: false,
    trafficCurve: [
      85, 55, 35, 25, 25, 40, 75, 130, 190, 175, 220, 410, 660, 620, 340, 210,
      260, 380, 560, 720, 690, 480, 280, 150,
    ],
  },
  {
    id: "ecommerce-flash",
    name: "E-commerce Flash Sale",
    tagline: "Extreme midday flash burst requiring full OS/kernel tuning",
    users: 800,
    storageGb: 1000,
    dataOutGb: 1500,
    osControl: true,
    dataOnCampus: false,
    sharedCampusCommunity: false,
    trafficCurve: [
      60, 45, 40, 38, 42, 65, 110, 190, 280, 420, 890, 1120, 980, 720, 510, 390,
      340, 380, 470, 540, 410, 290, 170, 95,
    ],
  },
];

/**
 * Bulk-fill helper curve generators for quick interactive editing.
 */
export const CURVE_TEMPLATES = {
  flat: () => Array(24).fill(150),
  dayPeak: () => [
    25, 20, 18, 18, 22, 38, 70, 130, 240, 320, 380, 400, 350, 360, 390, 340,
    260, 180, 120, 90, 70, 52, 38, 30,
  ],
  nightPeak: () => [
    360, 290, 210, 140, 90, 60, 45, 50, 65, 80, 95, 110, 120, 125, 130, 150,
    200, 280, 390, 520, 640, 680, 590, 460,
  ],
  zero: () => Array(24).fill(0),
};
