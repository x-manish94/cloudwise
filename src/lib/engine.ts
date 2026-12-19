/**
 * Core CloudWise estimation, elasticity, recommendation, break-even, and mixed-plan engine.
 * Pure functions only — zero I/O, zero server state, 100% driven by src/config/params.ts.
 */

import {
  BREAK_EVEN_MONTHS,
  DAYS_PER_MONTH,
  HOURS_PER_DAY,
  HOURS_PER_MONTH,
  IAAS_VM_SIZES,
  MIN_INSTANCES,
  RATE_CARD,
  RESERVED_PRICE_MULTIPLIER,
  SCALE_UP_DELAY_HOURS,
  SPIKY_PEAK_TO_AVG_THRESHOLD,
  TARGET_UTILISATION,
  type VmSizeSpec,
} from "@/config/params";
import type { WorkloadInput } from "@/lib/validation";

export type ServiceModel = "IaaS" | "PaaS" | "SaaS";
export type DeploymentModel = "Private" | "Hybrid" | "Public" | "Community";

export interface SlaBreachHour {
  hour: number;
  rps: number;
  active: number;
  needed: number;
  deficit: number;
  reason: string;
}

export interface HourlyElasticityPoint {
  hour: number;
  rps: number;
  needed: number;
  active: number;
  fixed: number;
  isBreach: boolean;
}

export interface ElasticitySimulation {
  capacityRps: number;
  pricePerHour: number;
  hourly: HourlyElasticityPoint[];
  needed: number[];
  active: number[];
  fixedInstances: number;
  fixedInstanceHours: number;
  neededInstanceHours: number;
  activeInstanceHours: number;
  wastePercent: number;
  fixedMonthlyCompute: number;
  elasticMonthlyCompute: number;
  moneySavedMonthly: number;
  breachHours: SlaBreachHour[];
}

export type CostOptionKey =
  | "onDemandIaas"
  | "reservedIaas"
  | "paas"
  | "saas"
  | "onPremise";

export interface CostBreakdown {
  key: CostOptionKey;
  label: string;
  compute: number;
  storage: number;
  transfer: number;
  total: number;
  details: string;
  isCheapest: boolean;
  isCloud: boolean;
}

export interface VmCostVariant {
  size: VmSizeSpec["id"];
  label: string;
  capacityRps: number;
  pricePerHour: number;
  compute: number;
  storage: number;
  transfer: number;
  total: number;
  instances: number; // peak instances (for reserved) or peak needed (for on-demand)
  simulation?: ElasticitySimulation;
}

export interface RecommendationRuleDoc {
  id: string;
  category: "deployment" | "service";
  condition: string;
  outcome: string;
  explanation: string;
}

/**
 * Single source of truth for recommendation rules.
 * Exported so the "/how-we-decide" page renders directly from the same definitions.
 */
export const RECOMMENDATION_RULES: readonly RecommendationRuleDoc[] = [
  {
    id: "dep-private",
    category: "deployment",
    condition: "Data must stay on campus AND traffic is not very spiky (peak/avg ≤ 3)",
    outcome: "Private Cloud",
    explanation:
      "Campus-hosted private infrastructure enforces data residency while handling predictable load without bursting externally.",
  },
  {
    id: "dep-hybrid",
    category: "deployment",
    condition: "Data must stay on campus AND traffic is very spiky (peak/avg > 3)",
    outcome: "Hybrid Cloud",
    explanation:
      "Sensitive campus data remains on private infrastructure while sudden traffic spikes burst to elastic public compute.",
  },
  {
    id: "dep-community",
    category: "deployment",
    condition:
      "Shared with other colleges/clubs checkbox is ticked (without strict campus-only restriction)",
    outcome: "Community Cloud",
    explanation:
      "Peer institutions share governance, infrastructure, and operating costs under common policies.",
  },
  {
    id: "dep-public",
    category: "deployment",
    condition:
      "Data does not need to stay on campus (especially when traffic is spiky, peak/avg > 3)",
    outcome: "Public Cloud",
    explanation:
      "Elastic pay-per-use public cloud absorbs spikes with no upfront hardware purchase.",
  },
  {
    id: "svc-iaas",
    category: "service",
    condition: "Needs OS-level control is ticked",
    outcome: "IaaS",
    explanation:
      "Virtual machines give full operating system, kernel, networking, and custom runtime control.",
  },
  {
    id: "svc-saas",
    category: "service",
    condition: "Needs OS-level control is OFF AND Ready-made software is enough is ticked",
    outcome: "SaaS",
    explanation:
      "A managed subscription removes engineering, patching, and infrastructure overhead for standard workflows.",
  },
  {
    id: "svc-paas",
    category: "service",
    condition: "Needs OS-level control is OFF AND Ready-made software is NOT enough",
    outcome: "PaaS",
    explanation:
      "Custom application code deploys directly onto a managed platform without managing OS patching or servers.",
  },
] as const;

