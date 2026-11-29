import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BellRinging,
  CaretDown,
  Check,
  Compass,
  DownloadSimple,
  FileText,
  FirstAidKit,
  FloppyDisk,
  FolderOpen,
  House,
  LockSimple,
  MapTrifold,
  Sliders,
  Stack,
  X,
} from "@phosphor-icons/react";
import type { ProjectV2 } from "../../domain/projectV2";
import { alternativeSearch } from "../shared/productionBridge";
import { useGoldenProject } from "../shared/useGoldenProject";
import { workflowReadiness } from "../../domain/workflowReadiness";
import { ProjectReportDialog } from "../6-plan/ProjectReportDialog";
import { downloadBlob } from "../../report/reportHtml";
import { TirtaNavigator } from "../navigator/TirtaNavigator";
import { useTirtaNavigator } from "../navigator/useTirtaNavigator";
import {
  AnimatePresence,
  DirectionalPane,
  MobileMotionProvider,
  MOBILE_EASE,
  MorphText,
  m,
} from "./mobileMotion";
import { TirtaMark } from "./mobileIcons";
import { MobileSheet } from "./MobileSheet";
import { MobileHomeScreen } from "./MobileHomeScreen";
import { MobileMonitorHub } from "./MobileMonitorHub";
import { MobileGuideTab } from "./MobileGuideTab";
import { MobileSiteRainTab } from "./MobileSiteRainTab";
import { MobileSolutionsTab } from "./MobileSolutionsTab";
import { MobilePackagesTab } from "./MobilePackagesTab";
import { MobileReportTab } from "./MobileReportTab";

export type MobileTab = "home" | "pantau" | "panduan" | "lahan" | "solusi" | "paket" | "laporan";

const TAB_ORDER: Record<MobileTab, number> = {
  pantau: 0,
  home: 1,
  panduan: 2,
  lahan: 10,
  solusi: 11,
  paket: 12,
  laporan: 13,
};

function MobileNavigatorSheet({
  project,
  scenario,
  onUpdateProject,
  onSelectTab,
  onToast,
  onClose,
}: {
  project: ProjectV2;
  scenario: string;
  onUpdateProject: (p: ProjectV2, message?: string) => void;
  onSelectTab: (tab: MobileTab) => void;
  onToast: (text: string, kind?: "success" | "info" | "warning") => void;
  onClose: () => void;
}) {
  const navigator = useTirtaNavigator(project, scenario, true);
  return (
    <MobileSheet title="Panduan TIRTA" tall onClose={onClose}>
      <div className="tm-navigator-wrap">
        <TirtaNavigator
          project={project}
          navigator={navigator}
          scenario={scenario}
          mobileMode
          onProject={(p) => onUpdateProject(p)}
          onNavigate={(destination) => {
            onClose();
            if (destination === "studio" || destination === "rain") onSelectTab("lahan");
            else if (destination === "interventions") onSelectTab("solusi");
            else if (destination === "alternatives") onSelectTab("paket");
            else if (destination === "impact") onSelectTab("laporan");
            else onSelectTab("home");
          }}
          onTool={(fact) => {
            const action = navigator.tool(fact);
            onClose();
            if (action.destination === "studio" || action.destination === "rain") onSelectTab("lahan");
            else if (action.destination === "interventions") onSelectTab("solusi");
            else if (action.destination === "alternatives") onSelectTab("paket");
            else if (action.destination === "impact") onSelectTab("laporan");
            onToast(fact.why, "info");
          }}
        />
      </div>
    </MobileSheet>
  );
}

