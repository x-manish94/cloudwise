import { describe, expect, it } from "vitest";
import { getTemplateById } from "@/config/templates";
import {
  calculateBreakEven,
  calculateCosts,
  calculateMixedPlan,
  calculateTrafficStats,
  instancesNeeded,
  recommendArchitecture,
  runEstimate,
  simulateElasticity,
} from "@/lib/engine";
import { parseRpsText, validateWorkloadInput, type WorkloadInput } from "@/lib/validation";

const collegeErpInput: WorkloadInput = {
  users: 100,
  rps: [...getTemplateById("college-erp").rps],
  storageGb: 100,
  dataOutGb: 200,
  needsOsControl: false,
  dataMustStayOnCampus: false,
  sharedWithColleges: false,
  readyMadeSoftwareEnough: false,
};

describe("instancesNeeded", () => {
  it("applies ceiling formula with 70% target utilisation", () => {
    // VM Small: capacity 100, effective 70 req/s
    expect(instancesNeeded(70, 100)).toBe(1);
    expect(instancesNeeded(71, 100)).toBe(2);
    expect(instancesNeeded(140, 100)).toBe(2);
    expect(instancesNeeded(141, 100)).toBe(3);

    // VM Large: capacity 400, effective 280 req/s
    expect(instancesNeeded(280, 400)).toBe(1);
    expect(instancesNeeded(320, 400)).toBe(2);
  });

  it("enforces minimum of 1 instance even at 0 req/s", () => {
    expect(instancesNeeded(0, 100)).toBe(1);
    expect(instancesNeeded(0, 400)).toBe(1);
    expect(instancesNeeded(1, 100)).toBe(1);
  });
});

describe("simulateElasticity", () => {
  it("starts warm at hour 0 and flags scale-up delay breach hours", () => {
    // Jump at hour 1 (70 -> 210 needs 1 -> 3) and hour 3 (70 -> 141 needs 1 -> 3)
    const curve = Array.from({ length: 24 }, () => 70);
    curve[1] = 210;
    curve[2] = 210;
    curve[3] = 70;
    curve[4] = 141;

    const sim = simulateElasticity(curve, 100, 4);

    // Hour 0 starts warm
    expect(sim.active[0]).toBe(1);
    expect(sim.needed[0]).toBe(1);

    // Hour 1: needed jumps 1 -> 3, active lags at 1 => breach
    expect(sim.needed[1]).toBe(3);
    expect(sim.active[1]).toBe(1);

    // Hour 2: active catches up to 3 => no breach
    expect(sim.active[2]).toBe(3);

    // Hour 4: needed jumps 1 -> 3, active lags at 1 => breach
    expect(sim.needed[4]).toBe(3);
    expect(sim.active[4]).toBe(1);

    expect(sim.breachHours.map((b) => b.hour)).toEqual([1, 4]);
    expect(sim.breachHours[0].deficit).toBe(2);
    expect(sim.breachHours[0].reason).toContain("Scale-up delay");
  });

  it("calculates exact waste % and monthly money saved on College ERP (VM Small)", () => {
    const sim = simulateElasticity(collegeErpInput.rps, 100, 4);

    expect(sim.fixedInstances).toBe(5);
    expect(sim.fixedInstanceHours).toBe(120);
    expect(sim.neededInstanceHours).toBe(44);
    expect(sim.activeInstanceHours).toBe(44);

    // (120 - 44) / 120 * 100 = 63.333... => 63.33
    expect(sim.wastePercent).toBe(63.33);

    // Fixed: 120 * 4 * 30 = 14400; Elastic: 44 * 4 * 30 = 5280; Saved = 9120
    expect(sim.fixedMonthlyCompute).toBe(14400);
    expect(sim.elasticMonthlyCompute).toBe(5280);
    expect(sim.moneySavedMonthly).toBe(9120);

    // Breach hours: h8 (1<2), h9 (2<4), h10 (4<5), h14 (2<4)
    expect(sim.breachHours.map((b) => b.hour)).toEqual([8, 9, 10, 14]);
  });

  it("reports 0% waste and 0 breaches for a flat traffic curve", () => {
    const flat = [...getTemplateById("flat").rps];
    const sim = simulateElasticity(flat, 100, 4);

    expect(sim.wastePercent).toBe(0);
    expect(sim.moneySavedMonthly).toBe(0);
    expect(sim.breachHours).toHaveLength(0);
  });
});