export interface RecommendationResult {
  serviceModel: ServiceModel;
  deploymentModel: DeploymentModel;
  reasons: string[];
  peakRps: number;
  avgRps: number;
  peakToAvgRatio: number;
  isSpiky: boolean;
}

export interface BreakEvenPoint {
  month: number;
  onPremCumulative: number;
  cloudCumulative: number;
}

export interface BreakEvenResult {
  cheapestCloudKey: CostOptionKey;
  cheapestCloudLabel: string;
  cheapestCloudMonthly: number;
  onPremServers: number;
  onPremUpfront: number;
  onPremMonthlyOngoing: number;
  breakEvenMonth: number | null;
  points: BreakEvenPoint[];
}

export interface MixedPlanCandidate {
  reservedCount: number;
  reservedCompute: number;
  onDemandCompute: number;
  storage: number;
  transfer: number;
  total: number;
}

export interface MixedPlanResult {
  vmSize: VmSizeSpec["id"];
  vmLabel: string;
  peakInstances: number;
  bestReservedCount: number;
  bestTotal: number;
  bestReservedCompute: number;
  bestOnDemandCompute: number;
  allOnDemandTotal: number;
  allReservedTotal: number;
  savingVsOnDemand: number;
  savingVsReserved: number;
  candidates: MixedPlanCandidate[];
}

export interface EstimateResult {
  trafficStats: {
    peakRps: number;
    minRps: number;
    avgRps: number;
    peakToAvgRatio: number;
    isSpiky: boolean;
  };
  recommendation: RecommendationResult;
  costs: {
    options: CostBreakdown[];
    cheapestKey: CostOptionKey;
    onDemandIaasVariants: VmCostVariant[];
    chosenOnDemandVm: VmSizeSpec["id"];
    reservedIaasVariants: VmCostVariant[];
    chosenReservedVm: VmSizeSpec["id"];
    onPremiseServers: number;
  };
  elasticity: ElasticitySimulation;
  paasElasticity: ElasticitySimulation;
  breakEven: BreakEvenResult;
  mixedPlan: MixedPlanResult;
}

/** Round currency amounts cleanly to 2 decimal places. */
export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * 1. Compute required instances for a given traffic rate and single-instance capacity.
 * Formula: max(MIN_INSTANCES, ceil(rps / (capacity * TARGET_UTILISATION)))
 */
export function instancesNeeded(rps: number, capacityRps: number): number {
  const effectiveCapacity = capacityRps * TARGET_UTILISATION;
  return Math.max(MIN_INSTANCES, Math.ceil(rps / effectiveCapacity));
}

/**
 * Basic summary metrics for a 24-hour req/s array.
 */
export function calculateTrafficStats(rpsCurve: readonly number[]) {
  const peakRps = Math.max(...rpsCurve);
  const minRps = Math.min(...rpsCurve);
  const sumRps = rpsCurve.reduce((acc, v) => acc + v, 0);
  const avgRps = sumRps / rpsCurve.length;
  const peakToAvgRatio = avgRps > 0 ? peakRps / avgRps : 0;
  const isSpiky = peakToAvgRatio > SPIKY_PEAK_TO_AVG_THRESHOLD;

  return {
    peakRps: roundMoney(peakRps),
    minRps: roundMoney(minRps),
    avgRps: roundMoney(avgRps),
    peakToAvgRatio: roundMoney(peakToAvgRatio),
    isSpiky,
  };
}

/**
 * 2. Simulate 24-hour elastic scaling with SCALE_UP_DELAY_HOURS.
 * Hour 0 starts warm (active[0] = needed[0]).
 * For h >= 1, active[h] = max(MIN_INSTANCES, needed[h - SCALE_UP_DELAY_HOURS]).
 * Any hour where active[h] < needed[h] is recorded as an SLA breach hour.
 */
