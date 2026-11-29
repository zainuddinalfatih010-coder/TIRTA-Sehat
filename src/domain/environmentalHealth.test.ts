import { describe, expect, it } from "vitest";
import { blankSnapshot, demoProject } from "../app/shared/productionBridge";
import { snapshotPlan } from "./planningEngine";
import { projectV2Schema } from "./projectV2";
import {
  assessEnvironmentalHealth,
  buildMonitoringIcs,
  buildWhatsAppSummary,
  getComponentHealth,
  getZoneHealth,
  recordMonitoringCheck,
  setComponentHealth,
  setZoneHealth,
} from "./environmentalHealth";

describe("environmentalHealth domain module", () => {
  it("validates backward-compatible projects without health and rejects invalid enums", () => {
    const p = demoProject();
    expect(p.health).toBeUndefined();
    expect(() => projectV2Schema.parse(p)).not.toThrow();

    const updated = setZoneHealth(p, "z2", {
      activityArea: "yes",
      puddleDepth: "ankle",
      puddleDuration: "over_24h",
    });
    expect(() => projectV2Schema.parse(updated)).not.toThrow();
    expect(getZoneHealth(updated, "z2")).toEqual({
      activityArea: "yes",
      puddleDepth: "ankle",
      puddleDuration: "over_24h",
    });

    const invalid = structuredClone(updated) as unknown as {
      health: { zoneObservations: Record<string, unknown> };
    };
    invalid.health.zoneObservations.z2 = {
      activityArea: "maybe",
      puddleDepth: "ankle",
      puddleDuration: "over_24h",
    };
    expect(projectV2Schema.safeParse(invalid).success).toBe(false);
  });

  it("returns perlu_cek honestly on a blank/unknown project without fabricating certainty", () => {
    const { project } = blankSnapshot();
    const res = assessEnvironmentalHealth(project, null, "r50", {
      baselineM3: null,
      residualM3: null,
    });
    expect(res.status).toBe("perlu_cek");
    expect(res.contactRisk).toBe("perlu_cek");
    expect(res.disclaimer).toContain("bukan diagnosis medis");
  });

  it("flags rawan without mitigation and improves to membaik/waspada with strong mitigation", () => {
    const p = demoProject();
    const withObs = setZoneHealth(p, "z2", {
      activityArea: "yes",
      puddleDepth: "ankle",
      puddleDuration: "over_24h",
    });
    const noMitigationPlan = snapshotPlan(withObs, [], "p-none", "Tanpa solusi");
    const res = assessEnvironmentalHealth(withObs, noMitigationPlan, "r50", {
      baselineM3: 6.27,
      residualM3: 6.27,
    });
    expect(res.status).toBe("rawan");
    expect(res.tone).toBe("danger");
    expect(res.contactRisk).toBe("rawan");
    expect(res.mosquitoRisk).toBe("rawan");
    expect(res.reasons.some((r) => r.includes("setinggi mata kaki"))).toBe(true);
    expect(res.checklistItems.some((c) => c.targetTab === "site" && c.targetId === "z2")).toBe(true);

    // With strong mitigation (>90% handled) and safe tank, status improves from Awal: Rawan -> waspada
    const mitigatedPlan = snapshotPlan(withObs, ["tank", "soak", "garden"], "p-mit", "Paket");
    const mitigatedRes = assessEnvironmentalHealth(withObs, mitigatedPlan, "r50", {
      baselineM3: 6.27,
      residualM3: 0.42,
    });
    expect(mitigatedRes.beforeLabel).toBe("Awal: Rawan");
    expect(mitigatedRes.status).toBe("waspada");
    expect(mitigatedRes.statusLabel).toContain("Membaik");
  });

  it("distinguishes unsafe tank vs verified tank and produces tailored monitoring prompts", () => {
    const p = demoProject();
    const plan = snapshotPlan(p, ["tank"], "p-tank", "Tangki");
    const tankComp = plan.components.find((c) => c.enabled && c.family === "storage")!;
    expect(tankComp).toBeDefined();

    // Unchecked tank -> perlu_cek
    const uncheckedRes = assessEnvironmentalHealth(p, plan, "r50", {
      baselineM3: 6.27,
      residualM3: 0.2,
    });
    expect(uncheckedRes.status).toBe("perlu_cek");
    expect(getComponentHealth(p, tankComp.id).sealedLid).toBe("unknown");

    // Tank missing lid/mesh -> rawan
    const unsafe = setComponentHealth(p, tankComp.id, {
      sealedLid: "no",
      mosquitoMesh: "no",
      firstFlush: "no",
      weeklyCheck: "yes",
    });
    const unsafeRes = assessEnvironmentalHealth(unsafe, plan, "r50", {
      baselineM3: 6.27,
      residualM3: 0.2,
    });
    expect(unsafeRes.status).toBe("rawan");
    expect(unsafeRes.mosquitoRisk).toBe("rawan");

    // Fully verified tank -> aman & tailored prompt
    const safe = setComponentHealth(p, tankComp.id, {
      sealedLid: "yes",
      mosquitoMesh: "yes",
      firstFlush: "yes",
      weeklyCheck: "yes",
    });
    const safeRes = assessEnvironmentalHealth(safe, plan, "r50", {
      baselineM3: 6.27,
      residualM3: 0.2,
    });
    expect(safeRes.status).toBe("aman");
    expect(safeRes.tone).toBe("teal");
    expect(safeRes.monitoringPrompts[0]).toContain(tankComp.name);
  });

  it("records monitoring logs immutably and generates a weekly .ics calendar reminder", () => {
    const p = demoProject();
    const logged = recordMonitoringCheck(p, "safe", "Tutup toren rapat", true, new Date("2026-11-24T10:00:00Z"));
    expect(p.health).toBeUndefined();
    expect(logged.health?.monitoring?.enabled).toBe(true);
    expect(logged.health?.monitoring?.intervalDays).toBe(7);
    expect(logged.health?.monitoring?.logs).toHaveLength(1);
    expect(logged.health?.monitoring?.logs[0]?.status).toBe("safe");
    expect(logged.health?.monitoring?.logs[0]?.simulated).toBe(true);

    const ics = buildMonitoringIcs(
      "Sekolah Sehat",
      ["Cek Tangki atap: tutup rapat & kasa tidak sobek."],
      new Date("2026-11-24T10:00:00Z"),
    );
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("RRULE:FREQ=WEEKLY;INTERVAL=1");
    expect(ics).toContain("Cek 7 Hari Bebas Jentik");
    expect(ics).toContain("Tangki atap");
    expect(ics).toContain("END:VCALENDAR");

    const wa = buildWhatsAppSummary({
      projectName: "Sekolah Sehat",
      planTitle: "Tangki Atap + Biopori",
      handledPct: 93.3,
      residualM3: 0.42,
      costText: "Rp8,5 jt",
      health: assessEnvironmentalHealth(p, snapshotPlan(p, ["tank"], "p-wa", "Tangki"), "r50", {
        baselineM3: 6.27,
        residualM3: 0.42,
      }),
    });
    expect(wa).toContain("Sekolah Sehat");
    expect(wa).toContain("93% luapan tertangani");
    expect(wa).toContain("PSN 3M Plus");
    expect(wa).toContain("bukan diagnosis medis");
  });
});