describe("calculateCosts — College ERP worked example", () => {
  it("matches hand-calculated costs for every option including reserved 720-hr rule", () => {
    const costData = calculateCosts(collegeErpInput);
    const byKey = Object.fromEntries(costData.options.map((o) => [o.key, o]));

    // On-demand IaaS picks cheapest among Small (5280), Medium (7200), Large (12000)
    expect(costData.chosenOnDemandVm).toBe("small");
    expect(byKey.onDemandIaas.compute).toBe(5280);
    expect(byKey.onDemandIaas.storage).toBe(200);
    expect(byKey.onDemandIaas.transfer).toBe(1000);
    expect(byKey.onDemandIaas.total).toBe(6480);

    // Verify all 3 VM sizes are returned
    expect(costData.onDemandIaasVariants.map((v) => v.compute)).toEqual([5280, 7200, 12000]);

    // Reserved IaaS 720-hour rule with 40% discount:
    // Small: 5 * 4 * 0.6 * 720 = 8640
    // Medium: 3 * 8 * 0.6 * 720 = 10368
    // Large: 2 * 16 * 0.6 * 720 = 13824
    expect(costData.chosenReservedVm).toBe("small");
    expect(costData.reservedIaasVariants.map((v) => v.compute)).toEqual([8640, 10368, 13824]);
    expect(byKey.reservedIaas.compute).toBe(8640);
    expect(byKey.reservedIaas.total).toBe(9840);

    // PaaS: 38 instance-hours * 6 * 30 = 6840
    expect(byKey.paas.compute).toBe(6840);
    expect(byKey.paas.total).toBe(8040);

    // SaaS: 100 users * 150 = 15000, storage & transfer bundled (0)
    expect(byKey.saas.compute).toBe(15000);
    expect(byKey.saas.storage).toBe(0);
    expect(byKey.saas.transfer).toBe(0);
    expect(byKey.saas.total).toBe(15000);

    // On-premise: ceil(320 / (400 * 0.7)) = 2 servers
    // 2 * (240000 / 36 + 3000) = 19333.33
    expect(costData.onPremiseServers).toBe(2);
    expect(byKey.onPremise.compute).toBe(19333.33);
    expect(byKey.onPremise.total).toBe(20533.33);

    // Cheapest overall is On-demand IaaS
    expect(costData.cheapestKey).toBe("onDemandIaas");
    expect(byKey.onDemandIaas.isCheapest).toBe(true);
    expect(byKey.paas.isCheapest).toBe(false);
  });

  it("picks Reserved IaaS when traffic is flat (720-hour 40% discount beats on-demand)", () => {
    const flatInput: WorkloadInput = {
      ...collegeErpInput,
      rps: [...getTemplateById("flat").rps], // 120 req/s all day => 2 VM Small
    };
    const costData = calculateCosts(flatInput);
    const byKey = Object.fromEntries(costData.options.map((o) => [o.key, o]));

    // On-demand: 2 * 24 * 4 * 30 = 5760
    // Reserved: 2 * 4 * 0.6 * 720 = 3456
    expect(byKey.onDemandIaas.compute).toBe(5760);
    expect(byKey.reservedIaas.compute).toBe(3456);
    expect(costData.cheapestKey).toBe("reservedIaas");
  });
});

describe("recommendArchitecture", () => {
  it("detects College ERP as spiky (peak/avg > 3)", () => {
    const stats = calculateTrafficStats(collegeErpInput.rps);
    expect(stats.peakRps).toBe(320);
    expect(stats.avgRps).toBe(92.13);
    expect(stats.peakToAvgRatio).toBe(3.47);
    expect(stats.isSpiky).toBe(true);
  });

  it("recommends Hybrid + IaaS when campus data is required on spiky traffic with OS control", () => {
    const rec = recommendArchitecture({
      ...collegeErpInput,
      dataMustStayOnCampus: true,
      needsOsControl: true,
    });
    expect(rec.deploymentModel).toBe("Hybrid");
    expect(rec.serviceModel).toBe("IaaS");
    expect(rec.reasons.some((r) => r.toLowerCase().includes("campus"))).toBe(true);
    expect(rec.reasons.some((r) => r.includes("320"))).toBe(true);
  });

  it("recommends Private + SaaS when campus data is required on flat traffic with ready-made software", () => {
    const rec = recommendArchitecture({
      ...collegeErpInput,
      rps: [...getTemplateById("flat").rps],
      dataMustStayOnCampus: true,
      needsOsControl: false,
      readyMadeSoftwareEnough: true,
    });
    expect(rec.deploymentModel).toBe("Private");
    expect(rec.serviceModel).toBe("SaaS");
  });

  it("recommends Public + PaaS for default College ERP workload", () => {
    const rec = recommendArchitecture(collegeErpInput);
    expect(rec.deploymentModel).toBe("Public");
    expect(rec.serviceModel).toBe("PaaS");
  });

  it("recommends Community cloud when shared with other colleges/clubs", () => {
    const rec = recommendArchitecture({
      ...collegeErpInput,
      sharedWithColleges: true,
    });
    expect(rec.deploymentModel).toBe("Community");
    expect(rec.reasons.some((r) => r.toLowerCase().includes("college"))).toBe(true);
  });
});

