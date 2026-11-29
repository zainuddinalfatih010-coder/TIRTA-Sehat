import { useEffect, useMemo, useState } from "react";
import { ChartBar, CloudRain, Info, PencilSimple, Plus, Trash } from "@phosphor-icons/react";
import type { ProjectV2 } from "../../domain/projectV2";
import type { Surface } from "../../domain/model";
import {
  getZoneHealth,
  setZoneHealth,
  type PuddleDepth,
  type PuddleDuration,
  type TriState,
  type ZoneHealthObservation,
} from "../../domain/environmentalHealth";
import { productionBaseline } from "../../domain/productionBaseline";
import { readInput } from "../../domain/planningAuthoring";
import { fmt, pct } from "../shared/productionBridge";
import { SurfaceIcon } from "./mobileIcons";
import { AnimatedDropdown, AnimatePresence, MOBILE_EASE, SlidingNumber, TabUnderline, m } from "./mobileMotion";
import { MobileCenterModal, MobileSheet } from "./MobileSheet";
import {
  createMobileRainScenario,
  deleteMobileZone,
  parcelAreaValue,
  parameterValue,
  RAIN_PRESETS,
  rainBmkgClass,
  rainDepthMm,
  removeMobileRainScenario,
  saveMobileRainScenario,
  saveMobileZone,
  SURFACE_META,
  SURFACES_ORDER,
  totalZoneAreaValue,
  upsertMobileParcelArea,
  type MobileZoneDraft,
} from "./mobileHelpers";

function zoneToDraft(project: ProjectV2, zoneId: string | null): MobileZoneDraft {
  const parcelArea = parcelAreaValue(project);
  if (!zoneId) {
    return {
      name: `Area ${project.zones.length + 1}`,
      surface: "roof",
      areaMode: "direct",
      areaText: "",
      lengthText: "",
      widthText: "",
      parcelAreaText: parcelArea ? String(parcelArea) : "120",
      coeffMode: "guide",
      coeffText: String(SURFACE_META.roof.guideC),
      coeffSource: SURFACE_META.roof.guideSource,
    };
  }
  const zone = project.zones.find((z) => z.id === zoneId)!;
  const surface: Surface = zone.surface ?? "roof";
  const area = parameterValue(project, zone.area.id);
  const coeffParam = project.parameters.find((p) => p.id === zone.coefficient.id);
  const length =
    zone.areaMethod.kind === "measured-rectangle"
      ? parameterValue(project, zone.areaMethod.length.id)
      : null;
  const width =
    zone.areaMethod.kind === "measured-rectangle"
      ? parameterValue(project, zone.areaMethod.width.id)
      : null;

  const isGuide =
    coeffParam?.value !== null &&
    coeffParam?.evidence === "ASSUMPTION" &&
    Math.abs((coeffParam?.value ?? 0) - SURFACE_META[surface].guideC) < 1e-6;

  return {
    name: zone.name,
    surface,
    areaMode: zone.areaMethod.kind === "measured-rectangle" ? "rect" : "direct",
    areaText: area !== null ? String(area) : "",
    lengthText: length !== null ? String(length) : "",
    widthText: width !== null ? String(width) : "",
    parcelAreaText: parcelArea ? String(parcelArea) : "200",
    coeffMode:
      coeffParam?.value == null || coeffParam.evidence === "UNKNOWN"
        ? "unknown"
        : isGuide
          ? "guide"
          : "custom",
    coeffText: coeffParam?.value != null ? String(coeffParam.value) : "",
    coeffSource: coeffParam?.source ?? "",
  };
}

