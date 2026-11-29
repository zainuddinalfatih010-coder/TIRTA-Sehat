import { z } from "zod";
import type { planSchema } from "./intervention-contract";
import type { ProjectV2 } from "./projectV2";

export type PlanDefinition = z.infer<typeof planSchema>;

export const triStateSchema = z.enum(["unknown", "yes", "no"]);
export type TriState = z.infer<typeof triStateSchema>;

export const puddleDepthSchema = z.enum(["unknown", "none", "sandal", "ankle", "calf"]);
export type PuddleDepth = z.infer<typeof puddleDepthSchema>;

export const puddleDurationSchema = z.enum(["unknown", "under_1h", "hours", "over_24h"]);
export type PuddleDuration = z.infer<typeof puddleDurationSchema>;

export const zoneHealthObservationSchema = z.strictObject({
  activityArea: triStateSchema,
  puddleDepth: puddleDepthSchema,
  puddleDuration: puddleDurationSchema,
});
export type ZoneHealthObservation = z.infer<typeof zoneHealthObservationSchema>;

export const componentHealthSafetySchema = z.strictObject({
  sealedLid: triStateSchema,
  mosquitoMesh: triStateSchema,
  firstFlush: triStateSchema,
  weeklyCheck: triStateSchema,
});
export type ComponentHealthSafety = z.infer<typeof componentHealthSafetySchema>;

export const monitoringLogSchema = z.strictObject({
  id: z.string().min(1).max(120),
  at: z.string().min(1).max(60),
  status: z.enum(["safe", "issue"]),
  note: z.string().max(400),
  simulated: z.boolean().optional(),
});
export type MonitoringLog = z.infer<typeof monitoringLogSchema>;

export const environmentalHealthSchema = z.strictObject({
  zoneObservations: z.record(z.string(), zoneHealthObservationSchema).optional(),
  componentSafety: z.record(z.string(), componentHealthSafetySchema).optional(),
  monitoring: z
    .strictObject({
      enabled: z.boolean(),
      intervalDays: z.number().int().min(1).max(30),
      lastCheckAt: z.string().nullable(),
      logs: z.array(monitoringLogSchema).max(60),
    })
    .optional(),
});
export type EnvironmentalHealth = z.infer<typeof environmentalHealthSchema>;

export type RiskLevel = "rendah" | "waspada" | "rawan" | "perlu_cek";
export type HealthStatus = "aman" | "waspada" | "rawan" | "perlu_cek";
export type HealthTone = "teal" | "warn" | "danger" | "neutral";

export type HealthChecklistItem = {
  id: string;
  label: string;
  message: string;
  severity: "warn" | "info";
  targetTab: "site" | "solutions";
  targetId?: string;
};

export type EnvironmentalHealthAssessment = {
  status: HealthStatus;
  statusLabel: string;
  beforeLabel: string | null;
  tone: HealthTone;
  contactRisk: RiskLevel;
  contactLabel: string;
  mosquitoRisk: RiskLevel;
  mosquitoLabel: string;
  summary: string;
  reasons: string[];
  checklistItems: HealthChecklistItem[];
  actionSteps: string[];
  emergencySteps: string[];
  monitoringPrompts: string[];
  disclaimer: string;
};

const DEFAULT_ZONE_OBS: ZoneHealthObservation = {
  activityArea: "unknown",
  puddleDepth: "unknown",
  puddleDuration: "unknown",
};

const DEFAULT_COMP_SAFETY: ComponentHealthSafety = {
  sealedLid: "unknown",
  mosquitoMesh: "unknown",
  firstFlush: "unknown",
  weeklyCheck: "unknown",
};

const RISK_LABEL: Record<RiskLevel, string> = {
  rendah: "Rendah",
  waspada: "Waspada",
  rawan: "Rawan",
  perlu_cek: "Perlu Dicek",
};

const DEPTH_LABEL: Record<PuddleDepth, string> = {
  unknown: "belum dicatat",
  none: "tidak ada genangan",
  sandal: "tipis di bawah sandal",
  ankle: "setinggi mata kaki",
  calf: "setinggi betis atau lebih",
};

