import { memo, useMemo, useState } from "react";
import {
  BellRinging,
  FolderOpen,
  PlayCircle,
  Trash,
} from "@phosphor-icons/react";
import type { ProjectSummary } from "../../persistence/ProjectRepository";
import { currentDemoProject, evaluate, fmt, money, pct } from "../shared/productionBridge";
import { AnimatedInput, SlidingNumber, m } from "./mobileMotion";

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
  const [simScenario, setSimScenario] = useState<"r50" | "r100">("r50");
  const [simSolved, setSimSolved] = useState(true);

  const demoProject = useMemo(() => currentDemoProject(true, false), []);
  const baseResult = useMemo(
    () => evaluate(demoProject, simScenario, []),
    [demoProject, simScenario],
  );
  const solvedResult = useMemo(
    () => evaluate(demoProject, simScenario, ["tank", "soak", "garden", "biopori"]),
    [demoProject, simScenario],
  );
  const simResult = simSolved ? solvedResult : baseResult;

  const baselineRunoff = simResult?.baseline.runoffM3 ?? 0;
  const retained = simResult?.retained ?? 0;
  const infiltrated = simResult?.infiltrated ?? 0;
  const residual = simResult?.residual ?? 0;
  const denom = Math.max(0.001, baselineRunoff);
  const retainedPct = Math.min(100, (retained / denom) * 100);
  const infiltratedPct = Math.min(100 - retainedPct, (infiltrated / denom) * 100);
  const residualPct = Math.max(0, 100 - retainedPct - infiltratedPct);
  const reductionPct = baselineRunoff > 0 ? ((baselineRunoff - residual) / baselineRunoff) * 100 : 0;

  return (
    <div className="tm-screen-body tm-home">
      <section className="tm-home-stage" aria-label="Identitas dan aksi mulai TIRTA">
        <div className="tm-brand-pitch">
          <h1>
            Cegah Genangan,{" "}
            <span className="tm-hero-accent">Jaga Halaman Sehat.</span>
          </h1>
          <p>Hitung air hujan, pilih solusi, dan pantau rutin tiap 7 hari.</p>
        </div>

        <section className="tm-create-block tm-hero-cta-box" aria-label="Mulai proyek baru">
          <form
            className="tm-inline-create"
            onSubmit={(e) => {
              e.preventDefault();
              void onCreateBlank();
            }}
          >
            <AnimatedInput
              aria-label="Nama proyek atau bangunan"
              maxLength={120}
              required
              placeholder="Nama proyek atau lahan baru..."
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
              <span>Mulai</span>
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
                <strong>Buka Contoh Rumah 200 m²</strong>
                <small>Lihat simulasi lengkap siap pakai</small>
              </div>
            </m.button>
          </div>

          <div className="tm-home-flow-strip" aria-label="Alur singkat penggunaan">
            <span><b>1.</b> Catat Lahan &amp; Hujan</span>
            <span aria-hidden="true">→</span>
            <span><b>2.</b> Pilih Solusi</span>
            <span aria-hidden="true">→</span>
            <span><b>3.</b> Bandingkan Paket</span>
          </div>
        </section>
      </section>

      <div className="tm-home-sheet">
        <div className="tm-home-sim-section">
          <span className="tm-list-label">Lihat contoh dampaknya dulu</span>
          <div className="tm-pale-hero tm-sim-card">
            <div className="tm-hero-top">
              <span className="tm-sim-title">Simulasi Langsung 200 m²</span>
              <div className="tm-seg tm-seg-dark" role="group" aria-label="Pilih hujan uji simulator">
                {(["r50", "r100"] as const).map((sid) => (
                  <button
                    key={sid}
                    type="button"
                    aria-pressed={simScenario === sid}
                    onClick={() => setSimScenario(sid)}
                  >
                    {simScenario === sid && (
                      <m.span
                        layoutId="sim-rain-pill"
                        className="tm-seg-active-pill"
                        transition={{ type: "spring", stiffness: 460, damping: 34 }}
                      />
                    )}
                    <span className="tm-seg-label">{sid === "r50" ? "50 mm" : "100 mm"}</span>
                  </button>
                ))}
              </div>
            </div>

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
                  {simSolved ? "Sisa meluap dengan solusi" : "Air meluap tanpa solusi"}
                </small>
              </div>

              <div className="tm-sim-modes" role="group" aria-label="Mode kondisi simulator">
                <button
                  type="button"
                  aria-pressed={!simSolved}
                  onClick={() => setSimSolved(false)}
                >
                  Awal {fmt(baselineRunoff)} m³
                </button>
                <button
                  type="button"
                  aria-pressed={simSolved}
                  onClick={() => setSimSolved(true)}
                >
                  Solusi {solvedResult ? money(solvedResult.cost) : "—"}
                </button>
              </div>
            </div>

            <div className="tm-sim-bar-wrap">
              <div className="tm-split-bar tm-sim-bar" aria-hidden="true">
                <span className="tm-bar-store" style={{ width: `${retainedPct}%` }} />
                <span className="tm-bar-infil" style={{ width: `${infiltratedPct}%` }} />
                <span className="tm-bar-rem" style={{ width: `${residualPct}%` }} />
              </div>
              <div className="tm-sim-legend">
                <span><i className="dot-store" />{fmt(retained)} tampung</span>
                <span><i className="dot-infil" />{fmt(infiltrated)} resap</span>
                <span><i className="dot-rem" />{fmt(residual)} sisa</span>
              </div>
            </div>
          </div>
        </div>

        {projects.length > 0 && (
          <section className="tm-saved-wrap" aria-label="Proyek tersimpan">
            <span className="tm-list-label">Proyek tersimpan ({projects.length})</span>
            <div className="tm-list-group tm-saved-scroll">
              {projects.map((item) => (
                <div key={item.id} className="tm-list-row">
                  <button
                    type="button"
                    className="tm-saved-open"
                    onClick={() => void onOpenProject(item.id)}
                  >
                    <strong>{item.name}</strong>
                    <small>{item.zoneCount} area tercatat</small>
                  </button>
                  {item.zoneCount > 0 && (
                    <button
                      type="button"
                      className="tm-home-monitor-btn"
                      onClick={() => onOpenMonitor(item.id)}
                      aria-label={`Pantau 7 hari ${item.name}`}
                    >
                      <BellRinging size={14} weight="duotone" aria-hidden="true" />
                      <span>Pantau</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="tm-icon-btn is-muted"
                    aria-label={`Hapus ${item.name}`}
                    onClick={() => void onDeleteProject(item.id, item.revision)}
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
            <strong>Punya cadangan dari perangkat lain?</strong>
            <small>Impor berkas .tirta.json hasil ekspor proyek sebelumnya</small>
          </div>
          <span className="tm-home-backup-tag">Impor</span>
          <input
            className="tm-sr-only"
            aria-label="Impor cadangan proyek JSON"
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
    </div>
  );
});
