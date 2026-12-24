import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BellRinging,
  CaretRight,
  Check,
  CheckCircle,
  FileText,
  MapTrifold,
  PlayCircle,
  ShieldCheck,
  WarningCircle,
} from "@phosphor-icons/react";
import {
  assessEnvironmentalHealth,
  recordMonitoringCheck,
} from "../../domain/environmentalHealth";
import { evaluatePlan } from "../../domain/planningEngine";
import { projectV2Schema, type ProjectV2 } from "../../domain/projectV2";
import type { ProjectSummary } from "../../persistence/ProjectRepository";
import { openGoldenPersistence } from "../shared/persistenceBridge";
import { evaluate, evaluationFromBalance, fmt } from "../shared/productionBridge";
import { DirectionalPane, m } from "./mobileMotion";
import { scheduleWeeklyNativeReminder } from "./nativeAlerts";
import { numberLocale, t } from "../../i18n";
import { ForecastCard } from "../forecast/ForecastCard";
import { useWideLayout } from "../shared/useWideLayout";

export function MobileMonitorHub({
  projects,
  activeProject,
  initialFilterId,
  onClearFilter,
  onUpdateActiveProject,
  onRefreshProjects,
  onOpenProject,
  onLoadDemo,
  onGoHome,
  onNotice,
}: {
  projects: ProjectSummary[];
  activeProject: ProjectV2 | null;
  initialFilterId: string | null;
  onClearFilter: () => void;
  onUpdateActiveProject: (next: ProjectV2, message?: string) => void;
  onRefreshProjects: () => Promise<void>;
  onOpenProject: (id: string, initialTab?: "lahan" | "laporan") => Promise<void> | void;
  onLoadDemo: (complete: boolean, uncertainty?: boolean) => Promise<void> | void;
  onGoHome: () => void;
  onNotice: (text: string, kind?: "success" | "info" | "warning") => void;
}) {
  const [loadedMap, setLoadedMap] = useState<Record<string, { project: ProjectV2; revision: number }>>({});
  const [loading, setLoading] = useState(true);
  const wide = useWideLayout();
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(() => initialFilterId);

  const projectIdsKey = useMemo(() => projects.map((p) => `${p.id}:${p.revision}`).join("|"), [projects]);

  useEffect(() => {
    let cancelled = false;
    void openGoldenPersistence()
      .then(async ({ repository }) => {
        const entries = await Promise.all(
          projects.map(async (item) => {
            try {
              const r = await repository.read(item.id);
              return r.project && !r.recovered
                ? ([item.id, { project: r.project, revision: r.storageRevision }] as const)
                : null;
            } catch {
              return null;
            }
          }),
        );
        if (cancelled) return;
        const nextMap: Record<string, { project: ProjectV2; revision: number }> = {};
        for (const e of entries) {
          if (e) nextMap[e[0]] = e[1];
        }
        setLoadedMap(nextMap);
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [projectIdsKey, projects]);

  const monitorItems = useMemo(() => {
    return projects
      .map((summary) => {
        const isCurrentActive = activeProject?.id === summary.id;
        const stored = loadedMap[summary.id];
        const proj = isCurrentActive ? activeProject : stored?.project ?? null;
        if (!proj || proj.zones.length === 0) return null;

        const scenarioId = proj.scenarios[0]?.id ?? "";
        const selectedDef = proj.selectedPlan?.definition ?? null;
        let evalResult = null;
        if (selectedDef && scenarioId) {
          const res = evaluatePlan(proj, selectedDef, scenarioId);
          evalResult = res.ok ? evaluationFromBalance(proj, scenarioId, res.value) : null;
        } else if (scenarioId) {
          const enabledIds = proj.components.filter((c) => c.enabled).map((c) => c.id);
          evalResult = evaluate(proj, scenarioId, enabledIds);
        }

        const health = assessEnvironmentalHealth(proj, selectedDef, scenarioId, {
          baselineM3: evalResult?.baseline.runoffM3 ?? null,
          residualM3: evalResult?.residual ?? null,
        });

        return {
          summary,
          project: proj,
          revision: stored?.revision ?? summary.revision,
          isActive: isCurrentActive,
          health,
          residualM3: evalResult?.residual ?? null,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [projects, activeProject, loadedMap]);

  const activeMonitorItem =
    monitorItems.length === 1
      ? monitorItems[0]!
      : selectedProjectId
        ? monitorItems.find((item) => item.project.id === selectedProjectId) ?? null
        : null;

  const safeProjectsCount = monitorItems.filter((x) => x.health.status === "aman").length;
  const attentionCount = monitorItems.length - safeProjectsCount;

  const handleQuickLog = async (
    item: (typeof monitorItems)[number],
    status: "safe" | "issue",
  ) => {
    const note = status === "safe" ? t("Cek 7 hari via Pantau: tidak ditemukan jentik dan area bebas genangan berisiko.") : t("Perlu tindak lanjut: ditemukan genangan / potensi sarang jentik saat cek.");
    const updated = projectV2Schema.parse(recordMonitoringCheck(item.project, status, note));
    const msg =
      status === "safe"
        ? `Cek minggu ini (${item.project.name}) dicatat aman.`
        : `Temuan genangan (${item.project.name}) dicatat. Cek langkah perbaikan.`;

    try {
      if (item.isActive) {
        onUpdateActiveProject(updated, t(msg));
        setLoadedMap((prev) => ({
          ...prev,
          [updated.id]: { project: updated, revision: item.revision },
        }));
      } else {
        const { repository } = await openGoldenPersistence();
        const latest = await repository.read(updated.id);
        const saved = await repository.save(updated, latest.storageRevision);
        setLoadedMap((prev) => ({
          ...prev,
          [saved.id]: { project: saved, revision: saved.revision },
        }));
        await onRefreshProjects();
        onNotice(t(msg), status === "safe" ? "success" : "warning");
      }
    } catch (err) {
      onNotice(err instanceof Error ? t(err.message) : t("Gagal menyimpan catatan pantau."), "warning");
    }
  };

  const handleNotif = async (item: (typeof monitorItems)[number]) => {
    const prompt =
      item.health.monitoringPrompts[0] ??
      "Periksa talang, tutup tangki, dan area rawan genangan tiap 7 hari.";
    const res = await scheduleWeeklyNativeReminder(item.project.name, prompt);
    onNotice(t(res.message), res.ok ? "success" : "info");
  };

  const forecast = <ForecastCard project={(activeMonitorItem ?? monitorItems[0])?.project ?? null} />;

  return (
    <div className="tm-screen-body tm-monitor-hub">
      <section className="tm-home-stage tm-hub-stage" aria-label={t("Ringkasan pemantauan lokasi")}>
        <div className="tm-brand-pitch tm-hub-pitch">
          <h1>{t("Pantau Bebas Jentik")}</h1>
          <p>{t("Cek rutin tiap 7 hari agar halaman tetap bebas jentik & genangan.")}</p>
        </div>

        <div className="tm-hub-summary-strip" role="status">
          <div className="tm-hub-stat-cell">
            <span>{t("Dipantau")}</span>
            <strong>{monitorItems.length}</strong>
          </div>
          <div className="tm-hub-stat-cell is-teal">
            <span>{t("Aman")}</span>
            <strong>{safeProjectsCount}</strong>
          </div>
          <div className="tm-hub-stat-cell is-warn">
            <span>{t("Perlu cek")}</span>
            <strong>{attentionCount}</strong>
          </div>
        </div>
        {wide && forecast}
      </section>

      <div className="tm-home-sheet tm-hub-sheet">
        {monitorItems.length > 1 && activeMonitorItem && (
          <div className="tm-hub-back-row">
            <button
              type="button"
              className="tm-hub-back-btn"
              onClick={() => {
                setSelectedProjectId(null);
                onClearFilter();
              }}
            >
              <ArrowLeft size={15} weight="bold" aria-hidden="true" />
              <span>{t("Pilih proyek lain")}</span>
            </button>
          </div>
        )}

        <div className="tm-scroll-area">
          <DirectionalPane
            paneKey={activeMonitorItem
                ? activeMonitorItem.project.id
                : monitorItems.length === 0
                  ? "empty"
                  : "picker"}
            direction={activeMonitorItem ? 1 : -1}
            className="tm-pane-stack"
          >
          {loading && monitorItems.length === 0 ? (
            <div className="tm-empty-box">
              <p>{t("Memuat daftar pemantauan proyek…")}</p>
            </div>
          ) : monitorItems.length === 0 ? (
            <div className="tm-empty-box">
              <BellRinging size={28} weight="duotone" aria-hidden="true" />
              <strong>{t("Belum ada lokasi yang siap dipantau")}</strong>
              <p>{t("Buat proyek dan catat minimal satu area lahan di Beranda, atau buka contoh lahan 200 m².")}</p>
              <div className="tm-hub-empty-actions">
                <button type="button" className="tm-btn-primary" onClick={onGoHome}>
                  <span>{t("Ke Beranda")}</span>
                </button>
                <button
                  type="button"
                  className="tm-btn-pale"
                  onClick={() => void onLoadDemo(true, false)}
                >
                  <PlayCircle size={16} weight="duotone" aria-hidden="true" />
                  <span>{t("Buka Contoh")}</span>
                </button>
              </div>
            </div>
          ) : !activeMonitorItem ? (
            <div className="tm-pane-stack">
              <div className="tm-hub-picker-head">
                <strong>{t("Pilih proyek untuk dipantau")}</strong>
                <small>{t("Ketuk salah satu lokasi untuk cek 7 hari & catatan genangan.")}</small>
              </div>
              <div className="tm-hub-picker-list" aria-label={t("Pilih proyek untuk dipantau")}>
                {monitorItems.map((item) => {
                  const { project: proj, health } = item;
                  const logs = proj.health?.monitoring?.logs ?? [];
                  const safeCount = logs.slice(0, 4).filter((x) => x.status === "safe").length;
                  const latest = logs[0] ?? null;
                  return (
                    <button
                      key={proj.id}
                      type="button"
                      className="tm-hub-pick-card"
                      onClick={() => setSelectedProjectId(proj.id)}
                    >
                      <div className="tm-hub-pick-main">
                        <div className="tm-hub-pick-top">
                          <strong>{t(proj.name)}</strong>
                          <span className={`tm-badge is-${health.tone}`}>{t(health.statusLabel)}</span>
                        </div>
                        <small>{t("{0} area · {1}/4 aman{2}", proj.zones.length, safeCount, latest ? t(" · Cek {0}", new Date(latest.at).toLocaleDateString(numberLocale(), {
                                day: "numeric",
                                month: "short",
                              })) : t(" · Belum dicek"))}</small>
                      </div>
                      <CaretRight size={17} weight="bold" className="tm-hub-pick-chevron" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="tm-pane-stack">
              {[activeMonitorItem].map((item) => {
                const { project: proj, health } = item;
                const logs = proj.health?.monitoring?.logs ?? [];
                const recentFour = [...logs].slice(0, 4).reverse();
                const latest = logs[0] ?? null;

                return (
                  <article key={proj.id} className="tm-monitor-hub-card">
                    <div className="tm-hub-card-head">
                      <div>
                        <strong>{t(proj.name)}</strong>
                        <small>{t("{0} area{1}", proj.zones.length, item.residualM3 !== null ? t(" · sisa {0} m³", fmt(item.residualM3)) : "")}</small>
                      </div>
                      <span className={`tm-badge is-${health.tone}`}>
                        <ShieldCheck size={12} weight="duotone" aria-hidden="true" />
                        <span>{t(health.statusLabel)}</span>
                      </span>
                    </div>

                    {health.beforeLabel && (
                      <div className="tm-health-progress">
                        <span>{t(health.beforeLabel)}</span>
                        <span aria-hidden="true">→</span>
                        <b>{t("Sesudah solusi: {0}", t(health.statusLabel))}</b>
                      </div>
                    )}

                    <p className="tm-hub-prompt">
                      {t(health.monitoringPrompts[0]) ?? t("Periksa talang, tutup tangki, dan area rawan genangan tiap 7 hari.")}
                    </p>

                    {(() => {
                      const safeInFour = recentFour.filter((entry) => entry.status === "safe").length;
                      const fillPct = (Math.max(0, Math.min(3, recentFour.length - 1)) / 3) * 100;
                      return (
                        <div className="tm-cycle-card" aria-label={t("Riwayat cek 4 minggu {0}", t(proj.name))}>
                          <div className="tm-cycle-head">
                            <div>
                              <strong>{t("Siklus 4 Minggu")}</strong>
                              <small>
                                {latest ? t("Terakhir: {0} ({1})", new Date(latest.at).toLocaleDateString(numberLocale(), {
                                      day: "numeric",
                                      month: "short",
                                      year: "numeric",
                                    }), latest.status === "safe" ? t("Aman") : t("Ada genangan")) : t("Belum ada catatan cek")}
                              </small>
                            </div>
                            <span className={`tm-cycle-count ${safeInFour > 0 ? "is-teal" : ""}`}>{t("{0}/4 aman", safeInFour)}</span>
                          </div>
                          <div className="tm-cycle-rail">
                            <div className="tm-cycle-line" aria-hidden="true">
                              <span className="tm-cycle-line-fill" style={{ width: `${fillPct}%` }} />
                            </div>
                            {[0, 1, 2, 3].map((idx) => {
                              const entry = recentFour[idx];
                              const state = entry ? entry.status : "empty";
                              return (
                                <div key={idx} className={`tm-cycle-step is-${state}`}>
                                  {state !== "empty" ? (
                                    <m.span
                                      key={`${proj.id}-${idx}-${state}`}
                                      className="tm-cycle-node"
                                      aria-hidden="true"
                                      initial={{ scale: 0.72 }}
                                      animate={{ scale: 1 }}
                                      transition={{ type: "spring", stiffness: 500, damping: 28 }}
                                    >
                                      {state === "safe" ? (
                                        <Check size={13} weight="bold" />
                                      ) : (
                                        "!"
                                      )}
                                    </m.span>
                                  ) : (
                                    <span className="tm-cycle-node" aria-hidden="true" />
                                  )}
                                  <small>{t("M{0}", idx + 1)}</small>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}

                    {latest?.status === "issue" && (
                      <div className="tm-monitor-emergency">
                        <small>
                          <WarningCircle size={13} weight="duotone" aria-hidden="true" />{" "}
                          {health.emergencySteps[0]}
                        </small>
                      </div>
                    )}

                    <div className="tm-hub-quick-log">
                      <button
                        type="button"
                        className="tm-btn-pale tm-flex-1"
                        onClick={() => void handleQuickLog(item, "safe")}
                      >
                        <CheckCircle size={15} weight="duotone" aria-hidden="true" />
                        <span>{t("Aman · Bebas Jentik")}</span>
                      </button>
                      <button
                        type="button"
                        className="tm-btn-secondary"
                        onClick={() => void handleQuickLog(item, "issue")}
                      >
                        <span>{t("Ada Genangan")}</span>
                      </button>
                    </div>

                    <div className="tm-hub-actions">
                      <button
                        type="button"
                        className="tm-link-btn"
                        onClick={() => void handleNotif(item)}
                      >
                        <BellRinging size={14} weight="duotone" aria-hidden="true" />
                        <span>{t("Notif 7 Hari")}</span>
                      </button>
                      <button
                        type="button"
                        className="tm-link-btn"
                        onClick={() => void onOpenProject(proj.id, "laporan")}
                      >
                        <FileText size={14} weight="duotone" aria-hidden="true" />
                        <span>{t("Laporan")}</span>
                      </button>
                      <button
                        type="button"
                        className="tm-link-btn"
                        onClick={() => void onOpenProject(proj.id, "lahan")}
                      >
                        <MapTrifold size={14} weight="duotone" aria-hidden="true" />
                        <span>{t("Lahan")}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
          </DirectionalPane>
          {!wide && forecast}
        </div>
      </div>
    </div>
  );
}