export function TirtaMobileApp({
  store,
  projectName,
  setProjectName,
  onLoadDemo,
  onLoadBlank,
}: {
  store: ReturnType<typeof useGoldenProject>;
  projectName: string;
  setProjectName: (value: string) => void;
  onLoadDemo: (complete: boolean, uncertainty?: boolean) => Promise<void>;
  onLoadBlank: () => Promise<void>;
}) {
  const { state } = store;
  const { project, scenario, draft } = state;

  const [tab, setTab] = useState<MobileTab>(() => (store.active ? "lahan" : "home"));
  const [slideDir, setSlideDir] = useState(1);
  const [monitorFilterId, setMonitorFilterId] = useState<string | null>(null);
  const [pendingFocus, setPendingFocus] = useState<{ tab: "lahan" | "solusi"; targetId: string } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [navigatorOpen, setNavigatorOpen] = useState(false);
  const [toast, setToast] = useState<{ text: string; kind: "success" | "info" | "warning" } | null>(
    null,
  );

  const showToast = (text: string, kind: "success" | "info" | "warning" = "info") => {
    setToast({ text, kind });
  };

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const switchTab = (next: MobileTab) => {
    if (next === tab) return;
    setSlideDir(TAB_ORDER[next] >= TAB_ORDER[tab] ? 1 : -1);
    setTab(next);
  };

  const search = useMemo(
    () => (store.active ? alternativeSearch(project, scenario) : null),
    [store.active, project, scenario],
  );
  const readiness = useMemo(
    () => (store.active && search ? workflowReadiness(project, scenario, search) : null),
    [store.active, project, scenario, search],
  );

  const effectiveTab: MobileTab =
    tab === "pantau" || tab === "panduan" ? tab : !store.active ? "home" : tab;

  const syncedProjects = useMemo(
    () =>
      store.projects.map((item) =>
        store.active && item.id === project.id
          ? { ...item, name: project.name, zoneCount: project.zones.length }
          : item,
      ),
    [store.projects, store.active, project.id, project.name, project.zones.length],
  );
  const monitorableCount = syncedProjects.filter((p) => p.zoneCount > 0).length;

  const updateProject = (nextProject: typeof project, message?: string) => {
    try {
      store.update({ project: nextProject });
      if (message) showToast(message, "success");
    } catch (cause) {
      showToast(cause instanceof Error ? cause.message : "Perubahan belum tersimpan.", "warning");
    }
  };

  const handleLoadDemo = async (complete: boolean, uncertainty = false) => {
    await onLoadDemo(complete, uncertainty);
    switchTab("lahan");
    if (uncertainty) {
      showToast("Perhatikan bagian bertanda Lengkapi.", "info");
    }
  };

  const handleLoadBlank = async () => {
    if (!projectName.trim()) {
      showToast("Isi nama proyek terlebih dahulu.", "warning");
      return;
    }
    await onLoadBlank();
    switchTab("lahan");
  };

  const handleOpenProject = async (id: string, initialTab: "lahan" | "laporan" = "lahan") => {
    try {
      await store.open(id);
      switchTab(initialTab);
      setMenuOpen(false);
    } catch (cause) {
      showToast(String(cause), "warning");
    }
  };

  const handleImportBackup = async (file: File) => {
    try {
      const warnings = await store.importBackup(file);
      switchTab("lahan");
      setMenuOpen(false);
      showToast(warnings.join(" ") || "Cadangan proyek dibuka.", "success");
    } catch (cause) {
      showToast(String(cause), "warning");
    }
  };

  const handleDownloadBackup = async () => {
    try {
      const text = await store.exportBackup();
      await downloadBlob(new Blob([text], { type: "application/json" }), "TIRTA-proyek.tirta.json");
      showToast("Cadangan .tirta.json disimpan.", "success");
    } catch (cause) {
      showToast(String(cause), "warning");
    }
  };

  const handleSaveManual = async () => {
    try {
      await store.save();
      await store.refresh();
      showToast("Proyek tersimpan.", "success");
      setMenuOpen(false);
    } catch (cause) {
      showToast(String(cause), "warning");
    }
  };

  const paketCount = search ? search.rows.filter((r) => r.plan.components.some((c) => c.enabled)).length : 0;
  const lahanReady = store.active && project.zones.length > 0 && (readiness?.rain.length ?? 1) === 0;
  const solusiReady =
    store.active && project.components.some((c) => c.enabled && c.family !== "permeable") && paketCount > 0;
  const laporanReady = store.active && !!project.selectedPlan;

  const step2Unlocked = lahanReady || project.components.some((c) => c.family !== "permeable");
  const step3Unlocked = step2Unlocked && paketCount > 0;
  const step4Unlocked = step3Unlocked && laporanReady;

  const goToStep = (target: "lahan" | "solusi" | "paket" | "laporan") => {
    if (target === "solusi" && !step2Unlocked) {
      showToast("Selesaikan langkah 1 (Lahan & Hujan) terlebih dahulu.", "warning");
      return;
    }
    if (target === "paket" && !step3Unlocked) {
      const hasAnySol = project.components.some((c) => c.enabled && c.family !== "permeable");
      const missingLimits =
        state.limits.budget === null || state.limits.land === null;
      const realReason =
        search?.issues[0] ?? search?.excluded[0]?.reasons[0] ?? null;
      showToast(
        !hasAnySol
          ? "Lengkapi minimal 1 solusi di langkah 2 terlebih dahulu."
          : missingLimits
            ? "Atur Batas biaya & lahan terlebih dahulu untuk membuka tab Paket."
            : realReason || "Lengkapi data solusi & batas agar paket bisa dibandingkan.",
        "warning",
      );
      return;
    }
    if (target === "laporan" && !step4Unlocked) {
      showToast("Pilih satu paket di langkah 3 terlebih dahulu.", "warning");
      return;
    }
    switchTab(target);
  };

  const navSteps = [
    { id: "lahan" as const, num: "1", label: "Lahan", Icon: MapTrifold, unlocked: true, done: lahanReady },
    { id: "solusi" as const, num: "2", label: "Solusi", Icon: Sliders, unlocked: step2Unlocked, done: solusiReady },
    { id: "paket" as const, num: "3", label: "Paket", Icon: Stack, unlocked: step3Unlocked, done: laporanReady },
    { id: "laporan" as const, num: "4", label: "Laporan", Icon: FileText, unlocked: step4Unlocked, done: laporanReady },
  ];

  const activeIdx = Math.max(
    0,
    navSteps.findIndex((s) => s.id === effectiveTab),
  );
  const doneBoundary = lahanReady ? (solusiReady ? (laporanReady ? 3 : 2) : 1) : 0;
  const progressPct = Math.min(100, (Math.max(activeIdx, doneBoundary) / 3) * 100);

  return (
    <MobileMotionProvider>
      <div className="tm-root">
        <AnimatePresence>
          {toast && (
            <m.div
              key="toast"
              className={`tm-toast is-${toast.kind}`}
              role="status"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.18, ease: MOBILE_EASE }}
            >
              <span>{toast.text}</span>
              <button type="button" aria-label="Tutup pemberitahuan" onClick={() => setToast(null)}>
                <X size={14} weight="bold" aria-hidden="true" />
              </button>
            </m.div>
          )}
        </AnimatePresence>

        {effectiveTab === "home" || effectiveTab === "pantau" || effectiveTab === "panduan" ? (
          <div className="tm-screen tm-home-shell">
            <header className="tm-topbar is-sky">
              <div className="tm-topbar-pill">
                <span className="tm-pill-brand-ico">
                  <TirtaMark size={26} />
                </span>
                <strong className="tm-pill-title">
                  <MorphText
                    text={
                      effectiveTab === "home"
                        ? "TIRTA"
                        : effectiveTab === "pantau"
                          ? "Pantau 7 Hari"
                          : "Panduan Siaga"
                    }
                  />
                </strong>
                <AnimatePresence mode="wait" initial={false}>
                  {effectiveTab === "home" ? (
                    <m.span
                      key="top-home"
                      className="tm-hub-pill-count"
                      initial={{ opacity: 0, scale: 0.92 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.92 }}
                      transition={{ duration: 0.16, ease: MOBILE_EASE }}
                    >
                      Siap Pakai
                    </m.span>
                  ) : effectiveTab === "pantau" ? (
                    <m.span
                      key="top-pantau"
                      className="tm-hub-pill-count"
                      initial={{ opacity: 0, scale: 0.92 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.92 }}
                      transition={{ duration: 0.16, ease: MOBILE_EASE }}
                    >
                      {monitorableCount} lokasi
                    </m.span>
                  ) : (
                    <m.span
                      key="top-panduan"
                      className="tm-hub-pill-count"
                      initial={{ opacity: 0, scale: 0.92 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.92 }}
                      transition={{ duration: 0.16, ease: MOBILE_EASE }}
                    >
                      PSN 3M+
                    </m.span>
                  )}
                </AnimatePresence>
              </div>
            </header>

            <DirectionalPane paneKey={effectiveTab} direction={slideDir}>
              {effectiveTab === "home" ? (
                <MobileHomeScreen
                  projectName={projectName}
                  onProjectName={setProjectName}
                  onCreateBlank={handleLoadBlank}
                  onLoadDemo={handleLoadDemo}
                  onOpenProject={handleOpenProject}
                  onOpenMonitor={(id) => {
                    setMonitorFilterId(id);
                    switchTab("pantau");
                  }}
                  onDeleteProject={async (id, revision) => {
                    await store.remove(id, revision);
                    showToast("Proyek dihapus.", "info");
                  }}
                  onImportBackup={handleImportBackup}
                  projects={syncedProjects}
                />
              ) : effectiveTab === "pantau" ? (
            <MobileMonitorHub
              projects={syncedProjects}
              activeProject={store.active ? project : null}
              initialFilterId={monitorFilterId}
              onClearFilter={() => setMonitorFilterId(null)}
              onUpdateActiveProject={(next, msg) => updateProject(next, msg)}
              onRefreshProjects={store.refresh}
              onOpenProject={handleOpenProject}
              onLoadDemo={handleLoadDemo}
              onGoHome={() => switchTab("home")}
              onNotice={showToast}
            />
          ) : (
            <MobileGuideTab onGoHome={() => switchTab("home")} />
          )}
            </DirectionalPane>

          <nav className="tm-orb-dock" aria-label="Menu utama TIRTA">
            <div className="tm-orb-dock-fade" aria-hidden="true" />
            <svg
              className="tm-orb-dock-svg"
              viewBox="0 0 440 68"
              preserveAspectRatio="xMidYMin slice"
              aria-hidden="true"
            >
              <path
                d="M 0,16 L 178.6,16 A 11,11 0 0 1 189.4,25.2 A 31,31 0 0 0 250.6,25.2 A 11,11 0 0 1 261.4,16 L 440,16 L 440,68 L 0,68 Z"
                fill="#ffffff"
              />
              <path
                d="M 0,16 L 178.6,16 A 11,11 0 0 1 189.4,25.2 A 31,31 0 0 0 250.6,25.2 A 11,11 0 0 1 261.4,16 L 440,16"
                fill="none"
                stroke="#cfe5ef"
                strokeWidth="1.2"
              />
            </svg>

            <button
              type="button"
              className="tm-orb-side-btn"
              data-state={effectiveTab === "pantau" ? "active" : "idle"}
              aria-current={effectiveTab === "pantau" ? "page" : undefined}
              onClick={() => {
                setMonitorFilterId(null);
                switchTab("pantau");
              }}
            >
              <span className="tm-nav-icon-wrap" aria-hidden="true">
                <BellRinging size={20} weight={effectiveTab === "pantau" ? "fill" : "duotone"} />
                {monitorableCount > 0 && (
                  <span className="tm-step-chip">{monitorableCount}</span>
                )}
              </span>
              <span>Pantau</span>
            </button>

            <button
              type="button"
              className="tm-orb-center-btn"
              aria-label="Beranda"
              data-state={effectiveTab === "home" ? "active" : "dim"}
              aria-current={effectiveTab === "home" ? "page" : undefined}
              onClick={() => switchTab("home")}
            >
              <span className="tm-orb-core" aria-hidden="true">
                <House size={22} weight={effectiveTab === "home" ? "fill" : "duotone"} />
              </span>
            </button>

            <button
              type="button"
              className="tm-orb-side-btn"
              data-state={effectiveTab === "panduan" ? "active" : "idle"}
              aria-current={effectiveTab === "panduan" ? "page" : undefined}
              onClick={() => switchTab("panduan")}
            >
              <span className="tm-nav-icon-wrap" aria-hidden="true">
                <FirstAidKit size={20} weight={effectiveTab === "panduan" ? "fill" : "duotone"} />
              </span>
              <span>Panduan</span>
            </button>
          </nav>
        </div>
      ) : (
        <div className="tm-screen">
          <header className="tm-topbar is-sky">
            <div className="tm-topbar-pill is-workspace">
              <button
                type="button"
                className="tm-pill-ico-btn is-back"
                aria-label="Kembali ke beranda proyek"
                onClick={() => {
                  void store.save();
                  switchTab("home");
                }}
              >
                <ArrowLeft size={19} weight="bold" aria-hidden="true" />
              </button>

              <m.button
                type="button"
                className="tm-pill-center-title"
                whileTap={{ scale: 0.96 }}
                transition={{ duration: 0.12 }}
                onClick={() => setMenuOpen(true)}
                aria-label="Menu proyek dan cadangan"
              >
                <span className="tm-save-dot" data-state={store.status} aria-hidden="true" />
                <strong><MorphText text={project.name} /></strong>
                <CaretDown size={13} weight="bold" aria-hidden="true" />
              </m.button>

              <button
                type="button"
                className="tm-pill-ico-btn is-nav"
                onClick={() => setNavigatorOpen(true)}
                aria-label="Panduan langkah TIRTA"
              >
                <Compass size={20} weight="duotone" aria-hidden="true" />
              </button>
            </div>
          </header>

          <main className="tm-workspace">
            <DirectionalPane paneKey={effectiveTab} direction={slideDir}>
              {effectiveTab === "lahan" && (
                <MobileSiteRainTab
                  project={project}
                  scenario={scenario}
                  focusZoneId={pendingFocus?.tab === "lahan" ? pendingFocus.targetId : null}
                  onClearFocus={() => setPendingFocus(null)}
                  onUpdateProject={updateProject}
                  onSelectScenario={(sid) => store.update({ scenario: sid })}
                  onNotice={showToast}
                  onNext={() => goToStep("solusi")}
                />
              )}

              {effectiveTab === "solusi" && (
                <MobileSolutionsTab
                  project={project}
                  scenario={scenario}
                  draftIds={draft}
                  focusComponentId={pendingFocus?.tab === "solusi" ? pendingFocus.targetId : null}
                  onClearFocus={() => setPendingFocus(null)}
                  onUpdateProject={updateProject}
                  onNotice={showToast}
                  onNext={() => goToStep("paket")}
                />
              )}

              {effectiveTab === "paket" && (
                <MobilePackagesTab
                  project={project}
                  scenario={scenario}
                  onSelectScenario={(sid) => store.update({ scenario: sid })}
                  onCommitPlan={(next, msg) => {
                    updateProject(next, msg);
                    switchTab("laporan");
                  }}
                  onGoSolutions={() => switchTab("solusi")}
                />
              )}

              {effectiveTab === "laporan" && (
                <MobileReportTab
                  project={project}
                  scenario={scenario}
                  onSelectScenario={(sid) => store.update({ scenario: sid })}
                  onUpdateProject={updateProject}
                  onGoSite={() => switchTab("lahan")}
                  onGoPackages={() => switchTab("paket")}
                  onGoSolutions={() => switchTab("solusi")}
                  onInspectTarget={(targetTab, targetId) => {
                    setPendingFocus({ tab: targetTab, targetId });
                    switchTab(targetTab);
                  }}
                  onOpenReportDialog={() => setReportOpen(true)}
                />
              )}
            </DirectionalPane>
          </main>

          <nav className="tm-bottom-nav" aria-label="Tahapan perencanaan TIRTA">
            <div className="tm-stepper-track" aria-hidden="true">
              <div className="tm-stepper-fill" style={{ width: `${progressPct}%` }} />
            </div>
            {navSteps.map((step) => {
              const isActive = effectiveTab === step.id;
              const state = isActive
                ? "active"
                : !step.unlocked
                  ? "locked"
                  : step.done
                    ? "done"
                    : "unlocked";
              const StepIcon = step.Icon;
              return (
                <button
                  key={step.id}
                  type="button"
                  data-state={state}
                  aria-current={isActive ? "page" : undefined}
                  aria-disabled={!step.unlocked ? "true" : undefined}
                  onClick={() => goToStep(step.id)}
                >
                  <span className="tm-nav-icon-wrap" aria-hidden="true">
                    <StepIcon size={20} weight="duotone" />
                    <span className="tm-step-chip">
                      {state === "done" ? (
                        <Check size={9} weight="bold" />
                      ) : state === "locked" ? (
                        <LockSimple size={9} weight="bold" />
                      ) : (
                        step.num
                      )}
                    </span>
                  </span>
                  <span>{step.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      )}

      {menuOpen && (
        <MobileSheet
          title={project.name}
          onClose={() => setMenuOpen(false)}
        >
          <div className="tm-list-group">
            <button type="button" className="tm-menu-row" onClick={() => void handleSaveManual()}>
              <FloppyDisk size={19} weight="duotone" aria-hidden="true" />
              <div>
                <strong>Simpan Proyek</strong>
                <small>{store.status === "saved" ? "Tersimpan otomatis" : "Menunggu simpan"}</small>
              </div>
            </button>

            <button type="button" className="tm-menu-row" onClick={() => void handleDownloadBackup()}>
              <DownloadSimple size={19} weight="duotone" aria-hidden="true" />
              <div>
                <strong>Unduh Cadangan (.tirta.json)</strong>
                <small>Simpan berkas proyek ke perangkat</small>
              </div>
            </button>

            <label className="tm-menu-row">
              <FolderOpen size={19} weight="duotone" aria-hidden="true" />
              <div>
                <strong>Impor Berkas Cadangan</strong>
                <small>Buka berkas .json sebagai proyek baru</small>
              </div>
              <input
                className="tm-sr-only"
                type="file"
                accept=".json,.tirta.json"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void handleImportBackup(file);
                }}
              />
            </label>

            <button
              type="button"
              className="tm-menu-row"
              onClick={() => {
                setMenuOpen(false);
                switchTab("home");
              }}
            >
              <Stack size={19} weight="duotone" aria-hidden="true" />
              <div>
                <strong>Beranda Proyek ({store.projects.length})</strong>
                <small>Buat proyek baru atau pindah proyek</small>
              </div>
            </button>
          </div>
        </MobileSheet>
      )}

      {navigatorOpen && (
        <MobileNavigatorSheet
          project={project}
          scenario={scenario}
          onUpdateProject={updateProject}
          onSelectTab={switchTab}
          onToast={showToast}
          onClose={() => setNavigatorOpen(false)}
        />
      )}

      {reportOpen && (
        <ProjectReportDialog
          project={project}
          scenario={scenario}
          onBackup={store.exportBackup}
          onClose={() => setReportOpen(false)}
        />
      )}
      </div>
    </MobileMotionProvider>
  );
}
