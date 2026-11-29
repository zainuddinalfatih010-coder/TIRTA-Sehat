import type { Point, Surface } from "../../domain/model";
import { projectV2Schema, type ProjectV2 } from "../../domain/projectV2";
import type { ComponentVariant } from "../../domain/intervention-contract";
import { addShape, deleteZone, updateShapeData } from "../../domain/authoring";
import { addSimpleArea, editSimpleArea } from "../../domain/simpleAreas";
import { MAX_PARCEL_AREA_M2 } from "../../domain/parcelPolicy";
import { deleteRainScenario, readInput, saveComponent, saveRain, type SourcedInput } from "../../domain/planningAuthoring";
import { planningSpaceId, sharedPlanningSpace } from "../../domain/planningWorkspace";
import { planningFingerprint } from "../../domain/planningEngine";
import { scientificScenarioContext, updateScience } from "../../domain/scientificAuthoring";
import { bioporiInstallationAllowed, sharedSources } from "../../domain/treatmentDesign";
import { setActiveComponents } from "../shared/productionBridge";
import { destinationSchema, emptyInterventionEvidence, type Connection } from "../../domain/scientificContract";
import { visualLabelAnchor, visualLabelWidth } from "../2-studio/labelLayout";

export type SurfaceMeta = {
  label: string;
  short: string;
  laymanHint: string;
  materialExample: string;
  color: string;
  fill: string;
  soft: string;
  guideC: number;
  range: string;
  guideSource: string;
};

export const SURFACE_META: Record<Surface, SurfaceMeta> = {
  roof: {
    label: "Atap Bangunan",
    short: "Atap",
    laymanHint: "Air mengalir",
    materialExample: "Genteng, seng, atau dak",
    color: "#2563EB",
    fill: "#DBEAFE",
    soft: "#EFF6FF",
    guideC: 0.85,
    range: "0,75–0,95",
    guideSource: "Patokan awal atap kedap (SNI 03-2415 / literatur drainase); belum diukur di lokasi.",
  },
  paved: {
    label: "Beton / Aspal",
    short: "Beton",
    laymanHint: "Kedap air",
    materialExample: "Cor beton, aspal, keramik",
    color: "#475569",
    fill: "#E2E8F0",
    soft: "#F1F5F9",
    guideC: 0.9,
    range: "0,70–0,95",
    guideSource: "Patokan awal perkerasan kedap (SNI / literatur); belum diukur di lokasi.",
  },
  porous: {
    label: "Paving Berpori",
    short: "Berpori",
    laymanHint: "Ada celah",
    materialExample: "Paving berongga / sela rumput",
    color: "#0891B2",
    fill: "#CFFAFE",
    soft: "#ECFEFF",
    guideC: 0.3,
    range: "0,15–0,45",
    guideSource: "Patokan awal perkerasan berpori (literatur); perlu verifikasi lapisan bawah.",
  },
  soil: {
    label: "Tanah Terbuka",
    short: "Tanah",
    laymanHint: "Meresap",
    materialExample: "Tanah halaman tanpa cor",
    color: "#B45309",
    fill: "#FEF3C7",
    soft: "#FFFBEB",
    guideC: 0.2,
    range: "0,10–0,35",
    guideSource: "Patokan awal tanah terbuka (literatur); belum uji resapan lapangan.",
  },
  vegetation: {
    label: "Taman / Rumput",
    short: "Taman",
    laymanHint: "Serap tinggi",
    materialExample: "Taman, rumput, kebun",
    color: "#059669",
    fill: "#D1FAE5",
    soft: "#ECFDF5",
    guideC: 0.15,
    range: "0,05–0,25",
    guideSource: "Patokan awal area bervegetasi (literatur); belum uji lapangan.",
  },
};

export const SURFACES_ORDER: Surface[] = ["roof", "paved", "porous", "soil", "vegetation"];

