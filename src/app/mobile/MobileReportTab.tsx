import { useMemo, useState } from "react";
import {
  ArrowsClockwise,
  BellRinging,
  CaretDown,
  Check,
  CheckCircle,
  DownloadSimple,
  FileText,
  SealCheck,
  ShareNetwork,
  ShieldCheck,
  WarningCircle,
} from "@phosphor-icons/react";
import type { ProjectV2 } from "../../domain/projectV2";
import { surfaceLabels } from "../../domain/model";
import { evaluatePlan, planningFingerprint } from "../../domain/planningEngine";
import { planImplementationChecks } from "../../domain/planClosure";
import { readInput } from "../../domain/planningAuthoring";
import {
  assessEnvironmentalHealth,
  buildWhatsAppSummary,
  recordMonitoringCheck,
} from "../../domain/environmentalHealth";
import {
  scheduleWeeklyNativeReminder,
  shareNativeText,
  triggerDemoNativeNotification,
} from "./nativeAlerts";
import {
  componentEditorValues,
  evaluationFromBalance,
  fmt,
  money,
  pct,
} from "../shared/productionBridge";
import { evidenceLabel } from "../6-plan/decisionFeedback";
import { rainDepthMm } from "./mobileHelpers";
import { SegPill, SlidingNumber, TabUnderline } from "./mobileMotion";
import { numberLocale, t } from "../../i18n";
import { useWideLayout } from "../shared/useWideLayout";
import { YardStage } from "../yard/YardStage";