describe("bonus calculations (break-even and mixed plan)", () => {
  it("returns null break-even when cloud monthly cost is below on-prem upkeep", () => {
    const costData = calculateCosts(collegeErpInput);
    // On-prem upkeep = 2 * 3000 + 1200 = 7200/mo > cheapest cloud (6480/mo)
    const be = calculateBreakEven(
      costData.options,
      costData.onPremiseServers,
      costData.storage,
      costData.transfer,
    );
    expect(be.points).toHaveLength(61); // month 0..60
    expect(be.points[0].onPremCumulative).toBe(480000);
    expect(be.points[0].cloudCumulative).toBe(0);
    expect(be.breakEvenMonth).toBeNull();
  });

  it("finds the exact break-even month when high user count makes cloud costlier than upkeep", () => {
    const heavyInput: WorkloadInput = {
      ...collegeErpInput,
      rps: Array.from({ length: 24 }, () => 250), // 1 on-prem server (240k + 3k/mo)
      storageGb: 0,
      dataOutGb: 0,
    };
    const est = runEstimate(heavyInput);
    // Cheapest cloud is Reserved Small: 4 * 4 * 0.6 * 720 = 6912/mo
    // On-prem: 240000 + 3000 * m < 6912 * m  =>  240000 < 3912 * m  => m >= 62 => null in 60 mo
    expect(est.breakEven.breakEvenMonth).toBeNull();

    // With 1000 req/s (4 on-prem servers vs 15 VM Small? Let's use VM Large-heavy: 280 req/s)
    const manualOptions = [
      {
        key: "onDemandIaas" as const,
        label: "On-demand IaaS",
        compute: 20000,
        storage: 0,
        transfer: 0,
        total: 20000,
        details: "",
        isCheapest: true,
        isCloud: true,
      },
    ];
    // 240000 + 3000m < 20000m => 17000m > 240000 => m >= 15 (at m=15: 285000 < 300000)
    const be = calculateBreakEven(manualOptions, 1, 0, 0);
    expect(be.breakEvenMonth).toBe(15);
  });

  it("optimises reserved base load + on-demand burst and matches endpoints r=0 and r=peak", () => {
    const est = runEstimate(collegeErpInput);
    const mp = est.mixedPlan;

    // r=0 matches all on-demand, r=peak matches all reserved
    expect(mp.candidates[0].total).toBe(mp.allOnDemandTotal);
    expect(mp.candidates[mp.peakInstances].total).toBe(mp.allReservedTotal);

    // Best total is never worse than either pure option
    expect(mp.bestTotal).toBeLessThanOrEqual(mp.allOnDemandTotal);
    expect(mp.bestTotal).toBeLessThanOrEqual(mp.allReservedTotal);
    expect(mp.savingVsOnDemand).toBeGreaterThanOrEqual(0);
    expect(mp.savingVsReserved).toBeGreaterThanOrEqual(0);

    // On College ERP Small (r=1 gives 1*4*0.6*720=1728 reserved + (44-24)*4*30=2400 burst = 4128 compute!)
    expect(mp.bestReservedCount).toBe(1);
    expect(mp.bestReservedCompute).toBe(1728);
    expect(mp.bestOnDemandCompute).toBe(2400);
    expect(mp.bestTotal).toBe(5328); // 4128 + 200 + 1000
    expect(mp.savingVsOnDemand).toBe(1152); // 6480 - 5328
  });

  it("also exports calculateMixedPlan directly", () => {
    const sim = simulateElasticity(collegeErpInput.rps, 100, 4);
    const mp = calculateMixedPlan(
      sim,
      { id: "small", label: "VM Small", pricePerHour: 4, capacityRps: 100 },
      200,
      1000,
    );
    expect(mp.bestReservedCount).toBe(1);
  });
});

describe("validation helpers", () => {
  it("parses valid 24-value text and rejects wrong length or negatives", () => {
    const ok = parseRpsText(collegeErpInput.rps.join(", "));
    expect(ok.error).toBeUndefined();
    expect(ok.values).toHaveLength(24);

    const short = parseRpsText("10, 20, 30");
    expect(short.error).toContain("24");

    const neg = parseRpsText([...collegeErpInput.rps.slice(0, 23), -5].join(" "));
    expect(neg.error).toContain("non-negative");
  });

  it("validates API workload payloads strictly", () => {
    const valid = validateWorkloadInput(collegeErpInput);
    expect(valid.ok).toBe(true);

    const invalid = validateWorkloadInput({ ...collegeErpInput, users: 0 });
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.fieldErrors.users).toBeDefined();
    }
  });
});