export const SOLUTION_TYPES: Array<{
  family: ComponentVariant["family"];
  biopori: boolean;
  label: string;
  short: string;
  hint: string;
  roleLabel: string;
  defaultSource: string;
}> = [
  {
    family: "storage",
    biopori: false,
    label: "Tangki Air Hujan",
    short: "Tangki Air",
    hint: "Tampung air dari atap",
    roleLabel: "Ditampung",
    defaultSource: "Perkiraan awal kapasitas tangki pra-perencanaan; cek dimensi & ruang kosong tangki.",
  },
  {
    family: "infiltration",
    biopori: false,
    label: "Sumur / Area Resapan",
    short: "Sumur Resapan",
    hint: "Serapkan air ke tanah",
    roleLabel: "Diresapkan",
    defaultSource: "Perkiraan awal daya serap pra-perencanaan; wajib uji tanah sebelum konstruksi.",
  },
  {
    family: "rain-garden",
    biopori: false,
    label: "Rain Garden",
    short: "Rain Garden",
    hint: "Taman cekung penahan air",
    roleLabel: "Diresapkan",
    defaultSource: "Perkiraan awal kapasitas taman hujan pra-perencanaan; perlu rincian media tanam.",
  },
  {
    family: "infiltration",
    biopori: true,
    label: "Lubang Biopori",
    short: "Biopori",
    hint: "Lubang resapan non-atap",
    roleLabel: "Diresapkan",
    defaultSource: "Perkiraan awal kapasitas biopori pra-perencanaan; perlu konfirmasi jumlah & tanah.",
  },
];

export const RAIN_PRESETS = [
  { mm: 20, label: "20 mm", tag: "Sedang" },
  { mm: 50, label: "50 mm", tag: "Lebat (Uji)" },
  { mm: 100, label: "100 mm", tag: "Sangat Lebat" },
  { mm: 150, label: "150 mm", tag: "Ekstrem" },
] as const;

export function rainBmkgClass(mm: number): string {
  if (mm < 20) return "Hujan ringan (< 20 mm)";
  if (mm < 50) return "Hujan sedang (20–50 mm)";
  if (mm < 100) return "Hujan lebat (50–100 mm)";
  if (mm < 150) return "Sangat lebat (100–150 mm)";
  return "Hujan ekstrem (> 150 mm)";
}

export function parameterValue(project: ProjectV2, refId: string | undefined): number | null {
  if (!refId) return null;
  return project.parameters.find((p) => p.id === refId)?.value ?? null;
}

export function parcelAreaValue(project: ProjectV2): number | null {
  if (!project.parcel) return null;
  return parameterValue(project, project.parcel.area.id);
}

export function totalZoneAreaValue(project: ProjectV2): number {
  return project.zones.reduce((sum, z) => sum + (parameterValue(project, z.area.id) ?? 0), 0);
}

export function rainDepthMm(project: ProjectV2, scenarioId: string): number | null {
  const scenario = project.scenarios.find((s) => s.id === scenarioId);
  if (!scenario) return null;
  const parsed = readInput(project, scenario.rainfall, scenarioId).text;
  if (!parsed.trim()) return null;
  const num = Number(parsed);
  return Number.isFinite(num) ? num : null;
}

export function solutionKindLabel(c: ComponentVariant): string {
  if (c.family === "storage") return "Tangki Air";
  if (c.family === "rain-garden") return "Rain Garden";
  if (c.family === "permeable") return "Paving Berpori";
  return c.infiltrationType === "biopori" ? "Biopori" : "Sumur Resapan";
}

export function isBiopori(c: ComponentVariant): boolean {
  return c.family === "infiltration" && c.infiltrationType === "biopori";
}