export function simulateElasticity(
  rpsCurve: readonly number[],
  capacityRps: number,
  pricePerHour: number,
): ElasticitySimulation {
  const needed = rpsCurve.map((rps) => instancesNeeded(rps, capacityRps));
  const fixedInstances = Math.max(...needed);

  const active: number[] = [];
  const hourly: HourlyElasticityPoint[] = [];
  const breachHours: SlaBreachHour[] = [];

  for (let h = 0; h < rpsCurve.length; h++) {
    const activeCount =
      h < SCALE_UP_DELAY_HOURS
        ? needed[h]
        : Math.max(MIN_INSTANCES, needed[h - SCALE_UP_DELAY_HOURS]);

    active.push(activeCount);
    const isBreach = activeCount < needed[h];

    hourly.push({
      hour: h,
      rps: rpsCurve[h],
      needed: needed[h],
      active: activeCount,
      fixed: fixedInstances,
      isBreach,
    });

    if (isBreach) {
      const deficit = needed[h] - activeCount;
      breachHours.push({
        hour: h,
        rps: rpsCurve[h],
        active: activeCount,
        needed: needed[h],
        deficit,
        reason: `Scale-up delay (${SCALE_UP_DELAY_HOURS} hr): demand jumped from ${needed[h - SCALE_UP_DELAY_HOURS]} to ${needed[h]} instances, leaving ${activeCount} active (${deficit} short).`,
      });
    }
  }

  const fixedInstanceHours = fixedInstances * HOURS_PER_DAY;
  const neededInstanceHours = needed.reduce((acc, n) => acc + n, 0);
  const activeInstanceHours = active.reduce((acc, a) => acc + a, 0);

  const wastePercent =
    fixedInstanceHours > 0
      ? roundMoney(((fixedInstanceHours - neededInstanceHours) / fixedInstanceHours) * 100)
      : 0;

  const fixedMonthlyCompute = roundMoney(fixedInstanceHours * pricePerHour * DAYS_PER_MONTH);
  const elasticMonthlyCompute = roundMoney(activeInstanceHours * pricePerHour * DAYS_PER_MONTH);
  const moneySavedMonthly = roundMoney(fixedMonthlyCompute - elasticMonthlyCompute);

  return {
    capacityRps,
    pricePerHour,
    hourly,
    needed,
    active,
    fixedInstances,
    fixedInstanceHours,
    neededInstanceHours,
    activeInstanceHours,
    wastePercent,
    fixedMonthlyCompute,
    elasticMonthlyCompute,
    moneySavedMonthly,
    breachHours,
  };
}

/**
 * 3. Compute monthly (30-day) costs for all 5 options and identify the cheapest.
 */
