import { useEffect, useMemo, useState } from "react";
import { CheckCircle, Copy, SlidersHorizontal, Trash } from "@phosphor-icons/react";
import type { ProjectV2 } from "../../domain/projectV2";
import type { ComponentVariant } from "../../domain/intervention-contract";
import {
  getComponentHealth,
  setComponentHealth,
  type ComponentHealthSafety,
  type TriState,
} from "../../domain/environmentalHealth";
import { savePlanningLimits } from "../../domain/planningWorkspace";
import { addTreatment, bioporiInstallationAllowed } from "../../domain/treatmentDesign";
import { deleteTreatment } from "../../domain/treatmentEditing";
import { duplicateTreatment } from "../../domain/treatmentLifecycle";
import { assessIntervention } from "../../domain/feasibility";
import { emptyInterventionEvidence, type Connection } from "../../domain/scientificContract";
import {
  alternativeSearch,
  componentEditorValues,
  evaluate,
  fmt,
  limitsFromProject,
  money,
  pct,
  setActiveComponents,
} from "../shared/productionBridge";
import { SolutionIcon } from "./mobileIcons";
import { AnimatePresence, MOBILE_EASE, SlidingNumber, m } from "./mobileMotion";
import { MobileCenterModal, MobileSheet } from "./MobileSheet";
import {
  isBiopori,
  parcelAreaValue,
  saveMobileTreatment,
  SOLUTION_TYPES,
  solutionKindLabel,
  type MobileTreatmentDraft,
} from "./mobileHelpers";

function componentToDraft(project: ProjectV2, componentId: string, scenarioId: string): MobileTreatmentDraft {
  const c = project.components.find((item) => item.id === componentId)!;
  const values = componentEditorValues(project, componentId, scenarioId);
  const evidence = project.science?.interventions[componentId] ?? emptyInterventionEvidence();
  const basis = evidence.performance[scenarioId];
  const conn = project.science?.connections.find((link) => link.candidateId === componentId);

  const hasCapacity = Boolean(values?.capacity.text?.trim());
  const basisMode: MobileTreatmentDraft["basisMode"] = !hasCapacity
    ? "estimate"
    : basis?.origin === "measured" || values?.capacity.evidence === "MEASURED"
      ? "measured"
      : "estimate";

  const overflow =
    evidence.overflow.kind === "zone"
      ? `zone:${evidence.overflow.id}`
      : evidence.overflow.kind === "intervention"
        ? `intervention:${evidence.overflow.id}`
        : evidence.overflow.kind;

  return {
    name: c.name,
    targets: [...c.targets],
    installationZoneId: c.treatment?.installationZoneId ?? "",
    capacityText: values?.capacity.text ?? "",
    costText: values?.cost.text ?? "",
    areaText: values?.area.text ?? "",
    basisMode,
    sourceText: values?.capacity.source || basis?.source || "",
    applyAllScenarios: true,
    sharedSourceMode: c.treatment?.sharedSourceMode ?? "unresolved",
    allocationNote: c.treatment?.allocationNote ?? "",
    via: conn?.via ?? "unknown",
    overflow,
    waterUse: c.family === "storage" ? c.waterUse ?? "unknown" : "unknown",
    maintenance: evidence.maintenance ?? "",
  };
}