export function upsertMobileParcelArea(
  project: ProjectV2,
  areaM2: number,
  sourceText: string,
  evidence: "USER_INPUT" | "ASSUMPTION",
): ProjectV2 {
  if (!Number.isFinite(areaM2) || areaM2 <= 0 || areaM2 > MAX_PARCEL_AREA_M2) {
    throw new Error(`Luas lahan persil harus 1–${MAX_PARCEL_AREA_M2} m².`);
  }
  const existingSum = totalZoneAreaValue(project);
  if (areaM2 + 1e-9 < existingSum) {
    throw new Error(`Luas persil (${areaM2} m²) lebih kecil dari total zona (${existingSum} m²).`);
  }
  const source = sourceText.trim() || "Luas lahan dinyatakan pengguna pada aplikasi mobile.";
  let next = structuredClone(project);
  if (!next.parcel) {
    next = addShape(
      next,
      "parcel",
      [
        { x: 0, y: 0 },
        { x: 20, y: 0 },
        { x: 20, y: 10 },
        { x: 0, y: 10 },
      ],
      true,
    );
  } else if (next.drawingScale) {
    // Switching from drawing-scaled parcel footprint to user-declared mobile area preserves each zone's area.
    next.drawingScale = undefined;
    next.parcel.geometryContext = "schematic";
    next.zones = next.zones.map((z) => ({ ...z, geometryContext: "schematic-area" as const }));
  }
  next = updateShapeData(
    next,
    next.parcel!.id,
    {
      name: "Persil",
      surface: null,
      area: { value: areaM2, evidence, source, note: "" },
      coefficient: { value: null, evidence: "UNKNOWN", source: "", note: "" },
      method: "direct",
      length: { value: null, evidence: "UNKNOWN", source: "", note: "" },
      width: { value: null, evidence: "UNKNOWN", source: "", note: "" },
    },
    () => crypto.randomUUID(),
  );
  // Keep schematic-area diagram rectangles proportional to the new parcel area so adding more zones never runs out of slot space.
  if (!next.drawingScale && next.zones.length > 0 && next.zones.every((z) => z.geometryContext === "schematic-area")) {
    const xs = next.parcel!.polygon.map((pt) => pt.x);
    const ys = next.parcel!.polygon.map((pt) => pt.y);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const maxX = Math.max(...xs);
    const maxY = Math.max(...ys);
    const totalH = maxY - minY;
    let cursorY = minY;
    for (const z of next.zones) {
      const zArea = next.parameters.find((p) => p.id === z.area.id)?.value ?? 0;
      const frac = areaM2 > 0 ? Math.max(0.01, zArea / areaM2) : 1 / next.zones.length;
      const sliceH = Math.min(maxY - cursorY, Math.round(totalH * frac * 1000) / 1000);
      const nextY = Math.round((cursorY + sliceH) * 1000) / 1000;
      z.polygon = [
        { x: minX, y: cursorY },
        { x: maxX, y: cursorY },
        { x: maxX, y: nextY },
        { x: minX, y: nextY },
      ];
      cursorY = nextY;
    }
  }
  return projectV2Schema.parse(next);
}

export type MobileZoneDraft = {
  name: string;
  surface: Surface;
  areaMode: "direct" | "rect";
  areaText: string;
  lengthText: string;
  widthText: string;
  parcelAreaText: string;
  coeffMode: "guide" | "custom" | "unknown";
  coeffText: string;
  coeffSource: string;
};