export function calculateCosts(input: WorkloadInput) {
  const storage = roundMoney(input.storageGb * RATE_CARD.storagePerGbMonth);
  const transfer = roundMoney(input.dataOutGb * RATE_CARD.dataTransferOutPerGb);

  // On-demand IaaS across Small, Medium, Large
  const onDemandIaasVariants: VmCostVariant[] = IAAS_VM_SIZES.map((spec) => {
    const sim = simulateElasticity(input.rps, spec.capacityRps, spec.pricePerHour);
    const compute = sim.elasticMonthlyCompute;
    return {
      size: spec.id,
      label: spec.label,
      capacityRps: spec.capacityRps,
      pricePerHour: spec.pricePerHour,
      compute,
      storage,
      transfer,
      total: roundMoney(compute + storage + transfer),
      instances: sim.fixedInstances,
      simulation: sim,
    };
  });

  const bestOnDemand = onDemandIaasVariants.reduce((best, curr) =>
    curr.compute < best.compute ? curr : best,
  );

  // Reserved IaaS: 40% discount, billed for ALL 720 hours at peak instance count
  const reservedIaasVariants: VmCostVariant[] = IAAS_VM_SIZES.map((spec) => {
    const needed = input.rps.map((rps) => instancesNeeded(rps, spec.capacityRps));
    const peakInstances = Math.max(...needed);
    const compute = roundMoney(
      peakInstances * spec.pricePerHour * RESERVED_PRICE_MULTIPLIER * HOURS_PER_MONTH,
    );
    return {
      size: spec.id,
      label: spec.label,
      capacityRps: spec.capacityRps,
      pricePerHour: spec.pricePerHour,
      compute,
      storage,
      transfer,
      total: roundMoney(compute + storage + transfer),
      instances: peakInstances,
    };
  });

  const bestReserved = reservedIaasVariants.reduce((best, curr) =>
    curr.compute < best.compute ? curr : best,
  );

  // PaaS elastic simulation (150 req/s, Rs 6/hr)
  const paasSim = simulateElasticity(
    input.rps,
    RATE_CARD.paas.capacityRps,
    RATE_CARD.paas.pricePerHour,
  );

  // SaaS (per user/month, storage and transfer bundled as 0)
  const saasCompute = roundMoney(input.users * RATE_CARD.saas.pricePerUserPerMonth);

  // On-premise: ceil(peakRps / (400 * 0.7)) servers
  const peakRps = Math.max(...input.rps);
  const onPremiseServers = Math.ceil(
    peakRps / (RATE_CARD.onPremise.capacityRps * TARGET_UTILISATION),
  );
  const monthlyCapexPerServer =
    RATE_CARD.onPremise.capexUpfront / RATE_CARD.onPremise.amortisationMonths;
  const onPremiseCompute = roundMoney(
    onPremiseServers * (monthlyCapexPerServer + RATE_CARD.onPremise.monthlyUpkeep),
  );

  const rawOptions: Omit<CostBreakdown, "isCheapest">[] = [
    {
      key: "onDemandIaas",
      label: "On-demand IaaS",
      compute: bestOnDemand.compute,
      storage,
      transfer,
      total: bestOnDemand.total,
      details: `${bestOnDemand.label} (₹${bestOnDemand.pricePerHour}/hr, ${bestOnDemand.capacityRps} req/s), peak ${bestOnDemand.instances} VM(s)`,
      isCloud: true,
    },
    {
      key: "reservedIaas",
      label: "Reserved IaaS",
      compute: bestReserved.compute,
      storage,
      transfer,
      total: bestReserved.total,
      details: `${bestReserved.label} × ${bestReserved.instances} peak VM(s), ${Math.round(RATE_CARD.iaas.reservedDiscount * 100)}% off × ${HOURS_PER_MONTH} hrs`,
      isCloud: true,
    },
    {
      key: "paas",
      label: "PaaS",
      compute: paasSim.elasticMonthlyCompute,
      storage,
      transfer,
      total: roundMoney(paasSim.elasticMonthlyCompute + storage + transfer),
      details: `${RATE_CARD.paas.capacityRps} req/s @ ₹${RATE_CARD.paas.pricePerHour}/hr, peak ${paasSim.fixedInstances} instance(s)`,
      isCloud: true,
    },
    {
      key: "saas",
      label: "SaaS",
      compute: saasCompute,
      storage: 0,
      transfer: 0,
      total: saasCompute,
      details: `${input.users} user(s) × ₹${RATE_CARD.saas.pricePerUserPerMonth}/user/mo (storage & transfer bundled)`,
      isCloud: true,
    },
    {
      key: "onPremise",
      label: "On-premise",
      compute: onPremiseCompute,
      storage,
      transfer,
      total: roundMoney(onPremiseCompute + storage + transfer),
      details: `${onPremiseServers} server(s) (${RATE_CARD.onPremise.capacityRps} req/s each), amortised over ${RATE_CARD.onPremise.amortisationMonths} mo + ₹${RATE_CARD.onPremise.monthlyUpkeep.toLocaleString("en-IN")}/mo upkeep`,
      isCloud: false,
    },
  ];

  const cheapestOption = rawOptions.reduce((best, curr) =>
    curr.total < best.total ? curr : best,
  );

  const options: CostBreakdown[] = rawOptions.map((opt) => ({
    ...opt,
    isCheapest: opt.key === cheapestOption.key,
  }));

  return {
    options,
    cheapestKey: cheapestOption.key,
    onDemandIaasVariants,
    chosenOnDemandVm: bestOnDemand.size,
    chosenOnDemandSimulation: bestOnDemand.simulation!,
    reservedIaasVariants,
    chosenReservedVm: bestReserved.size,
    paasSimulation: paasSim,
    onPremiseServers,
    storage,
    transfer,
  };
}

/**
 * 4. Rule-based recommendation engine interpolating real input numbers into every reason.
 */
