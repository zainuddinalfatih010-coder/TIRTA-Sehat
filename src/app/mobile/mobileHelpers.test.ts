import { describe, expect, it } from "vitest";
import { blankSnapshot, evaluate, alternativeSearch, currentDemoProject } from "../shared/productionBridge";
import { addTreatment } from "../../domain/treatmentDesign";
import { savePlanningLimits } from "../../domain/planningWorkspace";
import {
  commitSelectedMobilePlan,
  createMobileRainScenario,
  deleteMobileZone,
  parcelAreaValue,
  parcelSvgGeometry,
  rainDepthMm,
  removeMobileRainScenario,
  saveMobileRainScenario,
  saveMobileTreatment,
  saveMobileZone,
  SURFACE_META,
  upsertMobileParcelArea,
} from "./mobileHelpers";

describe("mobileHelpers canonical domain workflows", () => {
  it("runs a full blank project lifecycle from parcel creation to Pareto plan commit", () => {
    const { project: blank, scenario } = blankSnapshot();

    // 1. Set parcel area (max 200 m2) and add roof + soil zones
    let p = upsertMobileParcelArea(blank, 120, "Ukur meteran pemilik", "USER_INPUT");
    expect(parcelAreaValue(p)).toBe(120);

    const roof = saveMobileZone(p, null, {
      name: "Atap Utama",
      surface: "roof",
      areaMode: "direct",
      areaText: "60",
      lengthText: "",
      widthText: "",
      parcelAreaText: "120",
      coeffMode: "guide",
      coeffText: String(SURFACE_META.roof.guideC),
      coeffSource: SURFACE_META.roof.guideSource,
    });
    p = roof.project;

    const soil = saveMobileZone(p, null, {
      name: "Taman Belakang",
      surface: "soil",
      areaMode: "rect",
      areaText: "",
      lengthText: "6",
      widthText: "5",
      parcelAreaText: "120",
      coeffMode: "guide",
      coeffText: String(SURFACE_META.soil.guideC),
      coeffSource: SURFACE_META.soil.guideSource,
    });
    p = soil.project;
    expect(p.zones).toHaveLength(2);
    expect(parcelSvgGeometry(p).zones).toHaveLength(2);

    // 2. Apply rainfall scenario — 90/120 m2 coverage honestly stays null until full parcel is covered
    p = saveMobileRainScenario(p, scenario, "Hujan 50 mm", "50", "assumption", "");
    expect(rainDepthMm(p, scenario)).toBe(50);
    expect(evaluate(p, scenario, [])).toBeNull();

    // Add remaining 30 m2 paved yard so total covers 120/120 m2
    const paved = saveMobileZone(p, null, {
      name: "Halaman Beton",
      surface: "paved",
      areaMode: "direct",
      areaText: "30",
      lengthText: "",
      widthText: "",
      parcelAreaText: "120",
      coeffMode: "guide",
      coeffText: String(SURFACE_META.paved.guideC),
      coeffSource: SURFACE_META.paved.guideSource,
    });
    p = paved.project;

    const base = evaluate(p, scenario, []);
    expect(base).not.toBeNull();
    // 60 * 0.85 * 0.05 + 30 * 0.2 * 0.05 + 30 * 0.9 * 0.05 = 2.55 + 0.30 + 1.35 = 4.20 m3
    expect(base!.baseline.runoffM3).toBeCloseTo(4.2, 3);

    // 3. Set limits and add tank + biopori
    p = savePlanningLimits(
      p,
      { text: "10000000", source: "Anggaran pemilik", evidence: "USER_INPUT" },
      { text: "15", source: "Lahan tersedia", evidence: "USER_INPUT" },
    );

    const tankAdd = addTreatment(p, "storage", scenario, roof.zoneId, false);
    p = saveMobileTreatment(tankAdd.project, tankAdd.id, scenario, {
      name: "Tangki 2m3",
      targets: [roof.zoneId],
      installationZoneId: soil.zoneId,
      capacityText: "2",
      costText: "3000000",
      areaText: "2",
      basisMode: "estimate",
      sourceText: "",
      applyAllScenarios: true,
      sharedSourceMode: "unresolved",
      allocationNote: "",
      via: "gutter-downpipe",
      overflow: `zone:${soil.zoneId}`,
      waterUse: "irrigation",
      maintenance: "Bersihkan talang tiap bulan",
    });

    const bioAdd = addTreatment(p, "infiltration", scenario, soil.zoneId, true);
    // Biopori on roof must be rejected cleanly
    expect(() =>
      saveMobileTreatment(bioAdd.project, bioAdd.id, scenario, {
        name: "Biopori",
        targets: [soil.zoneId],
        installationZoneId: roof.zoneId,
        capacityText: "0.5",
        costText: "1000000",
        areaText: "2",
        basisMode: "estimate",
        sourceText: "",
        applyAllScenarios: true,
        sharedSourceMode: "unresolved",
        allocationNote: "",
        via: "unknown",
        overflow: "unknown",
        waterUse: "unknown",
        maintenance: "",
      }),
    ).toThrow(/Atap/i);

    p = saveMobileTreatment(bioAdd.project, bioAdd.id, scenario, {
      name: "Biopori Taman",
      targets: [soil.zoneId],
      installationZoneId: soil.zoneId,
      capacityText: "0.3",
      costText: "800000",
      areaText: "1",
      basisMode: "estimate",
      sourceText: "",
      applyAllScenarios: true,
      sharedSourceMode: "unresolved",
      allocationNote: "",
      via: "edge",
      overflow: "outside",
      waterUse: "unknown",
      maintenance: "",
    });

    // 4. Pareto optimization returns non-empty candidate packages
    const search = alternativeSearch(p, scenario);
    const activeRows = search.rows.filter((r) => r.plan.components.some((c) => c.enabled));
    expect(activeRows.length).toBeGreaterThan(0);

    // 5. Commit selected plan
    const committed = commitSelectedMobilePlan(p, activeRows[0]!.plan, "Pilihan uji");
    expect(committed.selectedPlan?.decisionNote).toBe("Pilihan uji");
    expect(committed.selectedPlan?.reviewedInputFingerprint).toBeTruthy();
  });

  it("preserves UNKNOWN honesty when coefficient or rain is cleared and manages rain scenarios", () => {
    const demo = currentDemoProject(true, false);
    const edited = saveMobileZone(demo, "z0", {
      name: "Atap Uji",
      surface: "roof",
      areaMode: "direct",
      areaText: "52",
      lengthText: "",
      widthText: "",
      parcelAreaText: "200",
      coeffMode: "unknown",
      coeffText: "",
      coeffSource: "",
    });
    const z0 = edited.project.zones.find((z) => z.id === "z0")!;
    const coeff = edited.project.parameters.find((param) => param.id === z0.coefficient.id)!;
    expect(coeff.value).toBeNull();
    expect(coeff.evidence).toBe("UNKNOWN");
    expect(evaluate(edited.project, "r50", [])).toBeNull();

    // Add and remove rain scenario cleanly
    const created = createMobileRainScenario(demo, "Hujan 150 mm", "150", "assumption", "");
    expect(created.project.scenarios).toHaveLength(3);
    const removed = removeMobileRainScenario(created.project, created.scenarioId);
    expect(removed.project.scenarios).toHaveLength(2);

    // Deleting a zone works cleanly
    const afterDelete = deleteMobileZone(demo, "z4");
    expect(afterDelete.zones.some((z) => z.id === "z4")).toBe(false);
  });

  it("enforces user-declared parcel area without silent overwrite, rescales slots on resize, and conserves hydrology math", () => {
    const { project: blank, scenario } = blankSnapshot();

    // 1. User declares 100 m2 parcel and fills 60 m2 roof + 40 m2 soil
    let p = upsertMobileParcelArea(blank, 100, "Pengukuran pemilik", "USER_INPUT");
    const roof = saveMobileZone(p, null, {
      name: "Atap",
      surface: "roof",
      areaMode: "direct",
      areaText: "60",
      lengthText: "",
      widthText: "",
      parcelAreaText: "100",
      coeffMode: "guide",
      coeffText: String(SURFACE_META.roof.guideC),
      coeffSource: SURFACE_META.roof.guideSource,
    });
    p = roof.project;

    const soil = saveMobileZone(p, null, {
      name: "Tanah",
      surface: "soil",
      areaMode: "direct",
      areaText: "40",
      lengthText: "",
      widthText: "",
      parcelAreaText: "100",
      coeffMode: "guide",
      coeffText: String(SURFACE_META.soil.guideC),
      coeffSource: SURFACE_META.soil.guideSource,
    });
    p = soil.project;

    // 2. Trying to exceed declared 100 m2 must throw and NEVER silently overwrite parcel area
    expect(() =>
      saveMobileZone(p, null, {
        name: "Beton Berlebih",
        surface: "paved",
        areaMode: "direct",
        areaText: "10",
        lengthText: "",
        widthText: "",
        parcelAreaText: "100",
        coeffMode: "guide",
        coeffText: String(SURFACE_META.paved.guideC),
        coeffSource: SURFACE_META.paved.guideSource,
      }),
    ).toThrow(/melebihi sisa lahan/i);
    expect(parcelAreaValue(p)).toBe(100);

    // 3. User explicitly resizes parcel to 120 m2 -> adding 3rd zone (20 m2 paved) succeeds without "ruang sketsa kosong"
    p = upsertMobileParcelArea(p, 120, "Pembaruan luas pemilik", "USER_INPUT");
    const paved = saveMobileZone(p, null, {
      name: "Beton",
      surface: "paved",
      areaMode: "direct",
      areaText: "20",
      lengthText: "",
      widthText: "",
      parcelAreaText: "120",
      coeffMode: "guide",
      coeffText: String(SURFACE_META.paved.guideC),
      coeffSource: SURFACE_META.paved.guideSource,
    });
    p = paved.project;
    expect(p.zones).toHaveLength(3);

    // 4. Exact Rational Method check at 50 mm:
    //    60*0.85*0.05 (2.55) + 40*0.20*0.05 (0.40) + 20*0.90*0.05 (0.90) = 3.85 m3
    p = saveMobileRainScenario(p, scenario, "Hujan 50 mm", "50", "assumption", "");
    const base = evaluate(p, scenario, []);
    expect(base).not.toBeNull();
    expect(base!.baseline.runoffM3).toBeCloseTo(3.85, 6);

    // 5. Add Tank (2 m3, Rp2 jt, 2 m2) + Biopori (0.3 m3, Rp400k, 1 m2) + Limits (Rp5 jt, 10 m2)
    p = savePlanningLimits(
      p,
      { text: "5000000", source: "Anggaran pemilik", evidence: "USER_INPUT" },
      { text: "10", source: "Lahan solusi pemilik", evidence: "USER_INPUT" },
    );
    const tank = addTreatment(p, "storage", scenario, roof.zoneId, false);
    p = saveMobileTreatment(tank.project, tank.id, scenario, {
      name: "Tangki",
      targets: [roof.zoneId],
      installationZoneId: roof.zoneId,
      capacityText: "2",
      costText: "2000000",
      areaText: "2",
      basisMode: "estimate",
      sourceText: "Perkiraan awal",
      applyAllScenarios: true,
      sharedSourceMode: "unresolved",
      allocationNote: "",
      via: "gutter-downpipe",
      overflow: "outside",
      waterUse: "irrigation",
      maintenance: "",
    });
    const bio = addTreatment(p, "infiltration", scenario, soil.zoneId, true);
    p = saveMobileTreatment(bio.project, bio.id, scenario, {
      name: "Biopori",
      targets: [soil.zoneId],
      installationZoneId: soil.zoneId,
      capacityText: "0.3",
      costText: "400000",
      areaText: "1",
      basisMode: "estimate",
      sourceText: "Perkiraan awal",
      applyAllScenarios: true,
      sharedSourceMode: "unresolved",
      allocationNote: "",
      via: "edge",
      overflow: "outside",
      waterUse: "unknown",
      maintenance: "",
    });

    // 6. Verify exact water conservation: stored=2.0, infiltrated=0.3, residual=1.55, sum=3.85 m3
    const combined = evaluate(p, scenario, [tank.id, bio.id]);
    expect(combined).not.toBeNull();
    expect(combined!.retained).toBeCloseTo(2.0, 6);
    expect(combined!.infiltrated).toBeCloseTo(0.3, 6);
    expect(combined!.residual).toBeCloseTo(1.55, 6);
    expect(combined!.retained + combined!.infiltrated + combined!.residual).toBeCloseTo(3.85, 6);
    expect(combined!.cost).toBe(2400000);
    expect(combined!.area).toBe(3);

    const search = alternativeSearch(p, scenario);
    const activeRows = search.rows.filter((r) => r.plan.components.some((c) => c.enabled));
    expect(activeRows.length).toBeGreaterThan(0);
  });
});