export function saveMobileZone(
  project: ProjectV2,
  zoneId: string | null,
  draft: MobileZoneDraft,
): { project: ProjectV2; zoneId: string } {
  const name = draft.name.trim();
  if (!name) throw new Error("Isi nama area terlebih dahulu.");

  const meta = SURFACE_META[draft.surface];
  const coeffValue =
    draft.coeffMode === "guide"
      ? meta.guideC
      : draft.coeffMode === "unknown"
        ? null
        : Number(draft.coeffText.replace(",", "."));

  if (draft.coeffMode === "custom") {
    if (!draft.coeffText.trim() || !Number.isFinite(coeffValue) || coeffValue! < 0 || coeffValue! > 1) {
      throw new Error("Koefisien C harus antara 0 dan 1 (contoh: 0.85).");
    }
    if (!draft.coeffSource.trim()) {
      throw new Error("Catat sumber koefisien (atau pilih Patokan Standar SNI).");
    }
  }

  const coeffInput =
    coeffValue === null
      ? { value: null, evidence: "UNKNOWN" as const, source: "", note: "" }
      : {
          value: coeffValue,
          evidence: draft.coeffMode === "guide" ? ("ASSUMPTION" as const) : ("USER_INPUT" as const),
          source: draft.coeffMode === "guide" ? meta.guideSource : draft.coeffSource.trim(),
          note: "",
        };

  let next = structuredClone(project);
  let targetId = zoneId;

  if (!targetId) {
    const currentParcel = parcelAreaValue(next);
    const existingSum = totalZoneAreaValue(next);
    const areaFromDraft =
      draft.areaMode === "rect"
        ? Number(draft.lengthText.replace(",", ".")) * Number(draft.widthText.replace(",", "."))
        : Number(draft.areaText.replace(",", "."));
    const parcelFromDraft = Number(draft.parcelAreaText.replace(",", "."));
    const parcelArea =
      currentParcel !== null
        ? currentParcel
        : Number.isFinite(parcelFromDraft) && parcelFromDraft > 0 && parcelFromDraft <= MAX_PARCEL_AREA_M2
          ? parcelFromDraft
          : null;
    if (parcelArea === null) {
      throw new Error(`Tentukan luas total halaman/lahan terlebih dahulu (1–${MAX_PARCEL_AREA_M2} m²).`);
    }
    if (Number.isFinite(areaFromDraft) && areaFromDraft > 0 && existingSum + areaFromDraft > parcelArea + 1e-9) {
      const remaining = Math.max(0, Math.round((parcelArea - existingSum) * 1000) / 1000);
      throw new Error(
        `Luas area melebihi sisa lahan (${remaining} m² dari total ${parcelArea} m²). Kurangi luas area atau ubah Luas Halaman terlebih dahulu.`,
      );
    }
    if (draft.areaMode === "rect") {
      const length = Number(draft.lengthText.replace(",", "."));
      const width = Number(draft.widthText.replace(",", "."));
      const added = addSimpleArea(
        next,
        { name, surface: draft.surface, length, width, parcelArea },
        () => crypto.randomUUID(),
      );
      next = added.project;
      targetId = added.zoneId;
    } else {
      const area = Number(draft.areaText.replace(",", "."));
      const added = addSimpleArea(
        next,
        { name, surface: draft.surface, area, parcelArea },
        () => crypto.randomUUID(),
      );
      next = added.project;
      targetId = added.zoneId;
    }
  } else {
    const existing = next.zones.find((z) => z.id === targetId);
    if (!existing) throw new Error("Area tidak ditemukan.");
    if (existing.geometryContext === "schematic-area") {
      const currentParcel = parcelAreaValue(next);
      const oldArea = parameterValue(next, existing.area.id) ?? 0;
      const otherSum = Math.max(0, totalZoneAreaValue(next) - oldArea);
      const nextArea =
        draft.areaMode === "rect"
          ? Number(draft.lengthText.replace(",", ".")) * Number(draft.widthText.replace(",", "."))
          : Number(draft.areaText.replace(",", "."));
      if (
        Number.isFinite(nextArea) &&
        nextArea > 0 &&
        currentParcel !== null &&
        otherSum + nextArea > currentParcel + 1e-9
      ) {
        const maxForZone = Math.max(0, Math.round((currentParcel - otherSum) * 1000) / 1000);
        throw new Error(
          `Total area melebihi luas total lahan (${currentParcel} m²). Maksimal untuk area ini ${maxForZone} m², atau ubah Luas Halaman terlebih dahulu.`,
        );
      }
      if (draft.areaMode === "rect") {
        const length = Number(draft.lengthText.replace(",", "."));
        const width = Number(draft.widthText.replace(",", "."));
        next = editSimpleArea(next, targetId, { name, surface: draft.surface, length, width }, () => crypto.randomUUID());
      } else {
        const area = Number(draft.areaText.replace(",", "."));
        next = editSimpleArea(next, targetId, { name, surface: draft.surface, area }, () => crypto.randomUUID());
      }
    }
  }

  const savedZone = next.zones.find((z) => z.id === targetId)!;
  const areaMethod = savedZone.areaMethod;
  const areaParam = next.parameters.find((p) => p.id === savedZone.area.id)!;
  const lengthParam =
    areaMethod.kind === "measured-rectangle"
      ? next.parameters.find((p) => p.id === areaMethod.length.id)!
      : { value: null, evidence: "UNKNOWN" as const, source: "", note: "" };
  const widthParam =
    areaMethod.kind === "measured-rectangle"
      ? next.parameters.find((p) => p.id === areaMethod.width.id)!
      : { value: null, evidence: "UNKNOWN" as const, source: "", note: "" };

  const shapePayload = {
    name,
    surface: draft.surface,
    area: {
      value: areaParam.value,
      evidence: areaParam.evidence,
      source: areaParam.source || "Ukuran area dinyatakan pengguna.",
      note: areaParam.note ?? "",
    },
    coefficient: coeffInput,
    method: savedZone.areaMethod.kind,
    length: {
      value: lengthParam.value,
      evidence: lengthParam.evidence,
      source: lengthParam.source ?? "",
      note: lengthParam.note ?? "",
    },
    width: {
      value: widthParam.value,
      evidence: widthParam.evidence,
      source: widthParam.source ?? "",
      note: widthParam.note ?? "",
    },
  };

  const surfaceChanged = savedZone.surface !== null && savedZone.surface !== draft.surface;
  next = updateShapeData(next, targetId!, shapePayload, () => crypto.randomUUID());
  // updateShapeData clears coefficient to UNKNOWN when surface class changes; re-apply the new surface coefficient cleanly.
  if (surfaceChanged && coeffInput.value !== null) {
    next = updateShapeData(next, targetId!, shapePayload, () => crypto.randomUUID());
  }

  return { project: projectV2Schema.parse(next), zoneId: targetId! };
}