const DURATION_LABEL: Record<PuddleDuration, string> = {
  unknown: "belum dicatat",
  under_1h: "surut di bawah 1 jam",
  hours: "bertahan beberapa jam",
  over_24h: "masih ada sampai besok (> 24 jam)",
};

/** Read stored health observation for a zone, defaulting missing fields to "unknown". */
export function getZoneHealth(project: ProjectV2, zoneId: string): ZoneHealthObservation {
  const existing = project.health?.zoneObservations?.[zoneId];
  return existing ? { ...DEFAULT_ZONE_OBS, ...existing } : { ...DEFAULT_ZONE_OBS };
}

/** Return a new project with updated zone health observation without mutating input. */
export function setZoneHealth(
  project: ProjectV2,
  zoneId: string,
  obs: ZoneHealthObservation,
): ProjectV2 {
  return {
    ...project,
    health: {
      ...project.health,
      zoneObservations: {
        ...project.health?.zoneObservations,
        [zoneId]: obs,
      },
    },
  };
}

/** Read stored health safety checks for a component, defaulting missing fields to "unknown". */
export function getComponentHealth(project: ProjectV2, compId: string): ComponentHealthSafety {
  const existing = project.health?.componentSafety?.[compId];
  return existing ? { ...DEFAULT_COMP_SAFETY, ...existing } : { ...DEFAULT_COMP_SAFETY };
}

/** Return a new project with updated component health safety checks without mutating input. */
export function setComponentHealth(
  project: ProjectV2,
  compId: string,
  safety: ComponentHealthSafety,
): ProjectV2 {
  return {
    ...project,
    health: {
      ...project.health,
      componentSafety: {
        ...project.health?.componentSafety,
        [compId]: safety,
      },
    },
  };
}

/** Record a 7-day monitoring check entry into project.health.monitoring. */
export function recordMonitoringCheck(
  project: ProjectV2,
  status: "safe" | "issue",
  note = "",
  simulated = false,
  now = new Date(),
): ProjectV2 {
  const prev = project.health?.monitoring;
  const iso = now.toISOString();
  const entry: MonitoringLog = {
    id: `chk-${now.getTime()}-${(prev?.logs.length ?? 0) + 1}`,
    at: iso,
    status,
    note: note.trim().slice(0, 400),
    ...(simulated ? { simulated: true } : {}),
  };
  return {
    ...project,
    health: {
      ...project.health,
      monitoring: {
        enabled: true,
        intervalDays: prev?.intervalDays ?? 7,
        lastCheckAt: iso,
        logs: [entry, ...(prev?.logs ?? [])].slice(0, 60),
      },
    },
  };
}

function highestRisk(a: RiskLevel, b: RiskLevel): RiskLevel {
  const order: Record<RiskLevel, number> = {
    rendah: 0,
    perlu_cek: 1,
    waspada: 2,
    rawan: 3,
  };
  return order[a] >= order[b] ? a : b;
}

/**
 * Assess parcel environmental health risks (contact ponding / leptospirosis and
 * Aedes mosquito breeding cycle / WHO rainwater safety) from TIRTA hydrology + user checks.
 */