export function recommendArchitecture(input: WorkloadInput): RecommendationResult {
  const stats = calculateTrafficStats(input.rps);
  const reasons: string[] = [];

  // Deployment model
  let deploymentModel: DeploymentModel;
  if (input.dataMustStayOnCampus) {
    if (stats.isSpiky) {
      deploymentModel = "Hybrid";
      reasons.push(
        `Campus data residency is required, and traffic is spiky (peak ${stats.peakRps} req/s ÷ avg ${stats.avgRps} req/s = ${stats.peakToAvgRatio}x > ${SPIKY_PEAK_TO_AVG_THRESHOLD}x), so Hybrid keeps campus data private while bursting spikes to public cloud.`,
      );
    } else {
      deploymentModel = "Private";
      reasons.push(
        `Campus data residency is required and traffic is steady enough (peak/avg ratio ${stats.peakToAvgRatio}x ≤ ${SPIKY_PEAK_TO_AVG_THRESHOLD}x), so Private cloud keeps all ${input.storageGb} GB of data on campus.`,
      );
    }
    if (input.sharedWithColleges) {
      reasons.push(
        `You also marked this workload as shared with other colleges/clubs: consider a Community cloud zone for the non-restricted shared services.`,
      );
    }
  } else if (input.sharedWithColleges) {
    deploymentModel = "Community";
    reasons.push(
      `Shared with other colleges/clubs is ticked without campus-only data restriction, so a Community cloud lets partner institutions share costs across ${input.users} users and ${input.storageGb} GB storage.`,
    );
    if (stats.isSpiky) {
      reasons.push(
        `Because traffic is spiky (peak ${stats.peakRps} req/s vs avg ${stats.avgRps} req/s, ratio ${stats.peakToAvgRatio}x > ${SPIKY_PEAK_TO_AVG_THRESHOLD}x), pair the Community cloud with elastic public bursting.`,
      );
    }
  } else {
    deploymentModel = "Public";
    if (stats.isSpiky) {
      reasons.push(
        `Data does not need to stay on campus and traffic is spiky (peak ${stats.peakRps} req/s ÷ avg ${stats.avgRps} req/s = ${stats.peakToAvgRatio}x > ${SPIKY_PEAK_TO_AVG_THRESHOLD}x), making Public cloud best for pay-per-use elasticity.`,
      );
    } else {
      reasons.push(
        `Data does not need to stay on campus (peak ${stats.peakRps} req/s, avg ${stats.avgRps} req/s, ratio ${stats.peakToAvgRatio}x ≤ ${SPIKY_PEAK_TO_AVG_THRESHOLD}x), so Public cloud avoids upfront hardware cost for ${input.dataOutGb} GB/mo outbound traffic.`,
      );
    }
  }

  // Service model
  let serviceModel: ServiceModel;
  if (input.needsOsControl) {
    serviceModel = "IaaS";
    reasons.push(
      `OS-level control is required, so IaaS gives full VM access to serve ${stats.peakRps} req/s peak across ${input.users} users.`,
    );
  } else if (input.readyMadeSoftwareEnough) {
    serviceModel = "SaaS";
    reasons.push(
      `OS-level control is not needed and ready-made software is enough, so SaaS covers ${input.users} users at ₹${RATE_CARD.saas.pricePerUserPerMonth}/user/month (₹${roundMoney(input.users * RATE_CARD.saas.pricePerUserPerMonth).toLocaleString("en-IN")}/mo) with storage and transfer bundled.`,
    );
  } else {
    serviceModel = "PaaS";
    reasons.push(
      `Custom application without OS-level control fits PaaS: deploy directly onto managed ${RATE_CARD.paas.capacityRps} req/s instances (₹${RATE_CARD.paas.pricePerHour}/hr) for ${input.users} users and ${input.storageGb} GB storage.`,
    );
  }

  return {
    serviceModel,
    deploymentModel,
    reasons,
    peakRps: stats.peakRps,
    avgRps: stats.avgRps,
    peakToAvgRatio: stats.peakToAvgRatio,
    isSpiky: stats.isSpiky,
  };
}

/**
 * 5. Bonus: Month-by-month cumulative break-even over 60 months.
 * On-prem pays capexUpfront * servers at month 0, plus (upkeep * servers + storage + transfer) each month.
 * Compares against the cheapest cloud option (On-demand IaaS, Reserved IaaS, PaaS, or SaaS).
 */