export function deleteMobileZone(project: ProjectV2, zoneId: string): ProjectV2 {
  return deleteZone(project, zoneId);
}

export function saveMobileRainScenario(
  project: ProjectV2,
  scenarioId: string,
  name: string,
  mmText: string,
  basis: "assumption" | "reference" | "unknown",
  sourceText: string,
): ProjectV2 {
  const cleanName = name.trim() || "Skenario hujan";
  if (basis === "unknown" || !mmText.trim()) {
    return saveRain(project, scenarioId, cleanName, { text: "", evidence: "UNKNOWN", source: "" }, "");
  }
  const num = Number(mmText.replace(",", "."));
  if (!Number.isFinite(num) || num < 0) {
    throw new Error("Tinggi hujan harus 0 atau angka positif (mm).");
  }
  const source =
    basis === "assumption"
      ? sourceText.trim() || "Skenario uji yang ditentukan pengguna, bukan prediksi cuaca."
      : sourceText.trim();
  if (basis === "reference" && !source) {
    throw new Error("Cantumkan sumber data hujan (misalnya BMKG atau stasiun terdekat).");
  }
  return saveRain(
    project,
    scenarioId,
    cleanName,
    { text: String(num), evidence: basis === "assumption" ? "ASSUMPTION" : "USER_INPUT", source },
    "",
  );
}

export function createMobileRainScenario(
  project: ProjectV2,
  name: string,
  mmText: string,
  basis: "assumption" | "reference",
  sourceText: string,
): { project: ProjectV2; scenarioId: string } {
  let suffix = project.scenarios.length + 1;
  let id = `r-${suffix}`;
  while (project.scenarios.some((s) => s.id === id)) {
    suffix += 1;
    id = `r-${suffix}`;
  }
  const next = saveMobileRainScenario(project, id, name, mmText, basis, sourceText);
  return { project: next, scenarioId: id };
}

export function removeMobileRainScenario(project: ProjectV2, scenarioId: string): { project: ProjectV2; nextScenarioId: string } {
  if (project.scenarios.length <= 1) {
    throw new Error("Minimal satu skenario hujan harus tetap ada.");
  }
  const next = deleteRainScenario(project, scenarioId);
  return { project: next, nextScenarioId: next.scenarios[0]!.id };
}

export type MobileTreatmentDraft = {
  name: string;
  targets: string[];
  installationZoneId: string;
  capacityText: string;
  costText: string;
  areaText: string;
  basisMode: "estimate" | "measured" | "unknown";
  sourceText: string;
  applyAllScenarios: boolean;
  sharedSourceMode: "unresolved" | "alternative" | "ledger" | "parallel";
  allocationNote: string;
  via: Connection["via"];
  overflow: string;
  waterUse: "unknown" | "irrigation" | "cleaning" | "toilet" | "temporary";
  maintenance: string;
};