export function assessEnvironmentalHealth(
  project: ProjectV2,
  plan: PlanDefinition | null,
  _scenarioId: string,
  metrics: { baselineM3: number | null; residualM3: number | null },
): EnvironmentalHealthAssessment {
  const activeComponents = (plan ? plan.components : project.components).filter((c) => c.enabled);
  const storageComps = activeComponents.filter((c) => c.family === "storage");
  const infilComps = activeComponents.filter(
    (c) => c.family === "infiltration" || c.family === "rain-garden",
  );

  const reasons: string[] = [];
  const checklistItems: HealthChecklistItem[] = [];
  const actionSteps: string[] = [];

  const hasActiveMitigation = activeComponents.length > 0;
  const reductionRatio =
    metrics.baselineM3 !== null && metrics.residualM3 !== null && metrics.baselineM3 > 0
      ? Math.max(0, (metrics.baselineM3 - metrics.residualM3) / metrics.baselineM3)
      : 0;
  const strongMitigation =
    hasActiveMitigation &&
    metrics.residualM3 !== null &&
    (reductionRatio >= 0.7 || metrics.residualM3 <= 0.5);

  // 1. Contact ponding & leptospirosis exposure assessment
  let contactRisk: RiskLevel = metrics.residualM3 === null ? "perlu_cek" : "rendah";
  const activityZones: string[] = [];
  let hasSeverePuddle = false;
  let hasModeratePuddle = false;
  let hasOver24hPuddle = false;

  for (const zone of project.zones) {
    const obs = getZoneHealth(project, zone.id);
    if (obs.activityArea === "yes") activityZones.push(zone.name);

    const depthSevere = obs.puddleDepth === "ankle" || obs.puddleDepth === "calf";
    const durSevere = obs.puddleDuration === "over_24h";
    if (depthSevere || durSevere) {
      hasSeverePuddle = true;
      if (durSevere) hasOver24hPuddle = true;
      contactRisk = strongMitigation ? highestRisk(contactRisk, "waspada") : "rawan";
      const zoneRole = obs.activityArea === "yes" ? " (sering dilewati / area anak)" : "";
      reasons.push(
        strongMitigation
          ? `${zone.name}${zoneRole}: awalnya ${DEPTH_LABEL[obs.puddleDepth]} (${DURATION_LABEL[obs.puddleDuration]}), kini luapan turun ${Math.round(reductionRatio * 100)}% — tetap verifikasi surut < 24 jam.`
          : `${zone.name}${zoneRole}: genangan ${DEPTH_LABEL[obs.puddleDepth]}, ${DURATION_LABEL[obs.puddleDuration]}.`,
      );
      checklistItems.push({
        id: `health-zone-${zone.id}`,
        label: `Pastikan ${zone.name} surut < 24 jam`,
        message:
          obs.activityArea === "yes"
            ? "Area sering dilewati: verifikasi setelah solusi terpasang agar aman dari terpeleset & air kotor."
            : "Pastikan saluran atau resapan mengalirkan air agar tidak menggenang lebih dari sehari.",
        severity: "warn",
        targetTab: "site",
        targetId: zone.id,
      });
    } else if (obs.puddleDepth === "sandal" || obs.puddleDuration === "hours") {
      hasModeratePuddle = true;
      contactRisk = highestRisk(contactRisk, strongMitigation && (metrics.residualM3 ?? 1) <= 0.3 ? "rendah" : "waspada");
      reasons.push(
        `${zone.name}: teramati genangan ${DEPTH_LABEL[obs.puddleDepth]} (${DURATION_LABEL[obs.puddleDuration]}).`,
      );
    }
  }

  const pavedAreaM2 = project.zones
    .filter((z) => z.surface === "paved")
    .reduce((sum, z) => {
      const val = project.parameters.find((p) => p.id === z.area.id)?.value;
      return sum + (val ?? 0);
    }, 0);

  if (metrics.residualM3 !== null) {
    if (metrics.residualM3 > 1.5 && activeComponents.length === 0) {
      contactRisk = highestRisk(contactRisk, pavedAreaM2 > 0 || activityZones.length > 0 ? "rawan" : "waspada");
      reasons.push(`Masih ada sisa air meluap ${metrics.residualM3.toFixed(2).replace(".", ",")} m³ tanpa penahan.`);
    } else if (metrics.residualM3 > 0.3) {
      contactRisk = highestRisk(contactRisk, "waspada");
      reasons.push(`Sisa air meluap ${metrics.residualM3.toFixed(2).replace(".", ",")} m³ perlu diarahkan aman ke saluran.`);
    } else if (!hasSeverePuddle && !hasModeratePuddle) {
      reasons.push(`Sisa air meluap kecil (${metrics.residualM3.toFixed(2).replace(".", ",")} m³); risiko genangan halaman rendah.`);
    }
  } else if (!hasSeverePuddle && !hasModeratePuddle) {
    reasons.push("Volume sisa air belum terhitung lengkap.");
  }

  // 2. Mosquito breeding (PSN 3M Plus / Aedes 7-10 day cycle) & WHO rainwater hygiene
  let mosquitoRisk: RiskLevel = hasOver24hPuddle
    ? strongMitigation
      ? "waspada"
      : "rawan"
    : "rendah";

  let hasUncheckedTank = false;
  let hasUnsafeTank = false;

  for (const tank of storageComps) {
    const safety = getComponentHealth(project, tank.id);
    const missingSafety = safety.sealedLid === "no" || safety.mosquitoMesh === "no" || safety.weeklyCheck === "no";
    const unknownSafety =
      safety.sealedLid === "unknown" ||
      safety.mosquitoMesh === "unknown" ||
      safety.weeklyCheck === "unknown" ||
      safety.firstFlush === "unknown";

    if (missingSafety) {
      hasUnsafeTank = true;
      mosquitoRisk = "rawan";
      const missingParts: string[] = [];
      if (safety.sealedLid === "no") missingParts.push("tutup belum rapat");
      if (safety.mosquitoMesh === "no") missingParts.push("belum ada kasa nyamuk");
      if (safety.weeklyCheck === "no") missingParts.push("belum ada jadwal cek 7 hari");
      reasons.push(`${tank.name}: ${missingParts.join(", ")} — berisiko jadi sarang jentik nyamuk.`);
      checklistItems.push({
        id: `health-tank-unsafe-${tank.id}`,
        label: `Amankan ${tank.name} dari nyamuk`,
        message: "Pasang tutup rapat dan kawat kasa halus di lubang pipa agar nyamuk DBD tidak bertelur.",
        severity: "warn",
        targetTab: "solutions",
        targetId: tank.id,
      });
    } else if (unknownSafety) {
      hasUncheckedTank = true;
      mosquitoRisk = highestRisk(mosquitoRisk, "perlu_cek");
      checklistItems.push({
        id: `health-tank-check-${tank.id}`,
        label: `Cek keamanan kesehatan ${tank.name}`,
        message: "Pastikan tutup tangki rapat, ada kasa nyamuk, pembuang air hujan pertama, dan cek tiap 7 hari.",
        severity: "info",
        targetTab: "solutions",
        targetId: tank.id,
      });
    } else {
      reasons.push(`${tank.name}: tutup rapat, kasa nyamuk, dan cek 7 hari sudah terencana.`);
    }

    if (safety.firstFlush === "no") {
      checklistItems.push({
        id: `health-tank-ff-${tank.id}`,
        label: `Pisahkan air kotor pertama (${tank.name})`,
        message: "Tambahkan pembuang air hujan pertama dan beri tanda keran khusus bukan air minum.",
        severity: "info",
        targetTab: "solutions",
        targetId: tank.id,
      });
    }
  }

  // Non-potable labeling check for tanks used for cleaning / toilet / irrigation
  for (const tank of storageComps) {
    if (tank.family === "storage" && tank.waterUse && tank.waterUse !== "unknown" && tank.waterUse !== "temporary") {
      checklistItems.push({
        id: `health-nonpotable-${tank.id}`,
        label: `Beri label "Air Non-Minum" pada keran ${tank.name}`,
        message: "Air hujan tangki untuk siram/cuci/toilet tidak boleh tercampur jalur air minum.",
        severity: "info",
        targetTab: "solutions",
        targetId: tank.id,
      });
    }
  }

  if (storageComps.length === 0 && !hasOver24hPuddle) {
    if (metrics.residualM3 !== null && metrics.residualM3 > 0.3) {
      mosquitoRisk = highestRisk(mosquitoRisk, "waspada");
    } else if (metrics.residualM3 === null) {
      mosquitoRisk = highestRisk(mosquitoRisk, "perlu_cek");
    }
  }

  // Overall status combination
  let status: HealthStatus = "aman";
  if (contactRisk === "rawan" || mosquitoRisk === "rawan" || hasUnsafeTank) {
    status = "rawan";
  } else if (contactRisk === "waspada" || mosquitoRisk === "waspada") {
    status = "waspada";
  } else if (contactRisk === "perlu_cek" || mosquitoRisk === "perlu_cek" || hasUncheckedTank) {
    status = "perlu_cek";
  }

  const beforeLabel = hasActiveMitigation
    ? hasSeverePuddle || ((metrics.baselineM3 ?? 0) > 1.5 && (pavedAreaM2 > 0 || activityZones.length > 0))
      ? "Awal: Rawan"
      : (metrics.baselineM3 ?? 0) > 0.3
        ? "Awal: Waspada"
        : null
    : null;

  const statusMeta: Record<HealthStatus, { label: string; tone: HealthTone }> = {
    aman: { label: "Lingkungan Aman", tone: "teal" },
    waspada: { label: strongMitigation ? "Membaik · Tetap Waspada" : "Waspada Genangan", tone: "warn" },
    rawan: { label: "Rawan Penyakit Lingkungan", tone: "danger" },
    perlu_cek: { label: "Perlu Dicek di Lokasi", tone: "neutral" },
  };

  let summary: string;
  if (status === "rawan") {
    summary = hasUnsafeTank
      ? "Penampung air belum tertutup aman dan berpotensi menjadi sarang jentik nyamuk DBD."
      : "Masih ada genangan berisiko di area halaman yang perlu dialirkan agar aman dari nyamuk & air kotor.";
  } else if (status === "waspada") {
    summary = strongMitigation
      ? `Luapan turun ${Math.round(reductionRatio * 100)}%, namun sisa air & titik genangan awal tetap perlu dicek agar surut < 24 jam.`
      : "Sisa air dan genangan ringan masih perlu diarahkan agar tidak bertahan lebih dari 24 jam.";
  } else if (status === "perlu_cek") {
    summary = hasUncheckedTank
      ? "Aliran air cukup baik, namun keamanan tutup tangki dan kasa nyamuk masih perlu dipastikan."
      : "Lengkapi data genangan atau cek fisik tutup tangki agar status kesehatan bisa dipastikan.";
  } else {
    summary = "Limpasan terkendali dan langkah pencegahan sarang nyamuk serta genangan sudah lengkap.";
  }

  // Concise action steps (max 3)
  if (hasUnsafeTank || hasUncheckedTank) {
    actionSteps.push("Pastikan tutup tangki rapat dan lubang pipa terpasang kasa halus anti-nyamuk.");
  }
  if (hasSeverePuddle || hasModeratePuddle || (metrics.residualM3 !== null && metrics.residualM3 > 0.3)) {
    actionSteps.push(
      activityZones.length > 0
        ? `Prioritaskan pengeringan di ${activityZones[0]} agar tidak menggenang lebih dari 24 jam.`
        : "Pastikan sisa air mengalir lancar ke resapan atau selokan agar tidak menggenang.",
    );
  }
  actionSteps.push("Cek talang, tutup tangki, dan mulut resapan setiap 7 hari (PSN 3M Plus).");

  const emergencySteps = [
    "Bersihkan daun atau sampah yang menyumbat talang dan mulut lubang resapan agar air langsung surut.",
    "Pakai sepatu bot atau alas kaki tertutup dan sarung tangan karet saat membersihkan lumpur sisa genangan (cegah infeksi air kotor/tikus).",
    "Buang air yang tergenang di wadah terbuka sekitar halaman dan rapatkan kembali tutup penampung air.",
  ];

  // Tailored 7-day monitoring prompts based on active components
  const monitoringPrompts: string[] = [];
  if (storageComps.length > 0) {
    monitoringPrompts.push(
      `Cek ${storageComps.map((c) => c.name).join(" & ")}: pastikan tutup rapat, kasa tidak sobek, dan talang bebas genangan.`,
    );
  }
  if (infilComps.length > 0) {
    monitoringPrompts.push(
      `Bersihkan daun atau lumpur di mulut ${infilComps.map((c) => c.name).join(" & ")} agar air cepat meresap.`,
    );
  }
  if (activityZones.length > 0) {
    monitoringPrompts.push(
      `Periksa ${activityZones.join(", ")} setelah hujan: pastikan kering dalam < 24 jam.`,
    );
  }
  if (monitoringPrompts.length === 0) {
    monitoringPrompts.push(
      "Keliling halaman setiap 7 hari untuk memastikan tidak ada genangan air bersih atau wadah terbuka yang menampung air hujan.",
    );
  }

  return {
    status,
    statusLabel: statusMeta[status].label,
    beforeLabel,
    tone: statusMeta[status].tone,
    contactRisk,
    contactLabel: RISK_LABEL[contactRisk],
    mosquitoRisk,
    mosquitoLabel: RISK_LABEL[mosquitoRisk],
    summary,
    reasons: reasons.slice(0, 4),
    checklistItems,
    actionSteps: actionSteps.slice(0, 3),
    emergencySteps,
    monitoringPrompts,
    disclaimer:
      "Skrining pencegahan berbasis lingkungan (PSN 3M Plus Kemenkes & sanitasi WHO) — bukan diagnosis medis maupun uji laboratorium kualitas air minum.",
  };
}