export function MobileSiteRainTab({
  project,
  scenario,
  focusZoneId,
  onClearFocus,
  onUpdateProject,
  onSelectScenario,
  onNotice,
  onNext,
}: {
  project: ProjectV2;
  scenario: string;
  focusZoneId?: string | null;
  onClearFocus?: () => void;
  onUpdateProject: (p: ProjectV2, message?: string) => void;
  onSelectScenario: (id: string) => void;
  onNotice: (message: string, kind?: "success" | "info" | "warning") => void;
  onNext: () => void;
}) {
  const initialFocusZone =
    focusZoneId && project.zones.some((z) => z.id === focusZoneId) ? focusZoneId : null;
  const [subView, setSubView] = useState<"list" | "map">("list");
  const [zoneSheet, setZoneSheet] = useState<{ open: boolean; zoneId: string | null }>(() => ({
    open: Boolean(initialFocusZone),
    zoneId: initialFocusZone,
  }));
  const [zoneDraft, setZoneDraft] = useState<MobileZoneDraft>(() =>
    zoneToDraft(project, initialFocusZone),
  );
  const [zoneHealthDraft, setZoneHealthDraft] = useState<ZoneHealthObservation>(() =>
    initialFocusZone
      ? getZoneHealth(project, initialFocusZone)
      : { activityArea: "unknown", puddleDepth: "unknown", puddleDuration: "unknown" },
  );
  const [zoneError, setZoneError] = useState("");

  const [parcelSheetOpen, setParcelSheetOpen] = useState(false);
  const [parcelInput, setParcelInput] = useState("200");
  const [parcelSource, setParcelSource] = useState("Luas lahan dari pengukuran / sertifikat pemilik.");
  const [parcelError, setParcelError] = useState("");

  const [rainSheetOpen, setRainSheetOpen] = useState(false);
  const [rainMode, setRainMode] = useState<"edit" | "new">("edit");
  const [rainName, setRainName] = useState("");
  const [rainMmInput, setRainMmInput] = useState("");
  const [rainBasis, setRainBasis] = useState<"assumption" | "reference" | "unknown">("assumption");
  const [rainSourceInput, setRainSourceInput] = useState("");
  const [rainError, setRainError] = useState("");
  const [setupParcelText, setSetupParcelText] = useState(() => {
    const existing = parcelAreaValue(project);
    return existing !== null ? String(existing) : "";
  });
  const [setupRainText, setSetupRainText] = useState(() => {
    const existing = rainDepthMm(project, scenario);
    return existing !== null ? String(existing) : "50";
  });
  const [setupError, setSetupError] = useState("");
  const [setupDismissed, setSetupDismissed] = useState(false);
  const [remainderModalOpen, setRemainderModalOpen] = useState(false);
  const [nudgeTarget, setNudgeTarget] = useState<"none" | "add-area" | "banner">("none");

  useEffect(() => {
    if (nudgeTarget === "none") return;
    const t = window.setTimeout(() => setNudgeTarget("none"), 1500);
    return () => window.clearTimeout(t);
  }, [nudgeTarget]);

  const baseline = useMemo(() => productionBaseline(project, scenario), [project, scenario]);
  const parcelArea = parcelAreaValue(project);
  const zoneTotal = totalZoneAreaValue(project);
  const uncoveredM2 =
    parcelArea !== null ? Math.max(0, Math.round((parcelArea - zoneTotal) * 1000) / 1000) : 0;
  const activeScenario = project.scenarios.find((s) => s.id === scenario);
  const activeRainMm = rainDepthMm(project, scenario);
  const needsInitialSetup = parcelArea === null || activeRainMm === null;
  const showInitialSetupModal = needsInitialSetup && !setupDismissed && !parcelSheetOpen && !rainSheetOpen && !zoneSheet.open;

  const handleCompleteInitialSetup = () => {
    try {
      let next = project;
      const areaVal = Number(setupParcelText.trim().replace(",", "."));
      if (!setupParcelText.trim() || !Number.isFinite(areaVal) || areaVal <= 0 || areaVal > 200) {
        setSetupError("Isi Luas Persil antara 1–200 m² terlebih dahulu.");
        return;
      }
      if (parcelArea === null || Math.abs(parcelArea - areaVal) > 1e-6) {
        next = upsertMobileParcelArea(
          next,
          areaVal,
          "Luas Persil dinyatakan pengguna pada pengaturan awal.",
          "USER_INPUT",
        );
      }

      const rainVal = Number(setupRainText.trim().replace(",", "."));
      if (!setupRainText.trim() || !Number.isFinite(rainVal) || rainVal < 0) {
        setSetupError("Pilih atau isi curah hujan uji (mis. 50 mm).");
        return;
      }
      if (activeRainMm === null || Math.abs(activeRainMm - rainVal) > 1e-6) {
        next = saveMobileRainScenario(
          next,
          scenario,
          `Hujan ${setupRainText.trim()} mm`,
          setupRainText.trim(),
          "assumption",
          "",
        );
      }
      setSetupError("");
      onUpdateProject(next, "Luas Persil & hujan uji tersimpan. Sekarang catat area hingga memenuhi Luas Persil.");
    } catch (err) {
      setSetupError(err instanceof Error ? err.message : "Data awal belum valid.");
    }
  };

  const handleQuickFillRemainder = (surface: Surface) => {
    try {
      const meta = SURFACE_META[surface];
      const added = saveMobileZone(project, null, {
        name: `Sisa Halaman (${meta.short})`,
        surface,
        areaMode: "direct",
        areaText: String(uncoveredM2),
        lengthText: "",
        widthText: "",
        parcelAreaText: String(parcelArea ?? uncoveredM2),
        coeffMode: "guide",
        coeffText: String(meta.guideC),
        coeffSource: `Perkiraan permukaan sisa oleh pengguna (${meta.guideSource})`,
      });
      onUpdateProject(added.project, `Sisa ${fmt(uncoveredM2)} m² dicatat sebagai ${meta.short}.`);
      setRemainderModalOpen(false);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : "Gagal mencatat sisa halaman.", "warning");
    }
  };

  const handleFitParcelToRecorded = () => {
    try {
      const next = upsertMobileParcelArea(
        project,
        zoneTotal,
        "Luas Persil disesuaikan pengguna ke total area yang tercatat.",
        "USER_INPUT",
      );
      onUpdateProject(next, `Luas Persil disesuaikan ke ${fmt(zoneTotal)} m².`);
      setRemainderModalOpen(false);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : "Gagal menyesuaikan Luas Persil.", "warning");
    }
  };

  const handleSiteNextClick = () => {
    if (parcelArea === null || activeRainMm === null) {
      setSetupDismissed(false);
      return;
    }
    if (project.zones.length === 0) {
      setNudgeTarget("add-area");
      onNotice(
        `Catat area dulu sampai memenuhi Luas Persil (${fmt(parcelArea)} m²) agar bisa lanjut.`,
        "warning",
      );
      return;
    }
    if (uncoveredM2 > 1e-6) {
      setRemainderModalOpen(true);
      return;
    }
    if (!baseline.ok) {
      setNudgeTarget("banner");
      onNotice(baseline.issues[0]?.message ?? "Lengkapi data area & hujan dulu.", "warning");
      return;
    }
    onNext();
  };

  const rainTotalM3 =
    parcelArea !== null && activeRainMm !== null ? (parcelArea * activeRainMm) / 1000 : null;
  const runoffM3 = baseline.ok ? baseline.value.runoffM3 : null;
  const runoffSharePct =
    runoffM3 !== null && rainTotalM3 !== null && rainTotalM3 > 0
      ? Math.min(100, (runoffM3 / rainTotalM3) * 100)
      : null;

  const zoneByIdBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    if (baseline.ok) {
      for (const z of baseline.value.zones) map.set(z.id, z.runoffM3);
    }
    return map;
  }, [baseline]);

  const openZoneModal = (zoneId: string | null, presetSurface?: Surface) => {
    if (!zoneId && parcelArea === null) {
      onNotice("Tentukan luas total halaman/lahan terlebih dahulu.", "info");
      openParcelModal();
      return;
    }
    const baseDraft = zoneToDraft(project, zoneId);
    if (!zoneId && presetSurface) {
      baseDraft.surface = presetSurface;
      baseDraft.name = SURFACE_META[presetSurface].short;
      baseDraft.coeffText = String(SURFACE_META[presetSurface].guideC);
      baseDraft.coeffSource = SURFACE_META[presetSurface].guideSource;
    }
    setZoneDraft(baseDraft);
    setZoneHealthDraft(
      zoneId
        ? getZoneHealth(project, zoneId)
        : { activityArea: "unknown", puddleDepth: "unknown", puddleDuration: "unknown" },
    );
    setZoneError("");
    setZoneSheet({ open: true, zoneId });
  };

  useEffect(() => {
    if (focusZoneId) onClearFocus?.();
  }, [focusZoneId, onClearFocus]);

  const openFillRemainingModal = (remainingM2: number) => {
    setZoneDraft({
      ...zoneToDraft(project, null),
      name: "Sisa Lahan",
      surface: "soil",
      areaMode: "direct",
      areaText: String(remainingM2),
      coeffMode: "guide",
      coeffText: String(SURFACE_META.soil.guideC),
      coeffSource: SURFACE_META.soil.guideSource,
    });
    setZoneHealthDraft({ activityArea: "unknown", puddleDepth: "unknown", puddleDuration: "unknown" });
    setZoneError("");
    setZoneSheet({ open: true, zoneId: null });
  };

  const openParcelModal = () => {
    setParcelInput(parcelArea !== null ? String(parcelArea) : "");
    setParcelSource(
      (project.parcel && project.parameters.find((p) => p.id === project.parcel!.area.id)?.source) ||
        "Luas lahan dari pemilik / pengukuran lapangan.",
    );
    setParcelError("");
    setParcelSheetOpen(true);
  };

  const openRainModal = (sid = scenario) => {
    const target = project.scenarios.find((s) => s.id === sid) ?? activeScenario;
    const read = target ? readInput(project, target.rainfall, target.id) : null;
    setRainMode("edit");
    setRainName(target?.name ?? "Hujan Uji");
    setRainMmInput(read?.text ?? "");
    setRainBasis(
      !read?.text
        ? "assumption"
        : read.evidence === "ASSUMPTION" || read.evidence === "DEMO"
          ? "assumption"
          : "reference",
    );
    setRainSourceInput(read?.source ?? "");
    setRainError("");
    setRainSheetOpen(true);
  };

  const handleSaveZone = () => {
    try {
      if (
        zoneSheet.zoneId &&
        JSON.stringify(zoneDraft) === JSON.stringify(zoneToDraft(project, zoneSheet.zoneId))
      ) {
        const nextWithHealth = setZoneHealth(project, zoneSheet.zoneId, zoneHealthDraft);
        onUpdateProject(nextWithHealth, "Catatan kondisi hujan & kesehatan diperbarui.");
        setZoneSheet({ open: false, zoneId: null });
        return;
      }
      const result = saveMobileZone(project, zoneSheet.zoneId, zoneDraft);
      const nextWithHealth = setZoneHealth(result.project, result.zoneId, zoneHealthDraft);
      onUpdateProject(nextWithHealth, zoneSheet.zoneId ? "Area diperbarui." : "Area ditambahkan.");
      setZoneSheet({ open: false, zoneId: null });
    } catch (err) {
      setZoneError(err instanceof Error ? err.message : "Data area belum dapat disimpan.");
    }
  };

  const handleDeleteZone = () => {
    if (!zoneSheet.zoneId) return;
    try {
      const next = deleteMobileZone(project, zoneSheet.zoneId);
      onUpdateProject(next, "Area dihapus.");
      setZoneSheet({ open: false, zoneId: null });
    } catch (err) {
      setZoneError(err instanceof Error ? err.message : "Area gagal dihapus.");
    }
  };

  const handleSaveParcel = () => {
    try {
      const areaVal = Number(parcelInput.replace(",", "."));
      const next = upsertMobileParcelArea(project, areaVal, parcelSource, "USER_INPUT");
      onUpdateProject(next, "Luas lahan diperbarui.");
      setParcelSheetOpen(false);
    } catch (err) {
      setParcelError(err instanceof Error ? err.message : "Luas lahan belum valid.");
    }
  };

  const handleSaveRain = () => {
    try {
      if (rainMode === "new") {
        const created = createMobileRainScenario(
          project,
          rainName || `Hujan ${rainMmInput || "?"} mm`,
          rainMmInput,
          rainBasis === "reference" ? "reference" : "assumption",
          rainSourceInput,
        );
        onUpdateProject(created.project, "Skenario hujan ditambahkan.");
        onSelectScenario(created.scenarioId);
      } else {
        const next = saveMobileRainScenario(
          project,
          scenario,
          rainName,
          rainMmInput,
          rainBasis,
          rainSourceInput,
        );
        onUpdateProject(next, "Data curah hujan diperbarui.");
      }
      setRainSheetOpen(false);
    } catch (err) {
      setRainError(err instanceof Error ? err.message : "Data hujan belum dapat disimpan.");
    }
  };

  const handleDeleteScenario = () => {
    try {
      const res = removeMobileRainScenario(project, scenario);
      onUpdateProject(res.project, "Skenario hujan dihapus.");
      onSelectScenario(res.nextScenarioId);
      setRainSheetOpen(false);
    } catch (err) {
      setRainError(err instanceof Error ? err.message : "Tidak dapat menghapus skenario.");
    }
  };

  const topZoneInsight = useMemo(() => {
    if (!baseline.ok || baseline.value.zones.length === 0 || baseline.value.runoffM3 <= 0) {
      return null;
    }
    const sorted = [...baseline.value.zones].sort((a, b) => b.runoffM3 - a.runoffM3);
    const leader = sorted[0];
    if (!leader) return null;
    const zoneObj = project.zones.find((z) => z.id === leader.id);
    const share = (leader.runoffM3 / baseline.value.runoffM3) * 100;
    return {
      name: zoneObj?.name ?? "Area persil",
      runoff: leader.runoffM3,
      share,
    };
  }, [baseline, project.zones]);

  const editingExistingZone = zoneSheet.zoneId
    ? project.zones.find((z) => z.id === zoneSheet.zoneId)
    : undefined;
  const areaEditable = !editingExistingZone || editingExistingZone.geometryContext === "schematic-area";

  const nextSiteStep =
    parcelArea === null
      ? {
          key: "parcel",
          step: "Langkah 1/3",
          title: "Isi luas total lahan dulu",
          cta: "Isi Luas",
          action: openParcelModal,
        }
      : project.zones.length === 0
        ? {
            key: "zone",
            step: "Langkah 2/3",
            title: "Catat minimal 1 area (atap/halaman)",
            cta: "+ Area",
            action: () => openZoneModal(null),
          }
        : activeRainMm === null
          ? {
              key: "rain",
              step: "Langkah 3/3",
              title: "Pilih hujan uji (mis. 50 mm)",
              cta: "Atur Hujan",
              action: () => openRainModal(scenario),
            }
          : !baseline.ok
            ? {
                key: "fix",
                step: "Perlu dilengkapi",
                title: baseline.issues[0]?.message ?? "Lengkapi data area & hujan",
                cta: "Lengkapi",
                action: () => openZoneModal(project.zones[0]?.id ?? null),
              }
            : null;

  return (
    <div className="tm-tab-pane">
      <section className="tm-pale-hero" aria-label="Ringkasan air hujan awal">
        <div className="tm-hero-top">
          <div>
            <div className="tm-hero-num-row">
              <strong>
                {runoffM3 !== null ? (
                  <>
                    <SlidingNumber value={fmt(runoffM3)} /> m³
                  </>
                ) : (
                  "Belum lengkap"
                )}
              </strong>
              {runoffSharePct !== null && (
                <span className="tm-badge is-amber">{pct(runoffSharePct)}% meluap</span>
              )}
            </div>
            <small className="tm-hero-sub">
              {runoffM3 !== null
                ? "Air meluap awal sebelum solusi"
                : !baseline.ok
                  ? baseline.issues[0]?.message ?? "Lengkapi area & hujan."
                  : "Isi luas lahan dan curah hujan."}
            </small>
          </div>
          {activeRainMm === null || project.scenarios.length <= 1 ? (
            <button
              type="button"
              className="tm-rain-pill"
              onClick={() => openRainModal(scenario)}
              aria-label="Ubah curah hujan aktif"
            >
              <CloudRain size={16} weight="duotone" aria-hidden="true" />
              <span>{activeRainMm !== null ? `${fmt(activeRainMm)} mm` : "Hujan?"}</span>
            </button>
          ) : (
            <AnimatedDropdown
              triggerLabel={`${fmt(activeRainMm)} mm`}
              triggerAriaLabel="Ubah curah hujan aktif"
              triggerIcon={<CloudRain size={16} weight="duotone" aria-hidden="true" />}
              options={[
                ...project.scenarios.map((s) => {
                  const mm = rainDepthMm(project, s.id);
                  return {
                    id: s.id,
                    label: mm !== null ? `${fmt(mm)} mm` : s.name,
                    sublabel: s.name,
                    active: s.id === scenario,
                    onSelect: () => onSelectScenario(s.id),
                  };
                }),
                {
                  id: "__edit_rain",
                  label: "Ubah / Tambah Skenario",
                  sublabel: "Atur kedalaman & sumber hujan",
                  dividerBefore: true,
                  onSelect: () => openRainModal(scenario),
                },
              ]}
            />
          )}
        </div>

        <div className="tm-parcel-strip-wrap">
          {project.zones.length > 0 ? (
            <div className="tm-surface-strip" aria-hidden="true">
              {project.zones.map((z) => {
                const area = parameterValue(project, z.area.id) ?? 0;
                const base = parcelArea && parcelArea > 0 ? parcelArea : Math.max(1, zoneTotal);
                const widthPct = Math.max(2, Math.min(100, (area / base) * 100));
                const meta = z.surface ? SURFACE_META[z.surface] : null;
                return (
                  <span
                    key={z.id}
                    style={{ width: `${widthPct}%`, backgroundColor: meta?.color ?? "#94A3B8" }}
                  />
                );
              })}
              {uncoveredM2 > 1e-6 && parcelArea && parcelArea > 0 && (
                <span
                  className="tm-strip-empty"
                  style={{ width: `${Math.min(100, (uncoveredM2 / parcelArea) * 100)}%` }}
                />
              )}
            </div>
          ) : (
            <div className="tm-stage-hint">
              Catat minimal satu bagian halaman (mis. atap atau teras) di bawah untuk menghitung air hujan.
            </div>
          )}
          <div className="tm-hero-meta-row">
            <span>
              Tercatat <b>{fmt(zoneTotal)} m²</b> dari {parcelArea !== null ? `${fmt(parcelArea)} m²` : "? m²"}
            </span>
          </div>
        </div>

        <div className="tm-fate-trio">
          <button
            type="button"
            className={`tm-fate-tile is-action${parcelArea === null ? " is-attention" : ""}`}
            onClick={openParcelModal}
            aria-label="Ubah luas persil"
          >
            <span className="tm-fate-head">
              <span>Luas Persil</span>
              <PencilSimple size={11} weight="bold" aria-hidden="true" />
            </span>
            <strong>{parcelArea !== null ? `${fmt(parcelArea)} m²` : "Isi luas"}</strong>
          </button>
          <button
            type="button"
            className={`tm-fate-tile is-action${activeRainMm === null ? " is-attention" : ""}`}
            onClick={() => openRainModal(scenario)}
            aria-label="Atur curah hujan uji"
          >
            <span className="tm-fate-head">
              <span>Air hujan turun</span>
              <PencilSimple size={11} weight="bold" aria-hidden="true" />
            </span>
            <strong>{rainTotalM3 !== null ? `${fmt(rainTotalM3)} m³` : "Atur hujan"}</strong>
          </button>
          <button
            type="button"
            className={`tm-fate-tile is-action${project.zones.length === 0 ? " is-attention" : ""}`}
            onClick={() => openZoneModal(null)}
            aria-label="Tambah bagian area lahan"
          >
            <span className="tm-fate-head">
              <span>Bagian area</span>
              <Plus size={11} weight="bold" aria-hidden="true" />
            </span>
            <strong>{project.zones.length} area</strong>
          </button>
        </div>
      </section>

      <div className="tm-sheet-pane">
        <AnimatePresence mode="popLayout">
          {nextSiteStep && (
            <m.div
              key={nextSiteStep.key}
              className={`tm-next-step-banner${nudgeTarget === "banner" || nudgeTarget === "add-area" ? " tm-nudge-highlight" : ""}`}
              role="status"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: MOBILE_EASE }}
            >
              <div className="tm-next-step-copy">
                <span className="tm-next-step-kicker">{nextSiteStep.step}</span>
                <strong>{nextSiteStep.title}</strong>
              </div>
              <m.button
                type="button"
                className="tm-next-step-btn"
                whileTap={{ scale: 0.95 }}
                onClick={nextSiteStep.action}
              >
                {nextSiteStep.cta}
              </m.button>
            </m.div>
          )}
        </AnimatePresence>

        <div className="tm-toolbar">
          <div className="tm-underline-tabs" role="tablist" aria-label="Tampilan area">
            <button
              type="button"
              role="tab"
              aria-selected={subView === "list"}
              onClick={() => setSubView("list")}
            >
              Daftar ({project.zones.length})
              {subView === "list" && <TabUnderline layoutId="site-subview-line" />}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subView === "map"}
              onClick={() => setSubView("map")}
            >
              Proporsi
              {subView === "map" && <TabUnderline layoutId="site-subview-line" />}
            </button>
          </div>

          <button
            type="button"
            className={`tm-mini-primary${nudgeTarget === "add-area" ? " tm-nudge-highlight" : ""}`}
            onClick={() => openZoneModal(null)}
          >
            <Plus size={14} weight="bold" aria-hidden="true" />
            <span>Area</span>
          </button>
        </div>

        {project.zones.length > 0 && uncoveredM2 > 1e-6 && (
          <div className="tm-coverage-bar" role="status">
            <span>Sisa <b>{fmt(uncoveredM2)} m²</b></span>
            <div className="tm-coverage-actions">
              <button type="button" onClick={() => openFillRemainingModal(uncoveredM2)}>
                + Isi Sisa {fmt(uncoveredM2)} m²
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    const next = upsertMobileParcelArea(
                      project,
                      zoneTotal,
                      "Luas persil disesuaikan pengguna ke total area yang dimodelkan.",
                      "USER_INPUT",
                    );
                    onUpdateProject(next, `Luas persil dipaskan ke ${fmt(zoneTotal)} m².`);
                  } catch (err) {
                    onNotice(err instanceof Error ? err.message : "Gagal menyesuaikan persil.", "warning");
                  }
                }}
              >
                Pas-kan {fmt(zoneTotal)} m²
              </button>
            </div>
          </div>
        )}

        {subView === "list" ? (
          <div className="tm-scroll-area" aria-label="Daftar area permukaan">
            {project.zones.length === 0 ? (
              <div className="tm-blank-guide">
                <div className="tm-blank-head">
                  <strong>Pilih jenis permukaan untuk mulai</strong>
                  <small>Ketuk salah satu atau tekan tombol Tambah Area.</small>
                </div>
                <div className="tm-template-grid">
                  {(["roof", "paved", "vegetation", "soil"] as const).map((surfKey) => {
                    const m = SURFACE_META[surfKey];
                    return (
                      <button
                        key={surfKey}
                        type="button"
                        className="tm-template-tile"
                        onClick={() => openZoneModal(null, surfKey)}
                      >
                        <span
                          className="tm-zone-icon"
                          style={{ backgroundColor: m.soft, color: m.color }}
                        >
                          <SurfaceIcon surface={surfKey} size={20} />
                        </span>
                        <div>
                          <strong>{m.label}</strong>
                          <small>{m.materialExample}</small>
                        </div>
                      </button>
                    );
                  })}
                </div>
                <button type="button" className="tm-btn-pale tm-btn-block" onClick={() => openZoneModal(null)}>
                  <Plus size={15} weight="bold" aria-hidden="true" />
                  <span>Tambah Area Lainnya</span>
                </button>
                <div className="tm-insight-card">
                  <span className="tm-insight-ico">
                    <Info size={19} weight="duotone" aria-hidden="true" />
                  </span>
                  <div className="tm-row-main">
                    <strong>Tips ukur cepat</strong>
                    <small>Belum tahu m² persil? Pilih mode P × L saat mengisi area agar luas dihitung otomatis.</small>
                  </div>
                </div>
              </div>
            ) : (
              <div className="tm-pane-stack">
                <div className="tm-list-group">
                  {project.zones.map((z) => {
                    const surface = z.surface;
                    const meta = surface ? SURFACE_META[surface] : null;
                    const area = parameterValue(project, z.area.id);
                    const coeffParam = project.parameters.find((p) => p.id === z.coefficient.id);
                    const coeffVal = coeffParam?.value ?? null;
                    const zoneRunoff = zoneByIdBreakdown.get(z.id);
                    const zoneObs = getZoneHealth(project, z.id);
                    const isZonePonding =
                      zoneObs.puddleDepth === "ankle" ||
                      zoneObs.puddleDepth === "calf" ||
                      zoneObs.puddleDuration === "over_24h";
                    const previewZoneRunoff =
                      zoneRunoff === undefined && area !== null && coeffVal !== null && activeRainMm !== null
                        ? (area * coeffVal * activeRainMm) / 1000
                        : null;

                    return (
                      <button
                        key={z.id}
                        type="button"
                        className="tm-zone-row"
                        onClick={() => openZoneModal(z.id)}
                      >
                        <span
                          className="tm-zone-icon"
                          style={{
                            backgroundColor: meta?.soft ?? "#EFF6FC",
                            color: meta?.color ?? "#476582",
                          }}
                        >
                          <SurfaceIcon surface={surface} size={20} />
                        </span>
                        <div className="tm-zone-info">
                          <strong>{z.name}</strong>
                          <div className="tm-row-chips">
                            <span className="tm-micro-tag">{meta?.short ?? "Permukaan?"}</span>
                            <span>{area !== null ? `${fmt(area)} m²` : "? m²"}</span>
                            {isZonePonding ? (
                              <span className="tm-mini-tag is-warn">Rawan genang</span>
                            ) : zoneObs.activityArea === "yes" ? (
                              <span className="tm-mini-tag">Area aktivitas</span>
                            ) : null}
                          </div>
                        </div>
                        <div className="tm-zone-right">
                          {coeffVal === null || !surface ? (
                            <span className="tm-badge is-warn">Lengkapi</span>
                          ) : zoneRunoff !== undefined ? (
                            <b>{fmt(zoneRunoff)} m³</b>
                          ) : previewZoneRunoff !== null ? (
                            <b>~{fmt(previewZoneRunoff)} m³</b>
                          ) : (
                            <span className="tm-badge is-neutral">Hujan?</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {topZoneInsight && (
                  <div className="tm-insight-card">
                    <span className="tm-insight-ico">
                      <ChartBar size={19} weight="duotone" aria-hidden="true" />
                    </span>
                    <div className="tm-row-main">
                      <strong>Penyumbang terbesar: {topZoneInsight.name}</strong>
                      <small>{pct(topZoneInsight.share)}% dari luapan awal ({fmt(topZoneInsight.runoff)} m³)</small>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="tm-prop-card" aria-label="Diagram proporsi luas area">
            {project.zones.length === 0 ? (
              <div className="tm-empty-box">
                <strong>Belum ada pembagian area</strong>
                <p>Tambahkan area terlebih dahulu untuk melihat proporsi luas permukaan lahan.</p>
              </div>
            ) : (
              (() => {
                const denom = Math.max(zoneTotal, parcelArea ?? 0, 0.001);
                const sortedZones = [...project.zones].sort((a, b) => {
                  const aVal = parameterValue(project, a.area.id) ?? 0;
                  const bVal = parameterValue(project, b.area.id) ?? 0;
                  return bVal - aVal;
                });
                return (
                  <div className="tm-scroll-area tm-prop-scroll">
                    <div className="tm-prop-head">
                      <div>
                        <strong>Diagram Proporsi Lahan</strong>
                        <small>Dari angka m² yang diisi (bukan posisi denah fisik).</small>
                      </div>
                      {parcelArea !== null && <span className="tm-prop-total">{fmt(parcelArea)} m²</span>}
                    </div>

                    <div className="tm-prop-bar" aria-label="Perbandingan porsi luas permukaan">
                      {sortedZones.map((z) => {
                        const area = parameterValue(project, z.area.id) ?? 0;
                        const meta = z.surface ? SURFACE_META[z.surface] : null;
                        const widthPct = Math.max(0, (area / denom) * 100);
                        if (widthPct <= 0) return null;
                        return (
                          <span
                            key={z.id}
                            className="tm-prop-seg"
                            style={{ width: `${widthPct}%`, backgroundColor: meta?.color ?? "#64748B" }}
                            title={`${z.name}: ${fmt(area)} m²`}
                          />
                        );
                      })}
                      {uncoveredM2 > 1e-6 && (
                        <span
                          className="tm-prop-seg is-empty"
                          style={{ width: `${Math.max(0, (uncoveredM2 / denom) * 100)}%` }}
                          title={`Belum tercatat: ${fmt(uncoveredM2)} m²`}
                        />
                      )}
                    </div>

                    <div className="tm-prop-list">
                      {sortedZones.map((z) => {
                        const meta = z.surface ? SURFACE_META[z.surface] : null;
                        const area = parameterValue(project, z.area.id);
                        const sharePct = area !== null && denom > 0 ? (area / denom) * 100 : null;
                        const zRunoff = zoneByIdBreakdown.get(z.id);
                        const obs = getZoneHealth(project, z.id);
                        const isPonding =
                          obs.puddleDepth === "ankle" ||
                          obs.puddleDepth === "calf" ||
                          obs.puddleDuration === "over_24h";
                        const isActivity = obs.activityArea === "yes";

                        return (
                          <button
                            key={z.id}
                            type="button"
                            className="tm-prop-row"
                            onClick={() => openZoneModal(z.id)}
                          >
                            <div className="tm-prop-row-top">
                              <span
                                className="tm-zone-icon is-sm"
                                style={{
                                  backgroundColor: meta?.soft ?? "#EFF6FC",
                                  color: meta?.color ?? "#476582",
                                }}
                              >
                                <SurfaceIcon surface={z.surface} size={16} />
                              </span>
                              <span className="tm-prop-name">
                                <strong>{z.name}</strong>
                                {isPonding && (
                                  <span className="tm-prop-flag is-danger" title="Rawan genangan">
                                    !
                                  </span>
                                )}
                                {isActivity && (
                                  <span className="tm-prop-flag is-activity" title="Area aktivitas" />
                                )}
                              </span>
                              <span className="tm-prop-metric">
                                <b>{area !== null ? `${fmt(area)} m²` : "?"}</b>
                                {sharePct !== null && <small>{pct(sharePct)}%</small>}
                              </span>
                            </div>

                            <div className="tm-prop-track" aria-hidden="true">
                              <span
                                className="tm-prop-fill"
                                style={{
                                  width: `${Math.min(100, sharePct ?? 0)}%`,
                                  backgroundColor: meta?.color ?? "#0E7490",
                                }}
                              />
                            </div>

                            <div className="tm-prop-row-meta">
                              <span>{meta?.short ?? "Permukaan?"}</span>
                              <span>
                                {zRunoff !== undefined ? `${fmt(zRunoff)} m³ luapan` : "Ketuk untuk lengkapi"}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="tm-map-risk-legend">
                      <div className="tm-risk-swatches">
                        <span>
                          <i className="tm-risk-swatch is-danger" aria-hidden="true" />
                          Rawan genangan
                        </span>
                        <span>
                          <i className="tm-risk-swatch is-activity" aria-hidden="true" />
                          Area aktivitas
                        </span>
                      </div>
                      <small className="tm-prop-note">
                        Ketuk baris area untuk mengubah ukuran atau mencatat kondisi genangan.
                      </small>
                    </div>
                  </div>
                );
              })()
            )}
          </div>
        )}

        <div className="tm-docked-cta">
          <button
            type="button"
            className="tm-btn-primary tm-btn-block"
            onClick={handleSiteNextClick}
          >
            <span>Atur Solusi</span>
          </button>
        </div>
      </div>

      {showInitialSetupModal && (
        <MobileCenterModal
          kicker="Langkah Wajib 1 · Persil & Hujan"
          title="Tentukan Luas Persil & Hujan Uji"
          subtitle="Isi Luas Persil dan curah hujan uji dulu agar perhitungan akurat. Bisa diubah kapan saja nanti."
          dismissible={false}
          footer={
            <button
              type="button"
              className="tm-btn-primary tm-btn-block"
              onClick={handleCompleteInitialSetup}
            >
              Simpan &amp; Lanjutkan
            </button>
          }
        >
          <div className="tm-form-stack">
            <div className="tm-field-group">
              <label className="tm-label" htmlFor="tm-setup-parcel">Luas Persil (m²)</label>
              <div className="tm-unit-input">
                <input
                  id="tm-setup-parcel"
                  type="number"
                  step="0.5"
                  min="1"
                  max="200"
                  placeholder="Mis. 100"
                  value={setupParcelText}
                  onChange={(e) => setSetupParcelText(e.target.value)}
                />
                <span>m²</span>
              </div>
              <div className="tm-chip-wrap">
                {[50, 100, 150, 200].map((v) => (
                  <button
                    key={v}
                    type="button"
                    className="tm-filter-chip"
                    aria-pressed={setupParcelText === String(v)}
                    onClick={() => setSetupParcelText(String(v))}
                  >
                    {v} m²
                  </button>
                ))}
              </div>
            </div>

            <div className="tm-field-group">
              <label className="tm-label" htmlFor="tm-setup-rain">Curah Hujan Uji (mm)</label>
              <div className="tm-preset-grid">
                {RAIN_PRESETS.map((preset) => (
                  <button
                    key={preset.mm}
                    type="button"
                    className="tm-preset-card"
                    aria-pressed={setupRainText === String(preset.mm)}
                    onClick={() => setSetupRainText(String(preset.mm))}
                  >
                    <strong>{preset.label}</strong>
                    <small>{preset.tag}</small>
                  </button>
                ))}
              </div>
              <div className="tm-unit-input">
                <input
                  id="tm-setup-rain"
                  type="number"
                  step="1"
                  min="0"
                  placeholder="50"
                  value={setupRainText}
                  onChange={(e) => setSetupRainText(e.target.value)}
                />
                <span>mm</span>
              </div>
            </div>

            {setupError && <p className="tm-error-msg" role="alert">{setupError}</p>}
          </div>
        </MobileCenterModal>
      )}

      {remainderModalOpen && uncoveredM2 > 1e-6 && (
        <MobileCenterModal
          kicker="Area Belum Memenuhi Luas Persil"
          title="Total area harus sesuai Luas Persil"
          subtitle={`Total area tercatat baru ${fmt(zoneTotal)} m² dari Luas Persil ${fmt(parcelArea ?? 0)} m² (kurang ${fmt(uncoveredM2)} m²). Luas area yang dicatat harus memenuhi Luas Persil sebelumnya agar bisa lanjut.`}
          onClose={() => setRemainderModalOpen(false)}
          footer={
            <button
              type="button"
              className="tm-btn-pale tm-btn-block"
              onClick={handleFitParcelToRecorded}
            >
              Sesuaikan Luas Persil ke {fmt(zoneTotal)} m²
            </button>
          }
        >
          <div className="tm-form-stack">
            <div className="tm-field-group">
              <span className="tm-label">Opsi 1 · Catat sisa {fmt(uncoveredM2)} m² sebagai perkiraan:</span>
              <div className="tm-chip-wrap">
                {(["soil", "vegetation", "paved", "porous"] as const).map((surf) => (
                  <button
                    key={surf}
                    type="button"
                    className="tm-filter-chip"
                    onClick={() => handleQuickFillRemainder(surf)}
                  >
                    <span>{SURFACE_META[surf].short}</span>
                  </button>
                ))}
              </div>
              <small className="tm-helper-note">
                Atau tutup peringatan ini lalu lengkapi sisa {fmt(uncoveredM2)} m² secara manual lewat + Area.
              </small>
            </div>
          </div>
        </MobileCenterModal>
      )}

      {zoneSheet.open && (
        <MobileSheet
          title={zoneSheet.zoneId ? "Ubah Data Area" : "Tambah Area Lahan"}
          subtitle="Setiap permukaan menentukan seberapa banyak air hujan yang meluap."
          onClose={() => setZoneSheet({ open: false, zoneId: null })}
          footer={
            <div className="tm-sheet-actions">
              {zoneSheet.zoneId && (
                <button type="button" className="tm-btn-danger" onClick={handleDeleteZone}>
                  <Trash size={16} weight="duotone" aria-hidden="true" />
                  <span>Hapus</span>
                </button>
              )}
              <button type="button" className="tm-btn-primary tm-flex-1" onClick={handleSaveZone}>
                <span>{zoneSheet.zoneId ? "Simpan Perubahan" : "Tambahkan Area"}</span>
              </button>
            </div>
          }
        >
          <div className="tm-form-stack">
            <div className="tm-field-group">
              <label className="tm-label" htmlFor="tm-zone-name">Nama Area</label>
              <input
                id="tm-zone-name"
                value={zoneDraft.name}
                onChange={(e) => setZoneDraft({ ...zoneDraft, name: e.target.value })}
                placeholder="Mis. Atap Utama, Teras Depan"
                maxLength={100}
              />
            </div>

            <div className="tm-field-group">
              <div className="tm-label-row">
                <span className="tm-label">Ukuran Area</span>
                {areaEditable && (
                  <div className="tm-seg tm-seg-mini">
                    <button
                      type="button"
                      aria-pressed={zoneDraft.areaMode === "direct"}
                      onClick={() => setZoneDraft({ ...zoneDraft, areaMode: "direct" })}
                    >
                      Luas m²
                    </button>
                    <button
                      type="button"
                      aria-pressed={zoneDraft.areaMode === "rect"}
                      onClick={() => setZoneDraft({ ...zoneDraft, areaMode: "rect" })}
                    >
                      P × L
                    </button>
                  </div>
                )}
              </div>

              {!areaEditable ? (
                <div className="tm-readonly-pill">
                  <span><b>{zoneDraft.areaText || "?"} m²</b> dihitung dari geometri peta</span>
                </div>
              ) : zoneDraft.areaMode === "direct" ? (
                <div className="tm-unit-input">
                  <input
                    aria-label="Luas area m²"
                    type="number"
                    step="0.1"
                    min="0.1"
                    max="200"
                    value={zoneDraft.areaText}
                    onChange={(e) => setZoneDraft({ ...zoneDraft, areaText: e.target.value })}
                    placeholder="Mis. 48"
                  />
                  <span>m²</span>
                </div>
              ) : (
                <div className="tm-pair-inputs">
                  <div className="tm-unit-input">
                    <input
                      aria-label="Panjang meter"
                      type="number"
                      step="0.1"
                      min="0.1"
                      value={zoneDraft.lengthText}
                      onChange={(e) => setZoneDraft({ ...zoneDraft, lengthText: e.target.value })}
                      placeholder="Panjang"
                    />
                    <span>m</span>
                  </div>
                  <div className="tm-unit-input">
                    <input
                      aria-label="Lebar meter"
                      type="number"
                      step="0.1"
                      min="0.1"
                      value={zoneDraft.widthText}
                      onChange={(e) => setZoneDraft({ ...zoneDraft, widthText: e.target.value })}
                      placeholder="Lebar"
                    />
                    <span>m</span>
                  </div>
                </div>
              )}
            </div>

            <div className="tm-field-group">
              <span className="tm-label">Jenis Permukaan</span>
              <div className="tm-surface-grid">
                {SURFACES_ORDER.map((key) => {
                  const m = SURFACE_META[key];
                  const selected = zoneDraft.surface === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      className={`tm-surface-tile${selected ? " is-selected" : ""}`}
                      onClick={() =>
                        setZoneDraft({
                          ...zoneDraft,
                          surface: key,
                          coeffText:
                            zoneDraft.coeffMode === "guide"
                              ? String(m.guideC)
                              : zoneDraft.coeffText,
                        })
                      }
                    >
                      <span style={{ color: m.color }}>
                        <SurfaceIcon surface={key} size={17} />
                      </span>
                      <strong>{m.short}</strong>
                    </button>
                  );
                })}
              </div>
              <small className="tm-helper-note">
                Daya serap air dihitung otomatis dari bahan yang dipilih—tidak perlu menebak angka.
              </small>
            </div>

            <details className="tm-details-box">
              <summary>Kondisi Genangan &amp; Jentik (Opsional)</summary>
              <div className="tm-details-body">
                <div className="tm-field-group">
                  <span className="tm-label">Sering dilewati atau dipakai main anak?</span>
                  <div className="tm-choice-pills">
                    {(
                      [
                        { v: "yes", label: "Ya" },
                        { v: "no", label: "Tidak" },
                        { v: "unknown", label: "Belum tahu" },
                      ] as Array<{ v: TriState; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.v}
                        type="button"
                        aria-pressed={zoneHealthDraft.activityArea === opt.v}
                        onClick={() =>
                          setZoneHealthDraft({ ...zoneHealthDraft, activityArea: opt.v })
                        }
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="tm-field-group">
                  <span className="tm-label">Tinggi genangan saat hujan (patokan kaki)</span>
                  <div className="tm-choice-pills">
                    {(
                      [
                        { v: "none", label: "Tidak ada" },
                        { v: "sandal", label: "Tipis (sandal)" },
                        { v: "ankle", label: "Semata kaki" },
                        { v: "calf", label: "Betis+" },
                      ] as Array<{ v: PuddleDepth; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.v}
                        type="button"
                        aria-pressed={zoneHealthDraft.puddleDepth === opt.v}
                        onClick={() =>
                          setZoneHealthDraft({
                            ...zoneHealthDraft,
                            puddleDepth: zoneHealthDraft.puddleDepth === opt.v ? "unknown" : opt.v,
                          })
                        }
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="tm-field-group">
                  <span className="tm-label">Berapa lama surut setelah hujan reda?</span>
                  <div className="tm-choice-pills">
                    {(
                      [
                        { v: "under_1h", label: "< 1 jam" },
                        { v: "hours", label: "Beberapa jam" },
                        { v: "over_24h", label: "Sampai besok" },
                      ] as Array<{ v: PuddleDuration; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.v}
                        type="button"
                        aria-pressed={zoneHealthDraft.puddleDuration === opt.v}
                        onClick={() =>
                          setZoneHealthDraft({
                            ...zoneHealthDraft,
                            puddleDuration:
                              zoneHealthDraft.puddleDuration === opt.v ? "unknown" : opt.v,
                          })
                        }
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </details>

            <details className="tm-details-box">
              <summary>
                Pengaturan lanjutan: Koefisien (
                {zoneDraft.coeffMode === "unknown"
                  ? "Belum tahu"
                  : fmt(Number(zoneDraft.coeffText || SURFACE_META[zoneDraft.surface].guideC))}
                )
              </summary>
              <div className="tm-details-body">
                <div className="tm-field-group">
                  <span className="tm-label">Koefisien Limpasan (C) — Seberapa Licin Permukaan?</span>
                  <div className="tm-choice-pills">
                    <button
                      type="button"
                      aria-pressed={zoneDraft.coeffMode === "guide"}
                      onClick={() =>
                        setZoneDraft({
                          ...zoneDraft,
                          coeffMode: "guide",
                          coeffText: String(SURFACE_META[zoneDraft.surface].guideC),
                          coeffSource: SURFACE_META[zoneDraft.surface].guideSource,
                        })
                      }
                    >
                      Patokan SNI ({fmt(SURFACE_META[zoneDraft.surface].guideC)})
                    </button>
                    <button
                      type="button"
                      aria-pressed={zoneDraft.coeffMode === "custom"}
                      onClick={() => setZoneDraft({ ...zoneDraft, coeffMode: "custom" })}
                    >
                      Angka Sendiri
                    </button>
                    <button
                      type="button"
                      aria-pressed={zoneDraft.coeffMode === "unknown"}
                      onClick={() => setZoneDraft({ ...zoneDraft, coeffMode: "unknown" })}
                    >
                      Belum Tahu
                    </button>
                  </div>

                  {zoneDraft.coeffMode === "guide" && (
                    <p className="tm-helper-note">
                      Ditandai sebagai <strong>Asumsi Standar</strong> ({SURFACE_META[zoneDraft.surface].range}). Tidak diklaim sebagai uji laboratorium.
                    </p>
                  )}
                  {zoneDraft.coeffMode === "unknown" && (
                    <p className="tm-helper-note is-warn">
                      Disimpan sebagai <strong>Belum Diketahui (UNKNOWN)</strong> — TIRTA tidak akan menebak angka secara diam-diam.
                    </p>
                  )}
                  {zoneDraft.coeffMode === "custom" && (
                    <div className="tm-custom-coeff">
                      <input
                        aria-label="Nilai koefisien C"
                        type="number"
                        step="0.01"
                        min="0"
                        max="1"
                        value={zoneDraft.coeffText}
                        onChange={(e) => setZoneDraft({ ...zoneDraft, coeffText: e.target.value })}
                        placeholder="0.00 – 1.00"
                      />
                      <input
                        aria-label="Sumber koefisien"
                        value={zoneDraft.coeffSource}
                        onChange={(e) => setZoneDraft({ ...zoneDraft, coeffSource: e.target.value })}
                        placeholder="Sumber (mis. Uji lapangan / spesifikasi bahan)"
                      />
                    </div>
                  )}
                </div>
              </div>
            </details>

            {zoneError && <p className="tm-error-msg" role="alert">{zoneError}</p>}
          </div>
        </MobileSheet>
      )}

      {parcelSheetOpen && (
        <MobileSheet
          title="Luas Persil"
          subtitle="Skala rumah/bangunan kecil hingga 200 m²."
          onClose={() => setParcelSheetOpen(false)}
          footer={
            <button type="button" className="tm-btn-primary tm-btn-block" onClick={handleSaveParcel}>
              Simpan Luas Persil
            </button>
          }
        >
          <div className="tm-form-stack">
            <div className="tm-field-group">
              <label className="tm-label" htmlFor="tm-parcel-m2">Luas Persil (m²)</label>
              <div className="tm-unit-input">
                <input
                  id="tm-parcel-m2"
                  type="number"
                  step="0.5"
                  min={Math.max(1, zoneTotal)}
                  max="200"
                  placeholder="Mis. 100"
                  value={parcelInput}
                  onChange={(e) => setParcelInput(e.target.value)}
                />
                <span>m²</span>
              </div>
              <div className="tm-chip-wrap">
                {[50, 100, 150, 200]
                  .filter((v) => v >= zoneTotal)
                  .map((v) => (
                    <button
                      key={v}
                      type="button"
                      className="tm-filter-chip"
                      onClick={() => setParcelInput(String(v))}
                    >
                      {v} m²
                    </button>
                  ))}
              </div>
              <small className="tm-helper-note">Total area terpakai saat ini: {fmt(zoneTotal)} m².</small>
            </div>
            <details className="tm-details-box">
              <summary>Catatan Sumber Ukuran (Opsional)</summary>
              <div className="tm-details-body">
                <div className="tm-field-group">
                  <label className="tm-label" htmlFor="tm-parcel-source">Dasar Ukuran</label>
                  <input
                    id="tm-parcel-source"
                    value={parcelSource}
                    onChange={(e) => setParcelSource(e.target.value)}
                  />
                </div>
              </div>
            </details>
            {parcelError && <p className="tm-error-msg" role="alert">{parcelError}</p>}
          </div>
        </MobileSheet>
      )}

      {rainSheetOpen && (
        <MobileSheet
          title="Curah Hujan Uji"
          subtitle="Uji halaman terhadap hujan harian sedang, lebat, atau data BMKG."
          onClose={() => setRainSheetOpen(false)}
          footer={
            <div className="tm-sheet-actions">
              {rainMode === "edit" && project.scenarios.length > 1 && (
                <button type="button" className="tm-btn-danger" onClick={handleDeleteScenario}>
                  <Trash size={16} weight="duotone" aria-hidden="true" />
                  <span>Hapus</span>
                </button>
              )}
              <button type="button" className="tm-btn-primary tm-flex-1" onClick={handleSaveRain}>
                <span>{rainMode === "new" ? "Simpan Skenario Baru" : "Terapkan Curah Hujan"}</span>
              </button>
            </div>
          }
        >
          <div className="tm-form-stack">
            <div className="tm-scenario-pills">
              {project.scenarios.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={rainMode === "edit" && s.id === scenario}
                  onClick={() => {
                    onSelectScenario(s.id);
                    openRainModal(s.id);
                  }}
                >
                  {s.name}
                </button>
              ))}
              <button
                type="button"
                className="is-add"
                aria-pressed={rainMode === "new"}
                onClick={() => {
                  setRainMode("new");
                  setRainName(`Hujan ${project.scenarios.length + 1}`);
                  setRainMmInput("75");
                  setRainBasis("assumption");
                  setRainSourceInput("");
                  setRainError("");
                }}
              >
                + Baru
              </button>
            </div>

            <div className="tm-field-group">
              <span className="tm-label">Patokan Cepat BMKG</span>
              <div className="tm-preset-grid">
                {RAIN_PRESETS.map((p) => (
                  <button
                    key={p.mm}
                    type="button"
                    aria-pressed={Number(rainMmInput) === p.mm}
                    onClick={() => {
                      setRainMmInput(String(p.mm));
                      if (rainMode === "new" || rainName.startsWith("Hujan")) {
                        setRainName(`Hujan ${p.mm} mm`);
                      }
                    }}
                  >
                    <strong>{p.label}</strong>
                    <small>{p.tag}</small>
                  </button>
                ))}
              </div>
            </div>

            <div className="tm-field-group">
              <label className="tm-label" htmlFor="tm-rain-mm">Tinggi Hujan (mm/kejadian)</label>
              <div className="tm-unit-input">
                <input
                  id="tm-rain-mm"
                  type="number"
                  step="0.1"
                  min="0"
                  value={rainMmInput}
                  onChange={(e) => setRainMmInput(e.target.value)}
                  placeholder="Kosongkan jika belum tahu"
                />
                <span>mm</span>
              </div>
              {rainMmInput.trim() && Number.isFinite(Number(rainMmInput)) && Number(rainMmInput) >= 0 && (
                <small className="tm-helper-note">Kategori: {rainBmkgClass(Number(rainMmInput))}</small>
              )}
            </div>

            <details className="tm-details-box">
              <summary>Pengaturan Lanjutan (Nama &amp; Dasar Data)</summary>
              <div className="tm-details-body">
                <div className="tm-field-group">
                  <label className="tm-label" htmlFor="tm-rain-name">Nama Skenario</label>
                  <input
                    id="tm-rain-name"
                    value={rainName}
                    onChange={(e) => setRainName(e.target.value)}
                    placeholder="Mis. Hujan 50 mm"
                  />
                </div>

                <div className="tm-field-group">
                  <span className="tm-label">Dasar Angka Hujan</span>
                  <div className="tm-choice-pills">
                    <button
                      type="button"
                      aria-pressed={rainBasis === "assumption"}
                      onClick={() => setRainBasis("assumption")}
                    >
                      Skenario Uji (Asumsi)
                    </button>
                    <button
                      type="button"
                      aria-pressed={rainBasis === "reference"}
                      onClick={() => setRainBasis("reference")}
                    >
                      Data Stasiun / BMKG
                    </button>
                    <button
                      type="button"
                      aria-pressed={rainBasis === "unknown"}
                      onClick={() => setRainBasis("unknown")}
                    >
                      Kosongkan
                    </button>
                  </div>
                  {rainBasis !== "unknown" && (
                    <input
                      aria-label="Sumber atau catatan hujan"
                      value={rainSourceInput}
                      onChange={(e) => setRainSourceInput(e.target.value)}
                      placeholder={
                        rainBasis === "reference"
                          ? "Wajib diisi, mis. BMKG Stasiun Kemayoran"
                          : "Opsional: catatan uji perencanaan"
                      }
                    />
                  )}
                </div>
              </div>
            </details>
            {rainError && <p className="tm-error-msg" role="alert">{rainError}</p>}
          </div>
        </MobileSheet>
      )}
    </div>
  );
}