export function calculateBreakEven(
  costOptions: readonly CostBreakdown[],
  onPremServers: number,
  storage: number,
  transfer: number,
): BreakEvenResult {
  const cloudOptions = costOptions.filter((o) => o.isCloud);
  const cheapestCloud = cloudOptions.reduce((best, curr) =>
    curr.total < best.total ? curr : best,
  );

  const onPremUpfront = roundMoney(onPremServers * RATE_CARD.onPremise.capexUpfront);
  const onPremMonthlyOngoing = roundMoney(
    onPremServers * RATE_CARD.onPremise.monthlyUpkeep + storage + transfer,
  );

  const points: BreakEvenPoint[] = [];
  let breakEvenMonth: number | null = null;

  for (let month = 0; month <= BREAK_EVEN_MONTHS; month++) {
    const onPremCumulative = roundMoney(onPremUpfront + month * onPremMonthlyOngoing);
    const cloudCumulative = roundMoney(month * cheapestCloud.total);

    points.push({ month, onPremCumulative, cloudCumulative });

    if (breakEvenMonth === null && month > 0 && onPremCumulative < cloudCumulative) {
      breakEvenMonth = month;
    }
  }

  return {
    cheapestCloudKey: cheapestCloud.key,
    cheapestCloudLabel: cheapestCloud.label,
    cheapestCloudMonthly: cheapestCloud.total,
    onPremServers,
    onPremUpfront,
    onPremMonthlyOngoing,
    breakEvenMonth,
    points,
  };
}

/**
 * 6. Bonus: Mixed plan — combine r Reserved instances (base load) + on-demand burst for peaks.
 * Tries every r from 0 to peak and returns the lowest total monthly cost.
 */
export function calculateMixedPlan(
  simulation: ElasticitySimulation,
  vmSpec: VmSizeSpec,
  storage: number,
  transfer: number,
): MixedPlanResult {
  const peakInstances = simulation.fixedInstances;
  const candidates: MixedPlanCandidate[] = [];

  for (let r = 0; r <= peakInstances; r++) {
    const reservedCompute = roundMoney(
      r * vmSpec.pricePerHour * RESERVED_PRICE_MULTIPLIER * HOURS_PER_MONTH,
    );
    const onDemandInstanceHours = simulation.active.reduce(
      (sum, activeCount) => sum + Math.max(0, activeCount - r),
      0,
    );
    const onDemandCompute = roundMoney(
      onDemandInstanceHours * vmSpec.pricePerHour * DAYS_PER_MONTH,
    );
    const total = roundMoney(reservedCompute + onDemandCompute + storage + transfer);

    candidates.push({
      reservedCount: r,
      reservedCompute,
      onDemandCompute,
      storage,
      transfer,
      total,
    });
  }

  const allOnDemandTotal = candidates[0].total;
  const allReservedTotal = candidates[candidates.length - 1].total;

  const best = candidates.reduce((lowest, curr) =>
    curr.total < lowest.total ? curr : lowest,
  );

  return {
    vmSize: vmSpec.id,
    vmLabel: vmSpec.label,
    peakInstances,
    bestReservedCount: best.reservedCount,
    bestTotal: best.total,
    bestReservedCompute: best.reservedCompute,
    bestOnDemandCompute: best.onDemandCompute,
    allOnDemandTotal,
    allReservedTotal,
    savingVsOnDemand: roundMoney(allOnDemandTotal - best.total),
    savingVsReserved: roundMoney(allReservedTotal - best.total),
    candidates,
  };
}

/**
 * Full end-to-end estimate used by POST /api/estimate and the client UI.
 */
export function runEstimate(input: WorkloadInput): EstimateResult {
  const trafficStats = calculateTrafficStats(input.rps);
  const recommendation = recommendArchitecture(input);
  const costData = calculateCosts(input);

  const chosenVmSpec =
    IAAS_VM_SIZES.find((s) => s.id === costData.chosenOnDemandVm) ?? IAAS_VM_SIZES[0];

  const breakEven = calculateBreakEven(
    costData.options,
    costData.onPremiseServers,
    costData.storage,
    costData.transfer,
  );

  const mixedPlan = calculateMixedPlan(
    costData.chosenOnDemandSimulation,
    chosenVmSpec,
    costData.storage,
    costData.transfer,
  );

  return {
    trafficStats,
    recommendation,
    costs: {
      options: costData.options,
      cheapestKey: costData.cheapestKey,
      onDemandIaasVariants: costData.onDemandIaasVariants.map(
        ({ simulation: _sim, ...rest }) => rest,
      ),
      chosenOnDemandVm: costData.chosenOnDemandVm,
      reservedIaasVariants: costData.reservedIaasVariants,
      chosenReservedVm: costData.chosenReservedVm,
      onPremiseServers: costData.onPremiseServers,
    },
    elasticity: costData.chosenOnDemandSimulation,
    paasElasticity: costData.paasSimulation,
    breakEven,
    mixedPlan,
  };
}
