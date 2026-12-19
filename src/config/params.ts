/**
 * Single source of truth for EVERY CloudWise pricing, sizing, and simulation parameter.
 * Import values from this file everywhere — never hardcode magic numbers elsewhere.
 */

export const PROBLEM_NUMBER = 2;

export const TARGET_UTILISATION = 0.7;
export const MIN_INSTANCES = 1;
export const SCALE_UP_DELAY_HOURS = 1;

export const HOURS_PER_DAY = 24;
export const DAYS_PER_MONTH = 30;
export const HOURS_PER_MONTH = HOURS_PER_DAY * DAYS_PER_MONTH; // 720

/** Peak-to-average ratio above which a workload is classified as "spiky". */
export const SPIKY_PEAK_TO_AVG_THRESHOLD = 3;

/** Horizon used by the on-premise vs. cloud break-even calculation. */
export const BREAK_EVEN_MONTHS = 60;

/** Length of the short random ID generated for saved scenarios. */
export const SCENARIO_ID_LENGTH = 8;

/** Reserved IaaS discount fraction (40% off on-demand, billed for all 720 hours). */
export const RESERVED_DISCOUNT = 0.4;
export const RESERVED_PRICE_MULTIPLIER = 1 - RESERVED_DISCOUNT; // 0.6

export interface VmSizeSpec {
  id: "small" | "medium" | "large";
  label: string;
  pricePerHour: number; // INR (Rs) per hour per instance
  capacityRps: number; // requests per second at 100% utilisation
}

export const IAAS_VM_SIZES: readonly VmSizeSpec[] = [
  { id: "small", label: "VM Small", pricePerHour: 4, capacityRps: 100 },
  { id: "medium", label: "VM Medium", pricePerHour: 8, capacityRps: 200 },
  { id: "large", label: "VM Large", pricePerHour: 16, capacityRps: 400 },
] as const;

export const RATE_CARD = {
  iaas: {
    small: { label: "IaaS VM Small", pricePerHour: 4, capacityRps: 100 },
    medium: { label: "IaaS VM Medium", pricePerHour: 8, capacityRps: 200 },
    large: { label: "IaaS VM Large", pricePerHour: 16, capacityRps: 400 },
    reservedDiscount: RESERVED_DISCOUNT,
    reservedHoursPerMonth: HOURS_PER_MONTH,
  },
  paas: {
    label: "PaaS Instance",
    pricePerHour: 6,
    capacityRps: 150,
  },
  saas: {
    label: "SaaS Subscription",
    pricePerUserPerMonth: 150,
    capacityRps: Number.POSITIVE_INFINITY,
  },
  onPremise: {
    label: "On-Premise Server",
    capexUpfront: 240000, // Rs 2,40,000 one-time per server
    amortisationMonths: 36, // Rs 6,666.67 / month
    monthlyUpkeep: 3000, // Rs 3,000 / month per server
    capacityRps: 400, // VM Large equivalent
  },
  storagePerGbMonth: 2, // Rs 2 per GB-month
  dataTransferOutPerGb: 5, // Rs 5 per GB
} as const;

export interface AssumptionItem {
  id: string;
  title: string;
  description: string;
}

/**
 * Modelling assumptions displayed on the "How we decide" page and documented in README.
 */
export const ASSUMPTIONS: readonly AssumptionItem[] = [
  {
    id: "saas-bundled",
    title: "SaaS bundles storage and transfer",
    description:
      "Storage and outbound data transfer are treated as included in the Rs 150/user/month SaaS subscription, so both are shown as Rs 0.",
  },
  {
    id: "shared-storage-transfer",
    title: "Uniform storage and transfer rates",
    description:
      "Storage (Rs 2/GB-month) and outbound data transfer (Rs 5/GB) apply identically across On-demand IaaS, Reserved IaaS, PaaS, and On-premise options.",
  },
  {
    id: "initial-hour-warm",
    title: "Initial hour warm start",
    description:
      "At hour 0, instances are assumed to already be running to satisfy hour 0 demand. From hour 1 onward, scale-up takes 1 hour while scale-down is immediate.",
  },
  {
    id: "target-utilisation",
    title: "70% target utilisation headroom",
    description:
      "Capacity sizing reserves 30% headroom by computing ceil(rps / (capacity × 0.70)) with a minimum of 1 instance.",
  },
  {
    id: "thirty-day-month",
    title: "30-day billing month",
    description:
      "Monthly estimates multiply the representative 24-hour curve by 30 days (720 hours). Reserved IaaS bills peak instances for all 720 hours at a 40% discount.",
  },
  {
    id: "on-prem-amortisation",
    title: "On-premise 36-month amortisation",
    description:
      "Each on-premise server costs Rs 2,40,000 upfront amortised over 36 months (Rs 6,666.67/month) plus Rs 3,000/month upkeep, sized at 400 req/s (VM Large equivalent).",
  },
] as const;

export const CURRENCY_SYMBOL = "₹";
export const COMMIT_SHA_LENGTH = 7;

/** Shared validation bounds (used on both client form and API validation). */
export const INPUT_LIMITS = {
  maxUsers: 1_000_000,
  maxRps: 100_000,
  maxStorageGb: 1_000_000,
  maxDataOutGb: 1_000_000,
  maxScenarioNameLength: 80,
} as const;