export function MobileReportTab({
  project,
  scenario,
  onSelectScenario,
  onUpdateProject,
  onGoSite,
  onGoPackages,
  onGoSolutions,
  onInspectTarget,
  onOpenReportDialog,
}: {
  project: ProjectV2;
  scenario: string;
  onSelectScenario: (id: string) => void;
  onUpdateProject: (p: ProjectV2, message?: string) => void;
  onGoSite?: () => void;
  onGoPackages: () => void;
  onGoSolutions: () => void;
  onInspectTarget?: (tab: "lahan" | "solusi", targetId: string) => void;
  onOpenReportDialog: () => void;
}) {
  const wide = useWideLayout();
  const [subTab, setSubTab] = useState<"summary" | "checks" | "proof">("summary");
  const [simReminderOpen, setSimReminderOpen] = useState(false);
  const [shareStatus, setShareStatus] = useState("");
  const [nativeNotifStatus, setNativeNotifStatus] = useState("");
  const selected = project.selectedPlan;

  const isStale = useMemo(() => {
    if (!selected) return false;
    return selected.reviewedInputFingerprint !== planningFingerprint(project);
  }, [project, selected]);

  const evaluated = useMemo(() => {
    if (!selected) return null;
    const res = evaluatePlan(project, selected.definition, scenario);
    return res.ok ? evaluationFromBalance(project, scenario, res.value) : null;
  }, [project, selected, scenario]);

  const checks = useMemo(() => {
    if (!selected) return [];
    return planImplementationChecks(project, selected.definition, scenario);
  }, [project, selected, scenario]);

  const health = useMemo(() => {
    if (!selected) return null;
    const base = evaluated?.baseline.runoffM3 ?? null;
    const res = evaluated?.residual ?? null;
    return assessEnvironmentalHealth(project, selected.definition, scenario, {
      baselineM3: base,
      residualM3: res,
    });
  }, [project, selected, scenario, evaluated]);

  if (!selected) {
    return (
      <div className="tm-tab-pane">
        <div className="tm-scroll-area" tabIndex={0}>
          <div className="tm-empty-box">
            <FileText size={28} weight="duotone" aria-hidden="true" />
            <strong>{t("Belum ada paket dipilih")}</strong>
            <p>{t("Pilih satu paket di tab Paket untuk membuat laporan dan checklist lapangan.")}</p>
            <button type="button" className="tm-btn-primary" onClick={onGoPackages}>
              <span>{t("Buka Paket")}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const enabledComponents = selected.definition.components.filter((c) => c.enabled);
  const planTitle = enabledComponents.map((c) => c.name).join(" + ") || selected.definition.name;
  const baselineM3 = evaluated?.baseline.runoffM3 ?? null;
  const residualM3 = evaluated?.residual ?? null;
  const handledM3 = baselineM3 !== null && residualM3 !== null ? Math.max(0, baselineM3 - residualM3) : null;
  const handledPct = baselineM3 && handledM3 !== null && baselineM3 > 0 ? (handledM3 / baselineM3) * 100 : null;
  const stored = evaluated?.retained ?? 0;
  const infiltrated = evaluated?.infiltrated ?? 0;
  const denom = Math.max(0.001, baselineM3 ?? 1);
  const storeShare = baselineM3 ? Math.min(100, (stored / denom) * 100) : 0;
  const infilShare = baselineM3 ? Math.min(100 - storeShare, (infiltrated / denom) * 100) : 0;
  const remShare = baselineM3 ? Math.max(0, 100 - storeShare - infilShare) : 0;

  const costDisplay = evaluated ? money(evaluated.cost) : "—";
  const areaDisplay = evaluated ? `${fmt(evaluated.area)} m²` : "—";
  const monitorLogs = project.health?.monitoring?.logs ?? [];
  const safeCount = monitorLogs.filter((l) => l.status === "safe").length;
  const latestMonitor = monitorLogs[0] ?? null;
  const recentFourWeeks = [...monitorLogs.slice(0, 4)].reverse();
  const totalCheckCount = checks.length + (health?.checklistItems.length ?? 0);

  const inspectTechnicalCheck = (message: string) => {
    const matched = selected.definition.components.find((c) => message.startsWith(c.name));
    if (matched && onInspectTarget) {
      onInspectTarget("solusi", matched.id);
      return;
    }
    onGoSolutions();
  };

  const handleMonitoringAction = (status: "safe" | "issue") => {
    const next = recordMonitoringCheck(
      project,
      status,
      status === "safe"
        ? "Cek mingguan selesai: tidak ada genangan atau sarang jentik."
        : "Ditemukan genangan atau bagian saluran/tutup perlu dibersihkan.",
      simReminderOpen,
    );
    onUpdateProject(next, status === "safe" ? t("Cek mingguan tercatat aman.") : t("Catatan masalah tersimpan — ikuti langkah aman di bawah."));
    setSimReminderOpen(false);
  };

  const handleSimulateReminder = () => {
    setSimReminderOpen(true);
    if (health) {
      const prompt = health.monitoringPrompts[0] ?? "Cek halaman & penampung air setiap 7 hari.";
      void triggerDemoNativeNotification(project.name, prompt).then((res) => {
        setNativeNotifStatus(res.message);
      });
    }
  };

  const handleActivateNativeNotif = async () => {
    if (!health) return;
    const prompt = health.monitoringPrompts[0] ?? "Cek halaman & penampung air setiap 7 hari.";
    const res = await scheduleWeeklyNativeReminder(project.name, prompt);
    setNativeNotifStatus(res.message);
  };

  const handleShareSummary = async () => {
    if (!health) return;
    const summaryText = buildWhatsAppSummary({
      projectName: project.name,
      planTitle,
      handledPct,
      residualM3,
      costText: costDisplay,
      health,
    });
    if (await shareNativeText(`Ringkasan TIRTA Sehat — ${project.name}`, summaryText)) {
      setShareStatus("Menu bagikan HP dibuka.");
      return;
    }
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title: `Ringkasan TIRTA — ${project.name}`, text: summaryText });
        setShareStatus("Ringkasan dibagikan.");
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
      }
    }
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(summaryText);
        setShareStatus("Ringkasan disalin — siap tempel ke WhatsApp.");
        return;
      } catch {
        // Fallback opens WhatsApp share intent URL
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(summaryText)}`, "_blank", "noopener");
    setShareStatus("Membuka WhatsApp untuk membagikan ringkasan.");
  };

  return (
    <div className="tm-tab-pane">
      <section className="tm-pale-hero" aria-label={t("Ringkasan keputusan terpilih")}>
        <div className="tm-hero-top">
          <h2 className="tm-report-headline">{t(planTitle)}</h2>
          <div className="tm-seg tm-seg-pale" role="group" aria-label={t("Uji hujan laporan")}>
            {project.scenarios.map((s) => {
              const mm = rainDepthMm(project, s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={s.id === scenario}
                  onClick={() => onSelectScenario(s.id)}
                >
                  {s.id === scenario && <SegPill layoutId="report-rain-pill" />}
                  <span className="tm-seg-label">{mm !== null ? `${fmt(mm)} mm` : t(s.name)}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="tm-hero-num-row">
          <strong>
            {handledPct !== null ? (
              <>
                <SlidingNumber value={pct(handledPct)} />%
              </>
            ) : (
              "—"
            )}
          </strong>
          <span className="tm-hero-sub">{t("tertangani")}</span>
          {isStale ? (
            <button type="button" className="tm-badge is-warn" onClick={onGoPackages}>
              <ArrowsClockwise size={12} weight="bold" aria-hidden="true" />{" "}{t("Perbarui")}
            </button>
          ) : (
            <span className="tm-badge is-teal">
              <Check size={12} weight="bold" aria-hidden="true" />{" "}{t("Terbaru")}
            </span>
          )}
        </div>

        <div className="tm-fate-trio">
          <div className="tm-fate-tile">
            <span>{t("Sisa meluap")}</span>
            <strong>{residualM3 !== null ? `${fmt(residualM3)} m³` : "—"}</strong>
          </div>
          <div className="tm-fate-tile">
            <span>{t("Biaya")}</span>
            <strong>{t(costDisplay)}</strong>
          </div>
          <div className="tm-fate-tile">
            <span>{t("Lahan solusi")}</span>
            <strong>{t(areaDisplay)}</strong>
          </div>
        </div>
        {wide && <YardStage project={project} scenario={scenario} solutions={selected.definition} />}
      </section>

      <div className="tm-sheet-pane">
        <div className="tm-underline-tabs is-3" role="tablist" aria-label={t("Bagian laporan")}>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === "summary"}
            onClick={() => setSubTab("summary")}
          >
            {t("Ringkasan")}
            {subTab === "summary" && <TabUnderline layoutId="report-subtab-line" />}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === "checks"}
            onClick={() => setSubTab("checks")}
          >
            {t("Cek (")}{totalCheckCount})
            {subTab === "checks" && <TabUnderline layoutId="report-subtab-line" />}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === "proof"}
            onClick={() => setSubTab("proof")}
          >
            {t("Sumber")}
            {subTab === "proof" && <TabUnderline layoutId="report-subtab-line" />}
          </button>
        </div>

        <div className="tm-scroll-area" tabIndex={0}>
          {subTab === "summary" && (
            <div className="tm-pane-stack">
              <div className="tm-rec-spotlight">
                <div className="tm-rec-head">
                  <SealCheck size={20} weight="duotone" aria-hidden="true" />
                  <strong>{t("Rekomendasi Utama")}</strong>
                </div>
                <p>
                  {handledPct !== null && handledM3 !== null ? t("Menangani {0}% luapan ({1} m³) dengan anggaran {2} dan kebutuhan lahan {3}.", pct(handledPct), fmt(handledM3), t(costDisplay), t(areaDisplay)) : t("Keputusan terpilih tersimpan dan siap diekspor ke laporan.")}
                </p>
                <div className="tm-split-bar tm-sim-bar" aria-hidden="true">
                  <span className="tm-bar-store" style={{ width: `${storeShare}%` }} />
                  <span className="tm-bar-infil" style={{ width: `${infilShare}%` }} />
                  <span className="tm-bar-rem" style={{ width: `${remShare}%` }} />
                </div>
                <div className="tm-sim-legend">
                  <span><i className="dot-store" />{fmt(stored)}{" "}{t("tampung")}</span>
                  <span><i className="dot-infil" />{fmt(infiltrated)}{" "}{t("resap")}</span>
                  <span><i className="dot-rem" />{residualM3 !== null ? t("{0} sisa", fmt(residualM3)) : "—"}</span>
                </div>
              </div>

              {health && (
                <div className={`tm-health-card is-${health.tone}`}>
                  <div className="tm-health-head">
                    <div className="tm-rec-head">
                      <ShieldCheck size={19} weight="duotone" aria-hidden="true" />
                      <strong>{t("Kesehatan Lingkungan")}</strong>
                    </div>
                    <span className={`tm-badge is-${health.tone}`}>{t(health.statusLabel)}</span>
                  </div>
                  {health.beforeLabel && (
                    <div className="tm-health-progress">
                      <span>{t(health.beforeLabel)}</span>
                      <span aria-hidden="true">→</span>
                      <b>{t("Sesudah solusi: {0}", t(health.statusLabel))}</b>
                    </div>
                  )}
                  <p>{t(health.summary)}</p>
                  <div className="tm-health-pills">
                    <span>{t("Jentik (DBD):")}{" "}<b>{t(health.mosquitoLabel)}</b></span>
                    <span>{t("Genangan Kontak:")}{" "}<b>{t(health.contactLabel)}</b></span>
                  </div>
                  {health.actionSteps.length > 0 && (
                    <ul className="tm-health-list">
                      {health.actionSteps.map((step) => (
                        <li key={step}>{t(step)}</li>
                      ))}
                    </ul>
                  )}
                  <small className="tm-health-disclaimer">{t(health.disclaimer)}</small>
                </div>
              )}

              {health && (
                <div className="tm-monitor-card">
                  <div className="tm-health-head">
                    <div className="tm-rec-head">
                      <BellRinging size={18} weight="duotone" aria-hidden="true" />
                      <strong>{t("Pantau 7 Hari — Bebas Jentik")}</strong>
                    </div>
                    <span className={`tm-badge ${safeCount > 0 ? "is-teal" : "is-neutral"}`}>
                      {safeCount > 0 ? t("{0}x aman", safeCount) : t("Belum ada cek")}
                    </span>
                  </div>

                  {simReminderOpen && (
                    <div className="tm-monitor-banner" role="status">
                      <WarningCircle size={17} weight="duotone" aria-hidden="true" />
                      <div>
                        <strong>{t("Pengingat Hari ke-7 ({0})", t(project.name))}</strong>
                        <small>{t(health.monitoringPrompts[0])}</small>
                      </div>
                    </div>
                  )}

                  <p className="tm-monitor-prompt">{t(health.monitoringPrompts[0])}</p>

                  {(() => {
                    const safeInFour = recentFourWeeks.filter((entry) => entry.status === "safe").length;
                    const fillPct = (Math.max(0, Math.min(3, recentFourWeeks.length - 1)) / 3) * 100;
                    return (
                      <div className="tm-cycle-card" aria-label={t("Riwayat pantau 4 minggu terakhir")}>
                        <div className="tm-cycle-head">
                          <div>
                            <strong>{t("Siklus 4 Minggu")}</strong>
                            <small>
                              {latestMonitor ? t("Terakhir: {0} ({1})", new Date(latestMonitor.at).toLocaleDateString(numberLocale(), {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                  }), latestMonitor.status === "safe" ? t("Aman") : t("Ada genangan")) : t("Belum ada catatan cek")}
                            </small>
                          </div>
                          <span className={`tm-cycle-count ${safeInFour > 0 ? "is-teal" : ""}`}>{t("{0}/4 aman", safeInFour)}</span>
                        </div>
                        <div className="tm-cycle-rail">
                          <div className="tm-cycle-line" aria-hidden="true">
                            <span className="tm-cycle-line-fill" style={{ width: `${fillPct}%` }} />
                          </div>
                          {[0, 1, 2, 3].map((idx) => {
                            const entry = recentFourWeeks[idx];
                            const state = entry ? entry.status : "empty";
                            return (
                              <div key={idx} className={`tm-cycle-step is-${state}`}>
                                <span className="tm-cycle-node" aria-hidden="true">
                                  {state === "safe" ? (
                                    <Check size={13} weight="bold" />
                                  ) : state === "issue" ? (
                                    "!"
                                  ) : null}
                                </span>
                                <small>{t("M{0}", idx + 1)}</small>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}

                  <div className="tm-monitor-actions">
                    <button
                      type="button"
                      className="tm-btn-pale tm-flex-1"
                      onClick={() => handleMonitoringAction("safe")}
                    >
                      <CheckCircle size={15} weight="duotone" aria-hidden="true" />
                      <span>{t("Aman minggu ini")}</span>
                    </button>
                    <button
                      type="button"
                      className="tm-btn-secondary"
                      onClick={() => handleMonitoringAction("issue")}
                    >
                      <span>{t("Ada genangan")}</span>
                    </button>
                  </div>

                  {latestMonitor?.status === "issue" && (
                    <div className="tm-monitor-emergency">
                      <strong>{t("Langkah bereskan cepat:")}</strong>
                      <ul className="tm-health-list">
                        {health.emergencySteps.map((step) => (
                          <li key={step}>{t(step)}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="tm-monitor-utils">
                    <button
                      type="button"
                      className="tm-link-btn"
                      onClick={() => void handleActivateNativeNotif()}
                    >
                      <BellRinging size={14} weight="duotone" aria-hidden="true" />
                      <span>{t("Aktifkan Notif HP")}</span>
                    </button>
                    <button type="button" className="tm-link-btn" onClick={handleSimulateReminder}>
                      <BellRinging size={14} weight="duotone" aria-hidden="true" />
                      <span>{t("Coba Notif 7 Hari")}</span>
                    </button>
                  </div>
                  {nativeNotifStatus && (
                    <small className="tm-inline-feedback" role="status">
                      {t(nativeNotifStatus)}
                    </small>
                  )}
                </div>
              )}

              {enabledComponents.length > 0 && (
                <div>
                  <span className="tm-list-label">{t("Solusi dalam rencana ({0})", enabledComponents.length)}</span>
                  <div className="tm-list-group">
                    {enabledComponents.map((c) => {
                      const vals = componentEditorValues(
                        {
                          ...project,
                          components: selected.definition.components,
                          parameters: [
                            ...project.parameters.filter(
                              (p) => !selected.definition.parameters.some((sp) => sp.id === p.id),
                            ),
                            ...selected.definition.parameters,
                          ],
                        },
                        c.id,
                        scenario,
                      );
                      return (
                        <div key={c.id} className="tm-list-row is-dense">
                          <div className="tm-row-main">
                            <strong>{t(c.name)}</strong>
                          </div>
                          <b className="tm-val">
                            {vals?.capacity.text ? `${fmt(Number(vals.capacity.text))} m³` : "?"}
                            {vals?.cost.text ? ` / ${money(Number(vals.cost.text))}` : ""}
                          </b>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <button type="button" className="tm-check-jump-row" onClick={() => setSubTab("checks")}>
                <div>
                  <strong>{t("Cek Kesiapan & Kesehatan")}</strong>
                  <small>
                    {totalCheckCount > 0 ? t("{0} poin perlu dipastikan sebelum & sesudah pasang", totalCheckCount) : t("Semua pemeriksaan utama sudah lengkap")}
                  </small>
                </div>
                <span className="tm-badge is-neutral">{t("Buka Cek")}</span>
              </button>

              <div className="tm-note-block">
                <label className="tm-label" htmlFor="tm-decision-note">{t("Catatan Alasan Pilihan")}</label>
                <textarea
                  id="tm-decision-note"
                  rows={3}
                  value={selected.decisionNote}
                  onChange={(e) =>
                    onUpdateProject({
                      ...project,
                      selectedPlan: { ...selected, decisionNote: e.target.value },
                    })}
                  placeholder={t("Catatan singkat alasan memilih paket ini (opsional)...")}
                />
              </div>
            </div>
          )}

          {subTab === "checks" && (
            <div className="tm-pane-stack">
              {health && health.checklistItems.length > 0 && (
                <div>
                  <span className="tm-list-label">{t("Cek Kesehatan Lingkungan (Prioritas)")}</span>
                  <div className="tm-list-group">
                    {health.checklistItems.map((item) => (
                      <div key={item.id} className="tm-list-row">
                        <div className="tm-row-main">
                          <strong>{t(item.label)}</strong>
                          <small>{t(item.message)}</small>
                        </div>
                        <button
                          type="button"
                          className="tm-pill-action"
                          onClick={() => {
                            if (item.targetId && onInspectTarget) {
                              onInspectTarget(item.targetTab === "site" ? "lahan" : "solusi", item.targetId);
                            } else if (item.targetTab === "site" && onGoSite) {
                              onGoSite();
                            } else {
                              onGoSolutions();
                            }
                          }}
                        >{t("Tinjau")}</button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <span className="tm-list-label">{t("Cek Teknis Utama")}</span>
                <div className="tm-list-group">
                  {checks.length === 0 ? (
                    <div className="tm-list-row">
                      <div className="tm-row-main">
                        <strong>{t("Data teknis utama lengkap")}</strong>
                        <small>{t("Pastikan ukuran dan kondisi lokasi dicek sebelum pembangunan.")}</small>
                      </div>
                      <span className="tm-badge is-teal">{t("Siap")}</span>
                    </div>
                  ) : (
                    checks.slice(0, 2).map((item) => (
                      <div key={item.id} className="tm-list-row">
                        <div className="tm-row-main">
                          <strong>{t(item.label)}</strong>
                          <small>{t(item.message)}</small>
                        </div>
                        <button
                          type="button"
                          className="tm-pill-action"
                          onClick={() => inspectTechnicalCheck(item.message)}
                        >{t("Tinjau")}</button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {checks.length > 2 && (
                <details className="tm-more-checks">
                  <summary>
                    <span className="tm-more-checks-left">
                      <span>{t("Cek teknis lainnya")}</span>
                      <span className="tm-badge is-teal">{checks.length - 2}</span>
                    </span>
                    <CaretDown size={15} weight="bold" className="tm-caret" aria-hidden="true" />
                  </summary>
                  <div className="tm-details-body">
                    <div className="tm-list-group">
                      {checks.slice(2).map((item) => (
                        <div key={item.id} className="tm-list-row">
                          <div className="tm-row-main">
                            <strong>{t(item.label)}</strong>
                            <small>{t(item.message)}</small>
                          </div>
                          <button type="button" className="tm-pill-action" onClick={onGoSolutions}>{t("Tinjau")}</button>
                        </div>
                      ))}
                    </div>
                  </div>
                </details>
              )}
            </div>
          )}

          {subTab === "proof" && (
            <div className="tm-pane-stack">
              <div className="tm-list-group">
                {project.scenarios.map((s) => {
                  const mm = readInput(project, s.rainfall, s.id);
                  return (
                    <div key={s.id} className="tm-list-row">
                      <div className="tm-row-main">
                        <strong>{t(s.name)}</strong>
                        <small>{t(evidenceLabel(mm.evidence))}</small>
                      </div>
                      <b className="tm-val">{mm.text ? `${mm.text} mm` : t("UNKNOWN")}</b>
                    </div>
                  );
                })}
                {project.zones.map((z) => {
                  const coeff = project.parameters.find((p) => p.id === z.coefficient.id);
                  const area = project.parameters.find((p) => p.id === z.area.id)?.value;
                  return (
                    <div key={z.id} className="tm-list-row">
                      <div className="tm-row-main">
                        <strong>{t(z.name)}</strong>
                        <small>
                          {z.surface ? t(surfaceLabels[z.surface]) : "?"} ({t(evidenceLabel(coeff?.evidence ?? "UNKNOWN"))})
                        </small>
                      </div>
                      <b className="tm-val">
                        {area !== null && area !== undefined ? `${fmt(area)} m²` : "?"} C {coeff?.value ?? "?"}
                      </b>
                    </div>
                  );
                })}
                {enabledComponents.map((c) => {
                  const vals = componentEditorValues(
                    {
                      ...project,
                      components: selected.definition.components,
                      parameters: [
                        ...project.parameters.filter(
                          (p) => !selected.definition.parameters.some((sp) => sp.id === p.id),
                        ),
                        ...selected.definition.parameters,
                      ],
                    },
                    c.id,
                    scenario,
                  );
                  return (
                    <div key={c.id} className="tm-list-row">
                      <div className="tm-row-main">
                        <strong>{t(c.name)}</strong>
                        <small>{vals?.cost.text ? money(Number(vals.cost.text)) : "?"} / {vals?.area.text || "?"} m²</small>
                      </div>
                      <b className="tm-val">{vals?.capacity.text || "?"} m³</b>
                    </div>
                  );
                })}
              </div>
              <span className="tm-list-label">{t("Rujukan Kesehatan Lingkungan")}</span>
              <div className="tm-list-group">
                <div className="tm-list-row is-top">
                  <div className="tm-row-main">
                    <strong>{t("Kemenkes RI — PSN 3M Plus (DBD)")}</strong>
                    <small>{t("Siklus telur hingga nyamuk Aedes aegypti dewasa berlangsung 7–10 hari; kuras & cek wadah air minimal tiap 7 hari serta tutup rapat.")}</small>
                  </div>
                </div>
                <div className="tm-list-row is-top">
                  <div className="tm-row-main">
                    <strong>{t("Kemenkes RI — Pencegahan Leptospirosis")}</strong>
                    <small>{t("Hindari kontak langsung kulit dengan genangan atau lumpur sisa banjir; gunakan sepatu bot dan sarung tangan karet saat membersihkan saluran.")}</small>
                  </div>
                </div>
                <div className="tm-list-row is-top">
                  <div className="tm-row-main">
                    <strong>{t("WHO — Rainwater Harvesting Hygiene")}</strong>
                    <small>{t("Tangki non-minum wajib memakai tutup rapat, kasa anti-nyamuk ≤ 1 mm, pembuang air hujan pertama (first-flush), dan tanda bukan air minum.")}</small>
                  </div>
                </div>
              </div>
              <p className="tm-quiet-footnote">{t("Pra-perencanaan neraca air persil & skrining lingkungan. Bukan diagnosis medis atau uji lab kualitas air; uji tanah lapangan tetap diperlukan sebelum konstruksi.")}</p>
            </div>
          )}
        </div>

        {shareStatus && (
          <div className="tm-inline-feedback is-dock" role="status">
            {t(shareStatus)}
          </div>
        )}
        <div className="tm-docked-dual">
          <button type="button" className="tm-btn-secondary" onClick={onGoPackages}>{t("Ganti")}</button>
          <button
            type="button"
            className="tm-btn-pale"
            onClick={() => void handleShareSummary()}
            aria-label={t("Bagikan ringkasan ke WhatsApp")}
          >
            <ShareNetwork size={16} weight="duotone" aria-hidden="true" />
            <span>{t("Bagikan")}</span>
          </button>
          <button type="button" className="tm-btn-primary tm-flex-1" onClick={onOpenReportDialog}>
            <DownloadSimple size={17} weight="duotone" aria-hidden="true" />
            <span>{t("Unduh PDF")}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