export function MobileSolutionsTab({
  project,
  scenario,
  draftIds,
  focusComponentId,
  onClearFocus,
  onUpdateProject,
  onNotice,
  onNext,
}: {
  project: ProjectV2;
  scenario: string;
  draftIds: string[];
  focusComponentId?: string | null;
  onClearFocus?: () => void;
  onUpdateProject: (p: ProjectV2, message?: string) => void;
  onNotice: (message: string, kind?: "success" | "info" | "warning") => void;
  onNext: () => void;
}) {
  const initialFocusComp =
    focusComponentId && project.components.some((c) => c.id === focusComponentId)
      ? focusComponentId
      : null;
  const [editingId, setEditingId] = useState<string | null>(() => initialFocusComp);
  const [formDraft, setFormDraft] = useState<MobileTreatmentDraft | null>(() =>
    initialFocusComp ? componentToDraft(project, initialFocusComp, scenario) : null,
  );
  const [healthDraft, setHealthDraft] = useState<ComponentHealthSafety>(() =>
    initialFocusComp
      ? getComponentHealth(project, initialFocusComp)
      : { sealedLid: "unknown", mosquitoMesh: "unknown", firstFlush: "unknown", weeklyCheck: "unknown" },
  );
  const [formError, setFormError] = useState("");

  const [limitSheetOpen, setLimitSheetOpen] = useState(false);
  const [budgetText, setBudgetText] = useState("");
  const [landText, setLandText] = useState("");
  const [limitBasis, setLimitBasis] = useState<"user" | "unknown">("user");
  const [limitError, setLimitError] = useState("");
  const [setupLimitsDismissed, setSetupLimitsDismissed] = useState(false);
  const [nudgeTarget, setNudgeTarget] = useState<string>("none");

  useEffect(() => {
    if (nudgeTarget === "none") return;
    const t = window.setTimeout(() => setNudgeTarget("none"), 1500);
    return () => window.clearTimeout(t);
  }, [nudgeTarget]);

  const limits = useMemo(() => limitsFromProject(project), [project]);
  const balance = useMemo(() => evaluate(project, scenario, draftIds), [project, scenario, draftIds]);
  const baseline = useMemo(() => evaluate(project, scenario, []), [project, scenario]);
  const search = useMemo(() => alternativeSearch(project, scenario), [project, scenario]);

  const activeComponents = project.components.filter((c) => c.family !== "permeable");

  const openEditor = (pSource: ProjectV2, id: string) => {
    setFormDraft(componentToDraft(pSource, id, scenario));
    setHealthDraft(getComponentHealth(pSource, id));
    setFormError("");
    setEditingId(id);
  };

  useEffect(() => {
    if (focusComponentId) onClearFocus?.();
  }, [focusComponentId, onClearFocus]);

  const handleQuickAdd = (
    family: ComponentVariant["family"],
    biopori: boolean,
  ) => {
    try {
      const preferredZone =
        biopori
          ? project.zones.find((z) => bioporiInstallationAllowed(z.surface))?.id
          : project.zones[0]?.id;
      const added = addTreatment(project, family, scenario, preferredZone, biopori);
      // Pre-select a valid installation zone immediately so users don't get blocked by a hidden location field.
      const nextProject = structuredClone(added.project);
      const comp = nextProject.components.find((c) => c.id === added.id);
      if (comp && comp.treatment && preferredZone) {
        comp.treatment.installationZoneId = preferredZone;
      }
      onUpdateProject(nextProject);
      openEditor(nextProject, added.id);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : "Tambahkan area dan hujan terlebih dahulu.", "warning");
    }
  };

  const handleToggle = (id: string) => {
    const nextIds = draftIds.includes(id)
      ? draftIds.filter((item) => item !== id)
      : [...draftIds, id];
    const nextProject = setActiveComponents(project, nextIds);
    onUpdateProject(nextProject);
  };

  const handleSaveTreatment = () => {
    if (!editingId || !formDraft) return;
    try {
      const baselineDraft = componentToDraft(project, editingId, scenario);
      const numericChanged = JSON.stringify(formDraft) !== JSON.stringify(baselineDraft);
      const next = numericChanged
        ? saveMobileTreatment(project, editingId, scenario, formDraft)
        : project;
      const nextWithHealth = setComponentHealth(next, editingId, healthDraft);
      const needsLimits = limits.budget === null || limits.land === null;
      onUpdateProject(
        nextWithHealth,
        !numericChanged
          ? "Keamanan kesehatan tangki diperbarui."
          : needsLimits
            ? "Solusi disimpan. Atur Batas biaya & lahan untuk membuka tab Paket."
            : "Solusi disimpan dan neraca air diperbarui.",
      );
      setEditingId(null);
      setFormDraft(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Data solusi belum valid.");
    }
  };

  const handleDeleteTreatment = () => {
    if (!editingId) return;
    try {
      const next = deleteTreatment(project, editingId);
      onUpdateProject(next, "Solusi dihapus.");
      setEditingId(null);
      setFormDraft(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Gagal menghapus solusi.");
    }
  };

  const handleDuplicateTreatment = () => {
    if (!editingId) return;
    try {
      const res = duplicateTreatment(project, editingId, scenario);
      onUpdateProject(res.project, "Solusi disalin. Periksa angka sebelum dipakai.");
      openEditor(res.project, res.id);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Gagal menyalin solusi.");
    }
  };

  const parcelArea = useMemo(() => parcelAreaValue(project), [project]);
  const [setupBudgetText, setSetupBudgetText] = useState("10000000");
  const [setupLandText, setSetupLandText] = useState(() =>
    String(parcelArea !== null ? Math.min(20, Math.max(1, Math.floor(parcelArea))) : 15),
  );
  const [setupLimitsError, setSetupLimitsError] = useState("");

  const handleSaveInitialLimits = () => {
    try {
      const bClean = setupBudgetText.trim().replace(",", ".");
      const lClean = setupLandText.trim().replace(",", ".");
      const bNum = Number(bClean);
      const lNum = Number(lClean);
      if (!bClean || !Number.isFinite(bNum) || bNum < 0) {
        setSetupLimitsError("Isi batas anggaran maksimal (Rp).");
        return;
      }
      if (!lClean || !Number.isFinite(lNum) || lNum <= 0) {
        setSetupLimitsError("Isi batas lahan solusi (m²).");
        return;
      }
      if (parcelArea !== null && lNum > parcelArea) {
        setSetupLimitsError(
          `Batas lahan solusi (${fmt(lNum)} m²) tidak boleh melebihi luas halaman (${fmt(parcelArea)} m²).`,
        );
        return;
      }
      const next = savePlanningLimits(
        project,
        { text: String(bNum), source: "Batas anggaran dinyatakan pengguna.", evidence: "USER_INPUT" },
        { text: String(lNum), source: "Batas lahan solusi dinyatakan pengguna.", evidence: "USER_INPUT" },
      );
      setSetupLimitsError("");
      onUpdateProject(next, "Batas biaya & lahan tersimpan. Sekarang pilih solusi di atas.");
    } catch (err) {
      setSetupLimitsError(err instanceof Error ? err.message : "Batas belum valid.");
    }
  };

  const openLimitsSheet = () => {
    const defaultLand = parcelArea !== null ? Math.min(24, Math.max(1, Math.floor(parcelArea))) : 24;
    setBudgetText(limits.budget !== null ? String(limits.budget) : "12000000");
    setLandText(limits.land !== null ? String(limits.land) : String(defaultLand));
    setLimitBasis("user");
    setLimitError("");
    setLimitSheetOpen(true);
  };

  const handleSaveLimits = () => {
    try {
      const bClean = budgetText.trim().replace(",", ".");
      const lClean = landText.trim().replace(",", ".");
      const landNum = Number(lClean);
      if (limitBasis !== "unknown" && lClean && parcelArea !== null && Number.isFinite(landNum) && landNum > parcelArea) {
        throw new Error(
          `Batas lahan solusi (${fmt(landNum)} m²) tidak boleh melebihi luas total lahan (${fmt(parcelArea)} m²).`,
        );
      }
      const budgetInput =
        limitBasis === "unknown" || !bClean
          ? { text: "", source: "", evidence: "UNKNOWN" as const }
          : {
              text: String(Number(bClean)),
              source: "Batas anggaran dinyatakan pengguna pada mobile.",
              evidence: "USER_INPUT" as const,
            };
      const landInput =
        limitBasis === "unknown" || !lClean
          ? { text: "", source: "", evidence: "UNKNOWN" as const }
          : {
              text: String(landNum),
              source: "Batas lahan solusi dinyatakan pengguna pada mobile.",
              evidence: "USER_INPUT" as const,
            };
      const next = savePlanningLimits(project, budgetInput, landInput);
      onUpdateProject(next, "Batas biaya dan lahan diperbarui.");
      setLimitSheetOpen(false);
    } catch (err) {
      setLimitError(err instanceof Error ? err.message : "Batas biaya/lahan belum valid.");
    }
  };

  const baselineRunoff = balance?.baseline.runoffM3 ?? baseline?.baseline.runoffM3 ?? null;
  const residual = balance?.residual ?? baselineRunoff;
  const retained = balance?.retained ?? 0;
  const infiltrated = balance?.infiltrated ?? 0;
  const denom = Math.max(0.001, baselineRunoff ?? 1);
  const storeShare = baselineRunoff ? Math.min(100, (retained / denom) * 100) : 0;
  const infilShare = baselineRunoff ? Math.min(100 - storeShare, (infiltrated / denom) * 100) : 0;
  const remShare = baselineRunoff ? Math.max(0, 100 - storeShare - infilShare) : 0;
  const reductionPct =
    baselineRunoff && residual !== null && baselineRunoff > 0
      ? ((baselineRunoff - residual) / baselineRunoff) * 100
      : null;

  const editingComp = editingId ? project.components.find((c) => c.id === editingId) : undefined;
  const editingBiopori = editingComp ? isBiopori(editingComp) : false;

  const sharedConflict = useMemo(() => {
    if (!editingComp || !formDraft) return false;
    return project.components.some(
      (other) =>
        other.enabled &&
        other.id !== editingComp.id &&
        other.family !== "permeable" &&
        other.targets.some((zId) => formDraft.targets.includes(zId)),
    );
  }, [project.components, editingComp, formDraft]);

  const paretoCount = search.rows.filter((r) => r.plan.components.some((c) => c.enabled)).length;
  const incompleteComp = useMemo(
    () =>
      activeComponents.find((c) => {
        const a = assessIntervention(project, c, scenario);
        return a.missing.length > 0 || a.reasons.length > 0;
      }) ?? null,
    [activeComponents, project, scenario],
  );
  const limitsMissing = limits.budget === null || limits.land === null;
  const showInitialLimitsModal =
    limitsMissing && !setupLimitsDismissed && !limitSheetOpen && !editingId;
  const landLimitOverParcel =
    limits.land !== null && parcelArea !== null && limits.land > parcelArea + 1e-9;

  const handleSolutionsNextClick = () => {
    if (limitsMissing) {
      setSetupLimitsDismissed(false);
      return;
    }
    if (landLimitOverParcel) {
      setNudgeTarget("limits");
      openLimitsSheet();
      onNotice(
        `Batas lahan solusi (${fmt(limits.land!)} m²) melebihi luas halaman (${fmt(parcelArea!)} m²).`,
        "warning",
      );
      return;
    }
    if (activeComponents.length === 0) {
      setNudgeTarget("add-sol");
      onNotice("Tambahkan minimal 1 solusi di tombol atas (Tangki / Resapan / Taman / Biopori).", "warning");
      return;
    }
    if (incompleteComp) {
      setNudgeTarget(incompleteComp.id);
      onNotice(`Lengkapi data "${incompleteComp.name}" terlebih dahulu.`, "warning");
      return;
    }
    if (paretoCount === 0) {
      setNudgeTarget("banner");
      onNext();
      return;
    }
    onNext();
  };
  const searchIssueText = search.issues[0] ?? search.excluded[0]?.reasons[0] ?? null;
  const nextSolutionStep =
    activeComponents.length === 0
      ? {
          key: "add-first",
          step: "Langkah 1/3",
          title: "Tambah minimal 1 solusi di atas (Tangki / Resapan)",
          cta: null as string | null,
          action: null as (() => void) | null,
        }
      : incompleteComp
        ? {
            key: `fix-${incompleteComp.id}`,
            step: "Langkah 2/3",
            title: `Lengkapi data "${incompleteComp.name}"`,
            cta: "Lengkapi",
            action: () => openEditor(project, incompleteComp.id),
          }
        : limitsMissing
          ? {
              key: "limits",
              step: "Langkah 3/3",
              title: "Atur batas biaya & lahan agar Paket bisa dibandingkan",
              cta: "Atur Batas",
              action: openLimitsSheet,
            }
          : landLimitOverParcel
            ? {
                key: "limits-over-parcel",
                step: "Perlu disesuaikan",
                title: `Batas lahan solusi (${fmt(limits.land!)} m²) melebihi luas persil (${fmt(parcelArea!)} m²)`,
                cta: "Sesuaikan Batas",
                action: openLimitsSheet,
              }
            : paretoCount === 0 && searchIssueText
              ? {
                  key: "search-issue",
                  step: "Perlu disesuaikan",
                  title: searchIssueText,
                  cta: "Atur Batas",
                  action: openLimitsSheet,
                }
              : null;

  const costPct =
    limits.budget && limits.budget > 0 && balance
      ? Math.min(100, (balance.cost / limits.budget) * 100)
      : balance && balance.cost > 0
        ? 40
        : 0;
  const landPct =
    limits.land && limits.land > 0 && balance
      ? Math.min(100, (balance.area / limits.land) * 100)
      : balance && balance.area > 0
        ? 40
        : 0;

  return (
    <div className="tm-tab-pane">
      <section className="tm-pale-hero" aria-label="Neraca air dan batas rencana">
        <div className="tm-hero-top">
          <div>
            <div className="tm-hero-num-row">
              <strong>
                {baselineRunoff !== null && residual !== null ? (
                  <>
                    <SlidingNumber value={fmt(residual)} /> m³
                  </>
                ) : (
                  "Menunggu data"
                )}
              </strong>
              {reductionPct !== null && reductionPct > 0 && (
                <span className="tm-badge is-teal">-{pct(reductionPct)}%</span>
              )}
            </div>
            <small className="tm-hero-sub">
              {baselineRunoff !== null && residual !== null
                ? `Sisa air meluap (± ${fmt(Math.round(residual * 1000))} L) dari ${fmt(baselineRunoff)} m³ awal`
                : "Lengkapi Lahan dulu"}
            </small>
          </div>
          <button
            type="button"
            className={`tm-rain-pill${limitsMissing ? " is-attention" : ""}`}
            onClick={openLimitsSheet}
          >
            <SlidersHorizontal size={15} weight="duotone" aria-hidden="true" />
            <span>Batas</span>
          </button>
        </div>

        <div className="tm-fate-trio">
          <div className="tm-fate-tile">
            <span>Tampung</span>
            <strong>{fmt(retained)} m³</strong>
            <div className="tm-fate-track" aria-hidden="true">
              <span className="tm-bar-store" style={{ width: `${storeShare}%` }} />
            </div>
          </div>
          <div className="tm-fate-tile">
            <span>Resap</span>
            <strong>{fmt(infiltrated)} m³</strong>
            <div className="tm-fate-track" aria-hidden="true">
              <span className="tm-bar-infil" style={{ width: `${infilShare}%` }} />
            </div>
          </div>
          <div className="tm-fate-tile">
            <span>Sisa</span>
            <strong>{residual !== null ? `${fmt(residual)} m³` : "—"}</strong>
            <div className="tm-fate-track" aria-hidden="true">
              <span className="tm-bar-rem" style={{ width: `${remShare}%` }} />
            </div>
          </div>
        </div>

        <button
          type="button"
          className={`tm-limit-gauges is-action${limitsMissing || landLimitOverParcel ? " is-attention" : ""}${nudgeTarget === "limits" ? " tm-nudge-highlight" : ""}`}
          onClick={openLimitsSheet}
          aria-label="Atur batas biaya dan lahan maksimal"
        >
          <div className="tm-gauge-item">
            <div className="tm-gauge-head">
              <span>Biaya</span>
              <b>
                {balance ? money(balance.cost) : "Rp0"}
                {limits.budget !== null ? ` / ${money(limits.budget)}` : " · Atur batas"}
              </b>
            </div>
            <div className="tm-gauge-track" aria-hidden="true">
              <span
                className={limits.budget !== null && (balance?.cost ?? 0) > limits.budget ? "is-over" : ""}
                style={{ width: `${costPct}%` }}
              />
            </div>
          </div>
          <div className="tm-gauge-item">
            <div className="tm-gauge-head">
              <span>Lahan</span>
              <b>
                {balance ? `${fmt(balance.area)} m²` : "0 m²"}
                {limits.land !== null ? ` / ${fmt(limits.land)} m²` : " · Atur batas"}
              </b>
            </div>
            <div className="tm-gauge-track" aria-hidden="true">
              <span
                className={limits.land !== null && (balance?.area ?? 0) > limits.land ? "is-over" : ""}
                style={{ width: `${landPct}%` }}
              />
            </div>
          </div>
        </button>
      </section>

      <div className="tm-sheet-pane">
        <div
          className={`tm-add-row${nudgeTarget === "add-sol" ? " tm-nudge-highlight" : ""}`}
          aria-label="Tambah solusi cepat"
        >
          {SOLUTION_TYPES.map((item) => {
            const shortTab =
              item.family === "storage"
                ? "Tangki"
                : item.family === "rain-garden"
                  ? "Taman"
                  : item.biopori
                    ? "Biopori"
                    : "Resapan";
            return (
              <button
                key={`${item.family}-${item.biopori}`}
                type="button"
                className="tm-add-pill"
                onClick={() => handleQuickAdd(item.family, item.biopori)}
              >
                <SolutionIcon family={item.family} biopori={item.biopori} size={14} />
                <span>+ {shortTab}</span>
              </button>
            );
          })}
        </div>
        <small className="tm-sol-hint-bar">
          Tangki = tampung atap · Resapan = sumur dalam · Taman = cekungan tanaman · Biopori = lubang kompos
        </small>

        <AnimatePresence mode="popLayout">
          {nextSolutionStep && (
            <m.div
              key={nextSolutionStep.key}
              className={`tm-next-step-banner${nudgeTarget === "banner" ? " tm-nudge-highlight" : ""}`}
              role="status"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: MOBILE_EASE }}
            >
              <div className="tm-next-step-copy">
                <span className="tm-next-step-kicker">{nextSolutionStep.step}</span>
                <strong>{nextSolutionStep.title}</strong>
              </div>
              {nextSolutionStep.cta && nextSolutionStep.action && (
                <m.button
                  type="button"
                  className="tm-next-step-btn"
                  whileTap={{ scale: 0.95 }}
                  onClick={nextSolutionStep.action}
                >
                  {nextSolutionStep.cta}
                </m.button>
              )}
            </m.div>
          )}
        </AnimatePresence>

        <div className="tm-scroll-area" aria-label="Daftar solusi air">
          {activeComponents.length === 0 ? (
            <div className="tm-empty-box">
              <strong>Belum ada solusi</strong>
              <p>Pilih tombol tambah di atas untuk menahan atau meresapkan air hujan.</p>
            </div>
          ) : (
            <div className="tm-list-group">
              {activeComponents.map((c) => {
                const vals = componentEditorValues(project, c.id, scenario);
                const cap = vals?.capacity.text ? `${fmt(Number(vals.capacity.text))} m³` : "Kapasitas?";
                const cost = vals?.cost.text ? money(Number(vals.cost.text)) : "Biaya?";
                const area = vals?.area.text ? `${fmt(Number(vals.area.text))} m²` : "Lahan?";
                const assess = assessIntervention(project, c, scenario);
                const firstMissing = assess.missing[0] ?? assess.reasons[0] ?? null;
                const hasMissing = Boolean(firstMissing);
                const missingBadge = !firstMissing
                  ? null
                  : firstMissing.ruleId === "BIOPORI_SITE" || firstMissing.field === "installation"
                    ? "Pilih lokasi"
                    : firstMissing.field === "capacity"
                      ? "Isi ukuran"
                      : firstMissing.field === "sharedSourceMode"
                        ? "Atur pembagian"
                        : "Lengkapi data";

                return (
                  <div
                    key={c.id}
                    className={`tm-solution-row${c.enabled ? "" : " is-off"}${nudgeTarget === c.id ? " tm-nudge-highlight" : ""}`}
                  >
                    <button
                      type="button"
                      className="tm-solution-main-btn"
                      onClick={() => openEditor(project, c.id)}
                    >
                      <span className="tm-sol-ico">
                        <SolutionIcon family={c.family} biopori={isBiopori(c)} size={16} />
                      </span>
                      <div className="tm-sol-title-wrap">
                        <div className="tm-sol-name-line">
                          <strong>{c.name}</strong>
                          {hasMissing && missingBadge && (
                            <span className="tm-badge is-warn">{missingBadge}</span>
                          )}
                        </div>
                        <div className="tm-row-chips">
                          <span className="tm-micro-tag">{cap}</span>
                          <span>{cost}</span>
                          <span>{area}</span>
                        </div>
                      </div>
                    </button>
                    <label className="tm-switch" aria-label={`Aktifkan ${c.name}`}>
                      <input
                        type="checkbox"
                        checked={c.enabled}
                        onChange={() => handleToggle(c.id)}
                      />
                      <span className="tm-switch-track" />
                    </label>
                  </div>
                );
              })}
            </div>
          )}

          {activeComponents.length > 0 && (
            <div className="tm-impact-card">
              <span className="tm-impact-ico">
                <CheckCircle size={22} weight="duotone" aria-hidden="true" />
              </span>
              <div className="tm-row-main">
                <strong>
                  {activeComponents.filter((c) => c.enabled).length} dari {activeComponents.length} solusi aktif
                </strong>
                <small>
                  {baselineRunoff !== null && residual !== null
                    ? `Menahan ${fmt(Math.max(0, baselineRunoff - residual))} m³ dari ${fmt(baselineRunoff)} m³ air hujan`
                    : "Lengkapi kapasitas & sumber untuk melihat dampak"}
                </small>
              </div>
              <span className="tm-badge is-teal">{paretoCount} paket</span>
            </div>
          )}
        </div>

        <div className="tm-docked-cta">
          <button
            type="button"
            className="tm-btn-primary tm-btn-block"
            onClick={handleSolutionsNextClick}
          >
            <span>{paretoCount > 0 ? `Bandingkan ${paretoCount} Paket` : "Bandingkan Paket"}</span>
          </button>
        </div>
      </div>

      {showInitialLimitsModal && (
        <MobileCenterModal
          kicker="Langkah Wajib 2 · Batas Rencana"
          title="Tentukan Batas Biaya & Lahan"
          subtitle="Dipakai untuk menyaring kombinasi paket solusi yang sesuai kemampuanmu. Bisa diubah kapan saja."
          dismissible={false}
          footer={
            <button
              type="button"
              className="tm-btn-primary tm-btn-block"
              onClick={handleSaveInitialLimits}
            >
              Simpan &amp; Lanjutkan
            </button>
          }
        >
          <div className="tm-form-stack">
            <div className="tm-field-group">
              <label className="tm-label" htmlFor="tm-setup-budget">Batas Anggaran Maksimal (Rp)</label>
              <div className="tm-unit-input">
                <input
                  id="tm-setup-budget"
                  type="number"
                  step="500000"
                  min="0"
                  value={setupBudgetText}
                  onChange={(e) => setSetupBudgetText(e.target.value)}
                />
                <span>Rp</span>
              </div>
              <div className="tm-chip-wrap">
                {[5_000_000, 12_000_000, 25_000_000].map((v) => (
                  <button
                    key={v}
                    type="button"
                    className="tm-filter-chip"
                    aria-pressed={setupBudgetText === String(v)}
                    onClick={() => setSetupBudgetText(String(v))}
                  >
                    {money(v)}
                  </button>
                ))}
              </div>
            </div>

            <div className="tm-field-group">
              <label className="tm-label" htmlFor="tm-setup-land">Batas Lahan Solusi (m²)</label>
              <div className="tm-unit-input">
                <input
                  id="tm-setup-land"
                  type="number"
                  step="1"
                  min="1"
                  max={parcelArea ?? 200}
                  value={setupLandText}
                  onChange={(e) => setSetupLandText(e.target.value)}
                />
                <span>m²</span>
              </div>
              <div className="tm-chip-wrap">
                {(parcelArea !== null
                  ? [
                      ...new Set(
                        [4, 8, 16, 24].filter((v) => v <= parcelArea).concat(Math.floor(parcelArea)),
                      ),
                    ]
                      .filter((v) => v >= 1)
                      .sort((a, b) => a - b)
                  : [4, 8, 16, 24]
                ).map((v) => (
                  <button
                    key={v}
                    type="button"
                    className="tm-filter-chip"
                    aria-pressed={setupLandText === String(v)}
                    onClick={() => setSetupLandText(String(v))}
                  >
                    {v} m²
                  </button>
                ))}
              </div>
              {parcelArea !== null && (
                <small className="tm-helper-note">
                  Maksimal sesuai total luas halaman: {fmt(parcelArea)} m².
                </small>
              )}
            </div>

            {setupLimitsError && <p className="tm-error-msg" role="alert">{setupLimitsError}</p>}
          </div>
        </MobileCenterModal>
      )}

      {editingComp && formDraft && (
        <MobileSheet
          title={formDraft.name || editingComp.name}
          subtitle={
            editingBiopori
              ? "Lubang resapan untuk area non-atap. Sumber air boleh dari zona mana pun."
              : `Pengaturan ${solutionKindLabel(editingComp)} per kejadian hujan.`
          }
          tall
          onClose={() => {
            setEditingId(null);
            setFormDraft(null);
          }}
          footer={
            <div className="tm-sheet-actions">
              <button type="button" className="tm-btn-danger" onClick={handleDeleteTreatment}>
                <Trash size={16} weight="duotone" aria-hidden="true" />
                <span>Hapus</span>
              </button>
              <button
                type="button"
                className="tm-btn-secondary"
                aria-label="Duplikat solusi"
                onClick={handleDuplicateTreatment}
              >
                <Copy size={16} weight="duotone" aria-hidden="true" />
              </button>
              <button type="button" className="tm-btn-primary tm-flex-1" onClick={handleSaveTreatment}>
                <span>Simpan Solusi</span>
              </button>
            </div>
          }
        >
          <div className="tm-form-stack">
            <div className="tm-field-group">
              <label className="tm-label" htmlFor="tm-sol-name">Nama Solusi</label>
              <input
                id="tm-sol-name"
                value={formDraft.name}
                onChange={(e) => setFormDraft({ ...formDraft, name: e.target.value })}
              />
            </div>

            <div className="tm-field-group">
              <span className="tm-label">Air hujan dari area mana?</span>
              <div className="tm-chip-wrap">
                {project.zones.map((z) => {
                  const selected = formDraft.targets.includes(z.id);
                  const zRunoff = baseline?.baseline.zones.find((item) => item.id === z.id)?.runoffM3;
                  return (
                    <button
                      key={z.id}
                      type="button"
                      className="tm-filter-chip"
                      aria-pressed={selected}
                      onClick={() => {
                        const targets = selected
                          ? formDraft.targets.filter((id) => id !== z.id)
                          : [...formDraft.targets, z.id];
                        setFormDraft({ ...formDraft, targets });
                      }}
                    >
                      <span>{z.name}</span>
                      {zRunoff !== undefined && <small>{fmt(zRunoff)} m³</small>}
                    </button>
                  );
                })}
                {project.zones.length === 0 && (
                  <small className="tm-helper-note is-warn">Belum ada area di Tab Lahan.</small>
                )}
              </div>
            </div>

            <div className="tm-field-group">
              <span className="tm-label">
                {editingBiopori ? "Lokasi Pemasangan Biopori *" : "Lokasi Pemasangan *"}
              </span>
              <div className="tm-chip-wrap">
                {project.zones.map((z) => {
                  const disallowed = editingBiopori && !bioporiInstallationAllowed(z.surface);
                  return (
                    <button
                      key={z.id}
                      type="button"
                      className="tm-filter-chip"
                      disabled={disallowed}
                      aria-pressed={formDraft.installationZoneId === z.id}
                      onClick={() => setFormDraft({ ...formDraft, installationZoneId: z.id })}
                    >
                      <span>{z.name}</span>
                      {disallowed && <small>(Atap dilarang)</small>}
                    </button>
                  );
                })}
              </div>
            </div>

            {sharedConflict && (
              <div className="tm-field-group tm-warn-box">
                <span className="tm-label">Sumber dipakai bersama solusi lain — atur perhitungannya:</span>
                <div className="tm-choice-pills">
                  <button
                    type="button"
                    aria-pressed={formDraft.sharedSourceMode === "ledger"}
                    onClick={() => setFormDraft({ ...formDraft, sharedSourceMode: "ledger" })}
                  >
                    Hitung Berurutan (Gabung)
                  </button>
                  <button
                    type="button"
                    aria-pressed={formDraft.sharedSourceMode === "alternative"}
                    onClick={() => setFormDraft({ ...formDraft, sharedSourceMode: "alternative" })}
                  >
                    Opsi Saling Menggantikan
                  </button>
                </div>
              </div>
            )}

            <div className="tm-field-group">
              <span className="tm-label">Ukuran Cepat (Perkiraan Awal)</span>
              <div className="tm-chip-wrap">
                {(editingComp.family === "storage"
                  ? [
                      { label: "Toren 1.000 L", cap: "1", cost: "2500000", area: "1.5" },
                      { label: "Toren 2.000 L", cap: "2", cost: "4000000", area: "2" },
                      { label: "Tangki 3.500 L", cap: "3.5", cost: "6500000", area: "3" },
                    ]
                  : editingBiopori
                    ? [
                        { label: "5 Lubang", cap: "0.3", cost: "400000", area: "1" },
                        { label: "10 Lubang", cap: "0.6", cost: "750000", area: "2" },
                        { label: "20 Lubang", cap: "1.2", cost: "1400000", area: "3" },
                      ]
                    : editingComp.family === "rain-garden"
                      ? [
                          { label: "Taman Kecil", cap: "1.5", cost: "1800000", area: "4" },
                          { label: "Taman Sedang", cap: "3", cost: "3200000", area: "6" },
                          { label: "Taman Luas", cap: "5", cost: "5000000", area: "10" },
                        ]
                      : [
                          { label: "1 Sumur Kecil", cap: "1.5", cost: "2500000", area: "2" },
                          { label: "1 Sumur Sedang", cap: "2.5", cost: "4000000", area: "3" },
                          { label: "2 Sumur", cap: "5", cost: "7500000", area: "6" },
                        ]
                ).map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    className="tm-filter-chip"
                    aria-pressed={
                      formDraft.capacityText === preset.cap && formDraft.costText === preset.cost
                    }
                    onClick={() =>
                      setFormDraft({
                        ...formDraft,
                        capacityText: preset.cap,
                        costText: preset.cost,
                        areaText: preset.area,
                        basisMode: "estimate",
                        sourceText:
                          formDraft.sourceText.trim() ||
                          `Paket ukuran cepat (${preset.label}, perkiraan awal); sesuaikan dengan harga & ukuran lokasi.`,
                      })
                    }
                  >
                    <span>{preset.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="tm-field-group">
              <div className="tm-triple-inputs">
                <div className="tm-field-group">
                  <label className="tm-label" htmlFor="tm-sol-cap">Kapasitas (m³)</label>
                  <input
                    id="tm-sol-cap"
                    type="number"
                    step="0.1"
                    min="0"
                    value={formDraft.capacityText}
                    onChange={(e) => setFormDraft({ ...formDraft, capacityText: e.target.value })}
                    placeholder="Mis. 3.5"
                  />
                </div>
                <div className="tm-field-group">
                  <label className="tm-label" htmlFor="tm-sol-cost">Biaya (Rp)</label>
                  <input
                    id="tm-sol-cost"
                    type="number"
                    step="50000"
                    min="0"
                    value={formDraft.costText}
                    onChange={(e) => setFormDraft({ ...formDraft, costText: e.target.value })}
                    placeholder="3000000"
                  />
                </div>
                <div className="tm-field-group">
                  <label className="tm-label" htmlFor="tm-sol-area">Lahan (m²)</label>
                  <input
                    id="tm-sol-area"
                    type="number"
                    step="0.5"
                    min="0"
                    value={formDraft.areaText}
                    onChange={(e) => setFormDraft({ ...formDraft, areaText: e.target.value })}
                    placeholder="2"
                  />
                </div>
              </div>
              {(() => {
                const capVal = Number(formDraft.capacityText.replace(",", "."));
                return Number.isFinite(capVal) && capVal > 0 ? (
                  <small className="tm-helper-note">
                    {fmt(capVal)} m³ setara ± {fmt(Math.round(capVal * 1000))} liter air hujan.
                  </small>
                ) : null;
              })()}
            </div>

            {editingComp.family === "storage" && (
              <details className="tm-details-box">
                <summary>Keamanan Kesehatan Tangki (Opsional)</summary>
                <div className="tm-details-body">
                  {(
                    [
                      { key: "sealedLid", label: "Tutup tangki rapat" },
                      { key: "mosquitoMesh", label: "Kasa halus anti-nyamuk" },
                      { key: "firstFlush", label: "Pembuang air hujan pertama" },
                      { key: "weeklyCheck", label: "Jadwal cek / kuras 7 hari" },
                    ] as Array<{ key: keyof ComponentHealthSafety; label: string }>
                  ).map((item) => (
                    <div key={item.key} className="tm-field-group">
                      <span className="tm-label">{item.label}</span>
                      <div className="tm-choice-pills">
                        {(
                          [
                            { v: "yes", label: "Sudah" },
                            { v: "no", label: "Belum" },
                            { v: "unknown", label: "Belum tahu" },
                          ] as Array<{ v: TriState; label: string }>
                        ).map((opt) => (
                          <button
                            key={opt.v}
                            type="button"
                            aria-pressed={healthDraft[item.key] === opt.v}
                            onClick={() =>
                              setHealthDraft({ ...healthDraft, [item.key]: opt.v })
                            }
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </details>
            )}

            <details className="tm-details-box">
              <summary>Pengaturan Lanjutan (Dasar Angka &amp; Luapan)</summary>
              <div className="tm-details-body">
                <div className="tm-field-group">
                  <span className="tm-label">Dasar Angka</span>
                  <div className="tm-choice-pills">
                    <button
                      type="button"
                      aria-pressed={formDraft.basisMode === "estimate"}
                      onClick={() => setFormDraft({ ...formDraft, basisMode: "estimate" })}
                    >
                      Perkiraan Awal
                    </button>
                    <button
                      type="button"
                      aria-pressed={formDraft.basisMode === "measured"}
                      onClick={() => setFormDraft({ ...formDraft, basisMode: "measured" })}
                    >
                      Harga/Ukuran Pasti
                    </button>
                    <button
                      type="button"
                      aria-pressed={formDraft.basisMode === "unknown"}
                      onClick={() => setFormDraft({ ...formDraft, basisMode: "unknown" })}
                    >
                      Kosongkan
                    </button>
                  </div>
                  {formDraft.basisMode !== "unknown" && (
                    <input
                      aria-label="Catatan sumber angka solusi"
                      value={formDraft.sourceText}
                      onChange={(e) => setFormDraft({ ...formDraft, sourceText: e.target.value })}
                      placeholder={
                        formDraft.basisMode === "measured"
                          ? "Wajib: mis. RAB kontraktor / katalog produk"
                          : "Opsional: catatan perkiraan awal"
                      }
                    />
                  )}
                  {project.scenarios.length > 1 && (
                    <label className="tm-check-row">
                      <input
                        type="checkbox"
                        checked={formDraft.applyAllScenarios}
                        onChange={(e) =>
                          setFormDraft({ ...formDraft, applyAllScenarios: e.target.checked })
                        }
                      />
                      <span>Terapkan angka kapasitas ini di semua skenario hujan</span>
                    </label>
                  )}
                </div>

                <label className="tm-label">
                  Jalur pengaliran air
                  <select
                    value={formDraft.via}
                    onChange={(e) =>
                      setFormDraft({ ...formDraft, via: e.target.value as Connection["via"] })
                    }
                  >
                    <option value="unknown">Belum diperiksa</option>
                    <option value="gutter-downpipe">Talang / pipa turun</option>
                    <option value="edge">Tepi atap / permukaan</option>
                    <option value="drain">Saluran terbuka</option>
                    <option value="other">Jalur lainnya</option>
                  </select>
                </label>

                <label className="tm-label">
                  Tujuan luapan bila penuh
                  <select
                    value={formDraft.overflow}
                    onChange={(e) => setFormDraft({ ...formDraft, overflow: e.target.value })}
                  >
                    <option value="unknown">Belum ditentukan (UNKNOWN)</option>
                    <option value="drainage">Masuk ke saluran lingkungan</option>
                    <option value="outside">Keluar persil</option>
                    {project.zones.map((z) => (
                      <option key={z.id} value={`zone:${z.id}`}>
                        Dialirkan ke area {z.name}
                      </option>
                    ))}
                  </select>
                </label>

                {editingComp.family === "storage" && (
                  <label className="tm-label">
                    Rencana pemakaian air tangki
                    <select
                      value={formDraft.waterUse}
                      onChange={(e) =>
                        setFormDraft({
                          ...formDraft,
                          waterUse: e.target.value as MobileTreatmentDraft["waterUse"],
                        })
                      }
                    >
                      <option value="unknown">Belum diputuskan</option>
                      <option value="irrigation">Siram tanaman</option>
                      <option value="cleaning">Cuci halaman / kendaraan</option>
                      <option value="toilet">Toilet / sanitasi non-minum</option>
                      <option value="temporary">Tampung sementara lalu buang bertahap</option>
                    </select>
                  </label>
                )}

                <label className="tm-label">
                  Rencana pemeliharaan
                  <input
                    value={formDraft.maintenance}
                    onChange={(e) => setFormDraft({ ...formDraft, maintenance: e.target.value })}
                    placeholder="Mis. Bersihkan saringan tiap 1 bulan"
                  />
                </label>
              </div>
            </details>

            {formError && <p className="tm-error-msg" role="alert">{formError}</p>}
          </div>
        </MobileSheet>
      )}

      {limitSheetOpen && (
        <MobileSheet
          title="Batas Biaya & Lahan"
          subtitle="Kombinasi solusi di atas batas ini otomatis disaring pada tab Paket."
          onClose={() => setLimitSheetOpen(false)}
          footer={
            <button type="button" className="tm-btn-primary tm-btn-block" onClick={handleSaveLimits}>
              Simpan Batas Rencana
            </button>
          }
        >
          <div className="tm-form-stack">
            <div className="tm-field-group">
              <label className="tm-label" htmlFor="tm-limit-budget">Batas Anggaran Maksimal (Rp)</label>
              <div className="tm-unit-input">
                <input
                  id="tm-limit-budget"
                  type="number"
                  step="500000"
                  min="0"
                  value={budgetText}
                  onChange={(e) => {
                    setLimitBasis("user");
                    setBudgetText(e.target.value);
                  }}
                />
                <span>Rp</span>
              </div>
              <div className="tm-chip-wrap">
                {[5_000_000, 12_000_000, 25_000_000].map((v) => (
                  <button
                    key={v}
                    type="button"
                    className="tm-filter-chip"
                    onClick={() => {
                      setLimitBasis("user");
                      setBudgetText(String(v));
                    }}
                  >
                    {money(v)}
                  </button>
                ))}
              </div>
            </div>

            <div className="tm-field-group">
              <label className="tm-label" htmlFor="tm-limit-land">Batas Lahan Solusi (m²)</label>
              <div className="tm-unit-input">
                <input
                  id="tm-limit-land"
                  type="number"
                  step="1"
                  min="0"
                  value={landText}
                  onChange={(e) => {
                    setLimitBasis("user");
                    setLandText(e.target.value);
                  }}
                />
                <span>m²</span>
              </div>
              <div className="tm-chip-wrap">
                {(parcelArea !== null
                  ? [
                      ...new Set(
                        [8, 16, 24, 40].filter((v) => v <= parcelArea).concat(Math.floor(parcelArea)),
                      ),
                    ]
                      .filter((v) => v >= 1)
                      .sort((a, b) => a - b)
                  : [8, 16, 24, 40]
                ).map((v) => (
                  <button
                    key={v}
                    type="button"
                    className="tm-filter-chip"
                    onClick={() => {
                      setLimitBasis("user");
                      setLandText(String(v));
                    }}
                  >
                    {v} m²
                  </button>
                ))}
              </div>
              {parcelArea !== null && (
                <small className="tm-helper-note">
                  Maksimal sesuai total luas lahan persil: {fmt(parcelArea)} m².
                </small>
              )}
            </div>

            <button
              type="button"
              className="tm-link-btn"
              onClick={() => {
                setLimitBasis("unknown");
                setBudgetText("");
                setLandText("");
              }}
            >
              Kosongkan batas rencana
            </button>

            {limitError && <p className="tm-error-msg" role="alert">{limitError}</p>}
          </div>
        </MobileSheet>
      )}
    </div>
  );
}