export function saveMobileTreatment(
  project: ProjectV2,
  id: string,
  activeScenarioId: string,
  draft: MobileTreatmentDraft,
): ProjectV2 {
  const existing = project.components.find((c) => c.id === id);
  if (!existing) throw new Error("Solusi tidak ditemukan.");
  const bio = isBiopori(existing);
  if (bio && draft.installationZoneId) {
    const instZone = project.zones.find((z) => z.id === draft.installationZoneId);
    if (!instZone || !bioporiInstallationAllowed(instZone.surface)) {
      throw new Error("Biopori tidak dapat dipasang di Atap. Pilih area tanah, taman, paving, atau beton.");
    }
  }

  const evidenceKind =
    draft.basisMode === "unknown"
      ? ("UNKNOWN" as const)
      : draft.basisMode === "measured"
        ? ("MEASURED" as const)
        : ("ASSUMPTION" as const);
  const sciOrigin =
    draft.basisMode === "unknown"
      ? ("unknown" as const)
      : draft.basisMode === "measured"
        ? ("measured" as const)
        : ("user-entered" as const);

  const defaultSource =
    SOLUTION_TYPES.find((t) => t.family === existing.family && t.biopori === bio)?.defaultSource ??
    "Perkiraan pra-perencanaan pengguna; verifikasi sebelum konstruksi.";
  const sourceText = draft.basisMode === "unknown" ? "" : draft.sourceText.trim() || defaultSource;
  if (draft.basisMode === "measured" && !draft.sourceText.trim()) {
    throw new Error("Cantumkan asal data RAB / pengukuran teknis.");
  }

  const makeInput = (raw: string): SourcedInput => {
    const clean = raw.trim().replace(",", ".");
    if (!clean || draft.basisMode === "unknown") {
      return { text: "", source: "", evidence: "UNKNOWN" };
    }
    const num = Number(clean);
    if (!Number.isFinite(num) || num < 0) {
      throw new Error("Angka kapasitas, biaya, dan luas harus bernilai 0 atau positif.");
    }
    return { text: String(num), source: sourceText, evidence: evidenceKind };
  };

  const costInput = makeInput(draft.costText);
  const areaInput = makeInput(draft.areaText);
  const capInput = makeInput(draft.capacityText);

  let next = project.installationSites.some((s) => s.id === existing.installationSiteId)
    ? structuredClone(project)
    : sharedPlanningSpace(project);
  const siteId = existing.installationSiteId ?? planningSpaceId(next);
  const viaLabels: Record<Connection["via"], string> = {
    unknown: "",
    "gutter-downpipe": "Talang / pipa turun",
    edge: "Tepi permukaan",
    drain: "Saluran",
    other: "Jalur lain",
  };
  const connectionSource =
    draft.via === "unknown" ? "" : `Jalur direncanakan pengguna: ${viaLabels[draft.via]}.`;

  const scenarioIdsToSave = draft.applyAllScenarios
    ? next.scenarios.map((s) => s.id)
    : [activeScenarioId];

  for (const sid of scenarioIdsToSave) {
    next = saveComponent(next, {
      id,
      name: draft.name.trim() || existing.name,
      family: existing.family,
      targets: draft.targets,
      siteId,
      connection: connectionSource,
      applicability: capInput.text
        ? "Kapasitas per kejadian dinyatakan pengguna; batas penerapan tercatat."
        : "",
      cost: costInput,
      area: areaInput,
      capacity: capInput,
      scenarioId: sid,
      reuse: null,
      infiltrationType: existing.family === "infiltration" ? existing.infiltrationType ?? "well" : undefined,
      waterUse: existing.family === "storage" ? draft.waterUse : undefined,
      drawdown:
        existing.family === "storage"
          ? existing.drawdown ?? (draft.waterUse !== "unknown" ? "planned" : "unknown")
          : undefined,
      treatment: {
        installationZoneId: draft.installationZoneId || null,
        sharedSourceMode: draft.sharedSourceMode,
        allocationNote: draft.allocationNote,
        catchmentReviewed: draft.targets.length > 0 ? true : null,
      },
    });
  }

  const savedC = next.components.find((c) => c.id === id)!;
  next = updateScience(next, (sci) => {
    const prevEv = next.science?.interventions[id] ?? emptyInterventionEvidence();
    const updated = structuredClone(prevEv);
    for (const sid of scenarioIdsToSave) {
      const perf = savedC.performanceByScenario[sid];
      const ref =
        perf &&
        ("availableStorage" in perf
          ? perf.availableStorage
          : "infiltrationCapacity" in perf
            ? perf.infiltrationCapacity
            : perf.additionalInfiltrationCapacity);
      const effectiveRef =
        ref &&
        (next.scenarios.find((s) => s.id === sid)?.overrides.find((o) => o.baseParameterId === ref.id)
          ?.replacement ?? ref);
      const param = effectiveRef && next.parameters.find((x) => x.id === effectiveRef.id);
      if (param && param.value !== null) {
        updated.performance[sid] = {
          origin: sciOrigin,
          source: sciOrigin === "unknown" ? "" : sourceText,
          subgradeDependent: null,
          parameterId: param.id,
          parameterRevision: param.revision,
          ...scientificScenarioContext(next, sid),
          method: draft.basisMode === "measured" ? "Data teknis pengguna" : "",
          date: "",
        };
      }
    }
    updated.overflow = destinationSchema.parse(
      draft.overflow.startsWith("zone:")
        ? { kind: "zone", id: draft.overflow.slice(5) }
        : draft.overflow.startsWith("intervention:")
          ? { kind: "intervention", id: draft.overflow.slice(13) }
          : draft.overflow === "outside" || draft.overflow === "drainage"
            ? { kind: draft.overflow, note: "Dinyatakan pengguna" }
            : { kind: "unknown" },
    );
    updated.maintenance = draft.maintenance.trim();
    sci.interventions[id] = updated;
    sci.connections = sci.connections.filter((link) => link.candidateId !== id);
    for (const zoneId of draft.targets) {
      sci.connections.push({
        id: `candidate-${id}-${zoneId}`,
        sourceZoneId: zoneId,
        candidateId: id,
        destination:
          draft.via !== "unknown" && connectionSource
            ? { kind: "intervention", id }
            : { kind: "unknown" },
        via: draft.via,
        origin: draft.via !== "unknown" && connectionSource ? "user_supplied" : "unknown",
        source: connectionSource,
      });
    }
  });

  const currentC = next.components.find((c) => c.id === id)!;
  const others = sharedSources(next, currentC).map((x) => x.id);
  for (const comp of next.components) {
    if (comp.id === id) {
      comp.excludes =
        draft.sharedSourceMode === "alternative"
          ? [...new Set([...comp.excludes, ...others])]
          : comp.excludes.filter((x) => !others.includes(x));
    } else if (others.includes(comp.id)) {
      comp.excludes =
        draft.sharedSourceMode === "alternative"
          ? [...new Set([...comp.excludes, id])]
          : comp.excludes.filter((x) => x !== id);
      if (draft.sharedSourceMode === "ledger" && comp.treatment) {
        comp.treatment = {
          ...comp.treatment,
          sharedSourceMode: "ledger",
          allocationNote: draft.allocationNote,
        };
      }
    }
  }

  const enabledIds = next.components.filter((c) => c.enabled || c.id === id).map((c) => c.id);
  next = setActiveComponents(next, enabledIds);
  return projectV2Schema.parse(next);
}