function escapeIcsText(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

function formatIcsUtc(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    date.getUTCFullYear() +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    "T" +
    pad(date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds()) +
    "Z"
  );
}

/** Generate a recurring weekly (.ics) calendar reminder for 7-day Aedes/ponding checks. */
export function buildMonitoringIcs(
  projectName: string,
  prompts: string[],
  startDate = new Date(),
): string {
  const nextWeek = new Date(startDate.getTime() + 7 * 24 * 60 * 60 * 1000);
  nextWeek.setUTCHours(2, 0, 0, 0); // 09:00 WIB default morning check
  const endEvent = new Date(nextWeek.getTime() + 15 * 60 * 1000);
  const dtStamp = formatIcsUtc(startDate);
  const dtStart = formatIcsUtc(nextWeek);
  const dtEnd = formatIcsUtc(endEvent);
  const description = [
    "Pengingat Mingguan TIRTA (Siklus jentik Aedes aegypti 7-10 hari / PSN 3M Plus):",
    ...prompts.map((p, i) => `${i + 1}. ${p}`),
  ].join("\n");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//TIRTA//Pantau 7 Hari Bebas Jentik//ID",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:tirta-pantau-${startDate.getTime()}@tirta.local`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    "RRULE:FREQ=WEEKLY;INTERVAL=1",
    `SUMMARY:${escapeIcsText(`Cek 7 Hari Bebas Jentik — ${projectName}`)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

/** Format a concise, WhatsApp-ready community summary grounded in TIRTA's computed results. */
export function buildWhatsAppSummary(input: {
  projectName: string;
  planTitle: string;
  handledPct: number | null;
  residualM3: number | null;
  costText: string;
  health: EnvironmentalHealthAssessment;
}): string {
  const pctStr =
    input.handledPct !== null ? `${Math.round(input.handledPct)}% luapan tertangani` : "Rencana tersimpan";
  const residualStr =
    input.residualM3 !== null ? ` (sisa ${input.residualM3.toFixed(2).replace(".", ",")} m³)` : "";
  const statusLine = input.health.beforeLabel
    ? `${input.health.beforeLabel} → ${input.health.statusLabel}`
    : input.health.statusLabel;
  const steps = input.health.actionSteps.map((s, idx) => `${idx + 1}. ${s}`).join("\n");

  return [
    `*Ringkasan Halaman Sehat TIRTA — ${input.projectName}*`,
    `Paket dipilih: ${input.planTitle} (${input.costText})`,
    `Dampak air hujan: ${pctStr}${residualStr}`,
    `Status kesehatan lingkungan: ${statusLine}`,
    "",
    "*Langkah Cek 7 Hari (PSN 3M Plus):*",
    steps,
    "",
    `_${input.health.disclaimer}_`,
  ].join("\n");
}
