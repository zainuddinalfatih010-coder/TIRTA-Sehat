import { memo, useDeferredValue, useMemo, useState } from "react";
import {
  BellRinging,
  FolderOpen,
  PlayCircle,
  Trash,
} from "@phosphor-icons/react";
import type { ProjectSummary } from "../../persistence/ProjectRepository";
import { currentDemoProject, evaluate, fmt, money, pct } from "../shared/productionBridge";
import { AnimatedInput, SlidingNumber, m } from "./mobileMotion";
import { t } from "../../i18n";
import { DeleteProjectDialog } from "./DeleteProjectDialog";
import { rainOutcome } from "../../domain/rainWhatIf";
import { RainSlider } from "../yard/RainSlider";
import { YardScene } from "../yard/YardScene";
import { buildYard } from "../yard/yardModel";
import "../yard/yard.css";

const DEMO_SOLUTIONS = ["tank", "soak", "garden", "biopori"];

export const MobileHomeScreen = memo(function MobileHomeScreen({
  projectName,
  onProjectName,
  onCreateBlank,
  onLoadDemo,
  onOpenProject,
  onOpenMonitor,
  onDeleteProject,
  onImportBackup,
  projects,
}: {
  projectName: string;
  onProjectName: (value: string) => void;
  onCreateBlank: () => Promise<void> | void;
  onLoadDemo: (complete: boolean, uncertainty?: boolean) => Promise<void> | void;
  onOpenProject: (id: string, initialTab?: "lahan" | "laporan") => Promise<void> | void;
  onOpenMonitor: (id: string) => void;
  onDeleteProject: (id: string, revision: number) => Promise<void> | void;
  onImportBackup: (file: File) => Promise<void> | void;
  projects: ProjectSummary[];
}) {
  const [rainMm, setRainMm] = useState(50);
  const [simSolved, setSimSolved] = useState(true);
  const [pendingDelete, setPendingDelete] = useState<ProjectSummary | null>(null);

  const demoProject = useMemo(() => currentDemoProject(true, false), []);
  const settledRain = useDeferredValue(rainMm);
  const baselineRunoff = useMemo(
    () => rainOutcome(demoProject, "r50", settledRain, [])?.baselineM3 ?? 0,
    [demoProject, settledRain],
  );
  const outcome = useMemo(
    () => rainOutcome(demoProject, "r50", settledRain, simSolved ? DEMO_SOLUTIONS : []),
    [demoProject, settledRain, simSolved],
  );
  const yard = useMemo(
    () => buildYard(demoProject, simSolved ? demoProject.components : [], outcome),
    [demoProject, simSolved, outcome],
  );
  const solutionCost = useMemo(() => evaluate(demoProject, "r50", DEMO_SOLUTIONS)?.cost ?? null, [demoProject]);

  const retained = outcome?.storedM3 ?? 0;
  const infiltrated = outcome?.infiltratedM3 ?? 0;
  const residual = outcome?.residualM3 ?? 0;
  const denom = Math.max(0.001, baselineRunoff);
  const retainedPct = Math.min(100, (retained / denom) * 100);
  const infiltratedPct = Math.min(100 - retainedPct, (infiltrated / denom) * 100);
  const residualPct = Math.max(0, 100 - retainedPct - infiltratedPct);
  const reductionPct = baselineRunoff > 0 ? ((baselineRunoff - residual) / baselineRunoff) * 100 : 0;

  return (
    <div className="tm-screen-body tm-home">
      <section className="tm-home-stage" aria-label={t("Identitas dan aksi mulai TIRTA")}>
        <div className="tm-brand-pitch">
          <h1>
            {t("Cegah Genangan,")}{" "}
            <span className="tm-hero-accent">{t("Jaga Halaman Sehat.")}</span>
          </h1>
          <p>{t("Hitung air hujan, pilih solusi, dan pantau rutin tiap 7 hari.")}</p>
        </div>

        <section className="tm-create-block tm-hero-cta-box" aria-label={t("Mulai proyek baru")}>
          <form
            className="tm-inline-create"
            onSubmit={(e) => {
              e.preventDefault();
              void onCreateBlank();
            }}
          >
            <AnimatedInput
              aria-label={t("Nama proyek atau bangunan")}
              maxLength={120}
              required
              placeholder={t("Nama proyek atau lahan baru...")}
              value={projectName}
              onChange={onProjectName}
              onClear={() => onProjectName("")}
            />
            <m.button
              type="submit"
              className={`tm-btn-primary${projectName.trim() ? " is-ready" : ""}`}
              whileTap={{ scale: 0.94 }}
              transition={{ duration: 0.12 }}
            >
              <span>{t("Mulai")}</span>
            </m.button>
          </form>

          <div className="tm-quick-cards is-single">
            <m.button
              type="button"
              className="tm-launch-card"
              whileTap={{ scale: 0.97 }}
              transition={{ duration: 0.12 }}
              onClick={() => void onLoadDemo(true, false)}
            >
              <span className="tm-launch-ico is-teal">
                <PlayCircle size={18} weight="duotone" aria-hidden="true" />
              </span>
              <div>
                <strong>{t("Buka Contoh Rumah 200 m²")}</strong>
                <small>{t("Lihat simulasi lengkap siap pakai")}</small>
              </div>
            </m.button>
          </div>

          <div className="tm-home-flow-strip" aria-label={t("Alur singkat penggunaan")}>
            <span><b>1.</b>{" "}{t("Catat Lahan & Hujan")}</span>
            <span aria-hidden="true">→</span>
            <span><b>2.</b>{" "}{t("Pilih Solusi")}</span>
            <span aria-hidden="true">→</span>
            <span><b>3.</b>{" "}{t("Bandingkan Paket")}</span>
          </div>
        </section>
      </section>

      <div className="tm-home-sheet">
        <div className="tm-home-sim-section">
          <span className="tm-list-label">{t("Lihat contoh dampaknya dulu")}</span>
          <div className="tm-pale-hero tm-sim-card">
            <div className="tm-hero-top">
              <span className="tm-sim-title">{t("Simulasi Langsung 200 m²")}</span>
              <div className="tm-seg tm-seg-dark" role="group" aria-label={t("Pilih hujan uji simulator")}>
                {[50, 100].map((mm) => (
                  <button key={mm} type="button" aria-pressed={rainMm === mm} onClick={() => setRainMm(mm)}>
                    {rainMm === mm && (
                      <m.span
                        layoutId="sim-rain-pill"
                        className="tm-seg-active-pill"
                        transition={{ type: "spring", stiffness: 460, damping: 34 }}
                      />
                    )}
                    <span className="tm-seg-label">{mm} mm</span>
                  </button>
                ))}
              </div>
            </div>

            {yard && <YardScene model={yard} rainMm={rainMm} />}
            <RainSlider value={rainMm} onChange={setRainMm} />

            <div className="tm-hero-readout">
              <div>
                <div className="tm-hero-num-row">
                  <strong>
                    <SlidingNumber value={fmt(residual)} /> m³
                  </strong>
                  {simSolved && baselineRunoff > 0 && (
                    <span className="tm-sim-badge">-{pct(reductionPct)}%</span>
                  )}
                </div>
                <small className="tm-sim-sub">
                  {simSolved ? t("Sisa meluap dengan solusi") : t("Air meluap tanpa solusi")}
                </small>
              </div>

              <div className="tm-sim-modes" role="group" aria-label={t("Mode kondisi simulator")}>
                <button
                  type="button"
                  aria-pressed={!simSolved}
                  onClick={() => setSimSolved(false)}
                >{t("Awal {0} m³", fmt(baselineRunoff))}</button>
                <button
                  type="button"
                  aria-pressed={simSolved}
                  onClick={() => setSimSolved(true)}
                >{t("Solusi {0}", solutionCost !== null ? money(solutionCost) : "—")}</button>
              </div>
            </div>

            <div className="tm-sim-bar-wrap">
              <div className="tm-split-bar tm-sim-bar" aria-hidden="true">
                <span className="tm-bar-store" style={{ width: `${retainedPct}%` }} />
                <span className="tm-bar-infil" style={{ width: `${infiltratedPct}%` }} />
                <span className="tm-bar-rem" style={{ width: `${residualPct}%` }} />
              </div>
              <div className="tm-sim-legend">
                <span><i className="dot-store" />{fmt(retained)}{" "}{t("tampung")}</span>
                <span><i className="dot-infil" />{fmt(infiltrated)}{" "}{t("resap")}</span>
                <span><i className="dot-rem" />{fmt(residual)}{" "}{t("sisa")}</span>
              </div>
            </div>
          </div>
        </div>

        {projects.length > 0 && (
          <section className="tm-saved-wrap" aria-label={t("Proyek tersimpan")}>
            <span className="tm-list-label">{t("Proyek tersimpan ({0})", projects.length)}</span>
            <div className="tm-list-group tm-saved-scroll">
              {projects.map((item) => (
                <div key={item.id} className="tm-list-row">
                  <button
                    type="button"
                    className="tm-saved-open"
                    onClick={() => void onOpenProject(item.id)}
                  >
                    <strong>{t(item.name)}</strong>
                    <small>{t("{0} area tercatat", item.zoneCount)}</small>
                  </button>
                  {item.zoneCount > 0 && (
                    <button
                      type="button"
                      className="tm-home-monitor-btn"
                      onClick={() => onOpenMonitor(item.id)}
                      aria-label={t("Pantau 7 hari {0}", t(item.name))}
                    >
                      <BellRinging size={14} weight="duotone" aria-hidden="true" />
                      <span>{t("Pantau")}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="tm-icon-btn is-muted"
                    aria-label={t("Hapus {0}", t(item.name))}
                    onClick={() => setPendingDelete(item)}
                  >
                    <Trash size={17} weight="duotone" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        <label className="tm-home-backup-row">
          <FolderOpen size={16} weight="duotone" aria-hidden="true" />
          <div>
            <strong>{t("Punya cadangan dari perangkat lain?")}</strong>
            <small>{t("Impor berkas .tirta.json hasil ekspor proyek sebelumnya")}</small>
          </div>
          <span className="tm-home-backup-tag">{t("Impor")}</span>
          <input
            className="tm-sr-only"
            aria-label={t("Impor cadangan proyek JSON")}
            type="file"
            accept=".json,.tirta.json"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void onImportBackup(file);
            }}
          />
        </label>
      </div>
      {pendingDelete && (
        <DeleteProjectDialog
          name={pendingDelete.name}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => {
            setPendingDelete(null);
            void onDeleteProject(pendingDelete.id, pendingDelete.revision);
          }}
        />
      )}
    </div>
  );
});