export function commitSelectedMobilePlan(
  project: ProjectV2,
  plan: NonNullable<ProjectV2["selectedPlan"]>["definition"],
  decisionNote = project.selectedPlan?.decisionNote ?? "",
): ProjectV2 {
  return projectV2Schema.parse({
    ...project,
    selectedPlan: {
      definition: plan,
      decisionNote,
      reviewedInputFingerprint: planningFingerprint(project),
    },
  });
}

export function parcelSvgGeometry(project: ProjectV2): {
  viewBox: string;
  parcelPath: string;
  parcelWidth: number;
  parcelHeight: number;
  zones: Array<{ id: string; points: string; labelX: number; labelY: number; maxChars: number }>;
} {
  const allPoints: Point[] = [
    ...(project.parcel?.polygon ?? []),
    ...project.zones.flatMap((z) => z.polygon),
  ];
  if (!allPoints.length) {
    return { viewBox: "0 0 20 10", parcelPath: "", parcelWidth: 20, parcelHeight: 10, zones: [] };
  }
  const minX = Math.min(...allPoints.map((p) => p.x));
  const maxX = Math.max(...allPoints.map((p) => p.x));
  const minY = Math.min(...allPoints.map((p) => p.y));
  const maxY = Math.max(...allPoints.map((p) => p.y));
  const width = Math.max(1, maxX - minX);
  const height = Math.max(1, maxY - minY);
  const padX = width * 0.05;
  const padY = height * 0.05;
  const viewBox = `${minX - padX} ${minY - padY} ${width + padX * 2} ${height + padY * 2}`;
  const toPts = (pts: Point[]) => pts.map((p) => `${p.x},${p.y}`).join(" ");
  const fontSize = Math.max(0.42, width * 0.028);
  return {
    viewBox,
    parcelPath: project.parcel ? toPts(project.parcel.polygon) : "",
    parcelWidth: width,
    parcelHeight: height,
    zones: project.zones.map((z) => {
      const anchor = visualLabelAnchor(z.polygon);
      const availWidth = visualLabelWidth(z.polygon, anchor, fontSize * 1.1);
      const maxChars = Math.max(6, Math.floor(availWidth / (fontSize * 0.56)));
      return { id: z.id, points: toPts(z.polygon), labelX: anchor.x, labelY: anchor.y, maxChars };
    }),
  };
}
