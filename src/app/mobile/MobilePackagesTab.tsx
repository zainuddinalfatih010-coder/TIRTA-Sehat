import { useMemo, useState } from "react";
import { Check, Info, ShieldCheck, Sparkle, WarningCircle } from "@phosphor-icons/react";
import type { ProjectV2 } from "../../domain/projectV2";
import { evaluatePlan } from "../../domain/planningEngine";
import { assessEnvironmentalHealth } from "../../domain/environmentalHealth";
import {
  alternativeSearch,
  componentEditorValues,
  evaluate,
  evaluationFromBalance,
  fmt,
  limitsFromProject,
  money,
  pct,
} from "../shared/productionBridge";
import { MobileSheet } from "./MobileSheet";
import { SegPill, SlidingNumber } from "./mobileMotion";
import { commitSelectedMobilePlan, rainDepthMm } from "./mobileHelpers";
import { t } from "../../i18n";
import { useMediaQuery, useWideLayout } from "../shared/useWideLayout";
import { TradeOffChart } from "./TradeOffChart";

export function MobilePackagesTab({
  project,
  scenario,
  onSelectScenario,
  onCommitPlan,
  onGoSolutions,
}: {
  project: ProjectV2;
  scenario: string;
  onSelectScenario: (id: string) => void;
  onCommitPlan: (next: ProjectV2, message: string) => void;
  onGoSolutions: () => void;
}) {
  const [subView, setSubView] = useState<"card" | "chart">("card");
  const [pickedId, setPickedId] = useState<string>("");
  const [infoOpen, setInfoOpen] = useState(false);
  const wide = useWideLayout();
  const roomyChart = useMediaQuery("(min-width: 1200px)");

  const limits = useMemo(() => limitsFromProject(project), [project]);
  const search = useMemo(() => alternativeSearch(project, scenario), [project, scenario]);
  const baseline = useMemo(() => evaluate(project, scenario, []), [project, scenario]);

  const rows = useMemo(() => {
    const withSolutions = search.rows.filter((r) => r.plan.components.some((c) => c.enabled));
    return [...withSolutions].sort(
      (a, b) =>
        (a.result?.residual ?? 9e9) - (b.result?.residual ?? 9e9) ||
        (a.result?.cost ?? 9e9) - (b.result?.cost ?? 9e9),
    );
  }, [search.rows]);

  const lowestRunoffId = rows[0]?.id ?? null;
  const activeRow = rows.find((r) => r.id === pickedId) ?? rows[0] ?? null;
  const activeIdx = rows.findIndex((r) => r.id === activeRow?.id);
  const currentSelectedId = project.selectedPlan?.definition.id ?? null;

  const scenarioComparisons = useMemo(() => {
    if (!activeRow) return [];
    return project.scenarios.map((s) => {
      const ev = evaluatePlan(project, activeRow.plan, s.id);
      const res = ev.ok ? evaluationFromBalance(project, s.id, ev.value) : null;
      const rain = rainDepthMm(project, s.id);
      const base = res?.baseline.runoffM3 ?? null;
      const handled = res && base !== null ? Math.max(0, base - res.residual) : null;
      const share = base && handled !== null && base > 0 ? (handled / base) * 100 : null;
      return { id: s.id, name: s.name, rain, base, res, handled, share };
    });
  }, [activeRow, project]);

  const topChartRows = rows.slice(0, 6);
  const activeComponents = activeRow ? activeRow.plan.components.filter((c) => c.enabled) : [];

  const activeBase = activeRow?.result?.baseline.runoffM3 ?? 0;
  const activeRes = activeRow?.result?.residual ?? 0;
  const activeHandled = Math.max(0, activeBase - activeRes);
  const activeHandledPct = activeBase > 0 ? Math.min(100, (activeHandled / activeBase) * 100) : 0;

  const activeHealth = useMemo(() => {
    if (!activeRow?.result) return null;
    return assessEnvironmentalHealth(project, activeRow.plan, scenario, {
      baselineM3: activeBase,
      residualM3: activeRes,
    });
  }, [activeRow, project, scenario, activeBase, activeRes]);

  const tradeOff = baseline && rows.length > 0 && (
    <TradeOffChart
      points={rows.flatMap((r, i) => (r.result ? [{ id: r.id, number: i + 1, cost: r.result.cost, residualM3: r.result.residual }] : []))}
      baselineM3={baseline.baseline.runoffM3}
      activeId={activeRow?.id ?? null}
      onPick={setPickedId}
      compact={!roomyChart}
    />
  );

  return (
    <div className="tm-tab-pane">
      <section className="tm-pale-hero" aria-label={t("Perbandingan paket Pareto")}>
        <div className="tm-pkg-topbar">
          <div className="tm-pkg-rain-scroll" role="group" aria-label={t("Pilih skenario hujan")}>
            {project.scenarios.map((s) => {
              const mm = rainDepthMm(project, s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  className="tm-rain-chip"
                  aria-pressed={s.id === scenario}
                  onClick={() => onSelectScenario(s.id)}
                >
                  {mm !== null ? `${fmt(mm)} mm` : t(s.name)}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="tm-icon-btn is-glass"
            aria-label={t("Penjelasan filter Pareto")}
            onClick={() => setInfoOpen(true)}
          >
            <Info size={16} weight="duotone" aria-hidden="true" />
          </button>

          <div className="tm-seg tm-seg-pale" role="tablist" aria-label={t("Mode tampilan paket")}>
            <button
              type="button"
              role="tab"
              aria-selected={subView === "card"}
              onClick={() => setSubView("card")}
            >
              {subView === "card" && <SegPill layoutId="pkg-subview-pill" />}
              <span className="tm-seg-label">{t("Paket")}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subView === "chart"}
              onClick={() => setSubView("chart")}
            >
              {subView === "chart" && <SegPill layoutId="pkg-subview-pill" />}
              <span className="tm-seg-label">{t("Grafik")}</span>
            </button>
          </div>
        </div>

        {rows.length > 0 && (
          <>
            <div className="tm-candidate-rail" role="tablist" aria-label={t("Daftar paket kandidat")}>
              {rows.map((r, idx) => (
                <button
                  key={r.id}
                  type="button"
                  role="tab"
                  aria-selected={activeRow?.id === r.id}
                  className="tm-candidate-pill"
                  onClick={() => setPickedId(r.id)}
                >
                  {r.id === lowestRunoffId && <Sparkle size={13} weight="duotone" aria-hidden="true" />}
                  <span>{t("Paket {0}", idx + 1)}</span>
                </button>
              ))}
            </div>

            {activeRow && activeRow.result && (
              <div className="tm-pkg-hero-readout">
                <div className="tm-hero-num-row">
                  <strong>
                    <SlidingNumber value={fmt(activeRow.result.residual)} /> m³
                  </strong>
                  <span className="tm-hero-sub">{t("(± {0} L sisa)", fmt(Math.round(activeRow.result.residual * 1000)))}</span>
                  {activeBase > 0 && (
                    <span className="tm-badge is-teal">{t("-{0}% luapan", pct(activeHandledPct))}</span>
                  )}
                  {activeHealth && (
                    <span className={`tm-badge is-${activeHealth.tone}`}>{t(activeHealth.statusLabel)}</span>
                  )}
                  {currentSelectedId === activeRow.id && (
                    <span className="tm-badge is-neutral">
                      <Check size={11} weight="bold" aria-hidden="true" />{" "}{t("Dipilih")}
                    </span>
                  )}
                </div>
                <div className="tm-hero-meta-row">
                  <span>{t("Biaya")}{" "}<b>{money(activeRow.result.cost)}</b>{limits.budget ? ` / ${money(limits.budget)}` : ""}</span>
                  <span>{t("Lahan")}{" "}<b>{fmt(activeRow.result.area)} m²</b>{limits.land ? ` / ${fmt(limits.land)} m²` : ""}</span>
                </div>
              </div>
            )}

            {activeRow && activeRow.result && (
              <div className="tm-before-after-box" aria-label={t("Perbandingan luapan sebelum dan sesudah")}>
                <div className="tm-ba-row">
                  <div className="tm-ba-labels">
                    <span>{t("Tanpa solusi")}</span>
                    <b>{fmt(activeBase)} m³</b>
                  </div>
                  <div className="tm-ba-track">
                    <span className="tm-ba-base" style={{ width: "100%" }} />
                  </div>
                </div>
                <div className="tm-ba-row">
                  <div className="tm-ba-labels">
                    <span>{t("Pakai Paket {0}", activeIdx + 1)}</span>
                    <b>{t("{0} m³ sisa", fmt(activeRes))}</b>
                  </div>
                  <div className="tm-ba-track">
                    <span className="tm-ba-handled" style={{ width: `${activeHandledPct}%` }} />
                    <span className="tm-ba-rem" style={{ width: `${Math.max(0, 100 - activeHandledPct)}%` }} />
                  </div>
                </div>
                <div className="tm-ba-legend">
                  <span><i className="dot-store" />{t("Tertahan / meresap (")}{fmt(activeHandled)} m³)</span>
                  <span><i className="dot-rem" />{t("Sisa meluap (")}{fmt(activeRes)} m³)</span>
                </div>
              </div>
            )}
            {wide && tradeOff}
          </>
        )}
      </section>

      <div className="tm-sheet-pane">
        {rows.length === 0 ? (
          <div className="tm-scroll-area" tabIndex={0}>
            <div className="tm-empty-box is-warn">
              <strong>{t("Belum ada paket siap dibandingkan")}</strong>
              <p>
                {t(search.issues[0]) ?? t("Lengkapi minimal satu solusi dengan sumber, kapasitas, biaya, dan lahan.")}
              </p>
              <button type="button" className="tm-btn-primary" onClick={onGoSolutions}>
                <span>{t("Kembali ke Solusi")}</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="tm-scroll-area" tabIndex={0}>
              {subView === "card" && activeRow && activeRow.result ? (
                <div className="tm-pane-stack">
                  {activeHealth && (
                    <div className={`tm-health-strip is-${activeHealth.tone}`}>
                      <span className="tm-health-strip-ico" aria-hidden="true">
                        {activeHealth.tone === "danger" || activeHealth.tone === "warn" ? (
                          <WarningCircle size={18} weight="duotone" />
                        ) : (
                          <ShieldCheck size={18} weight="duotone" />
                        )}
                      </span>
                      <div className="tm-row-main">
                        <strong>
                          {activeHealth.beforeLabel ? `${t(activeHealth.beforeLabel)} → ${t(activeHealth.statusLabel)}` : t("Dampak Kesehatan: {0}", t(activeHealth.statusLabel))}
                        </strong>
                        <small>{t(activeHealth.summary)}</small>
                        {activeHealth.reasons[0] && (
                          <small className="tm-health-reason">{t("Dasar: {0}", t(activeHealth.reasons[0]))}</small>
                        )}
                      </div>
                    </div>
                  )}

                  <div>
                    <span className="tm-list-label">{t("Solusi dalam paket ini")}</span>
                    <div className="tm-list-group">
                      {activeComponents.map((c) => {
                        const vals = componentEditorValues(
                          {
                            ...project,
                            components: activeRow.plan.components,
                            parameters: [
                              ...project.parameters.filter(
                                (p) => !activeRow.plan.parameters.some((sp) => sp.id === p.id),
                              ),
                              ...activeRow.plan.parameters,
                            ],
                          },
                          c.id,
                          scenario,
                        );
                        return (
                          <div key={c.id} className="tm-list-row is-dense">
                            <div className="tm-row-main">
                              <strong>{t(c.name)}</strong>
                              <small>
                                {vals?.cost.text ? money(Number(vals.cost.text)) : t("Biaya?")} / {vals?.area.text || "?"} m²
                              </small>
                            </div>
                            <b className="tm-val">
                              {vals?.capacity.text ? `${fmt(Number(vals.capacity.text))} m³` : "?"}
                            </b>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <span className="tm-list-label">{t("Ketahanan pada curah hujan")}</span>
                    <div className="tm-list-group" aria-label={t("Ketahanan pada berbagai skenario hujan")}>
                      {scenarioComparisons.map((sc) => (
                        <div key={sc.id} className="tm-list-row is-dense">
                          <div className="tm-row-main">
                            <strong>{sc.rain !== null ? `${fmt(sc.rain)} mm` : t(sc.name)}</strong>
                            <small>{sc.base !== null ? t("Awal {0} m³", fmt(sc.base)) : t("Belum lengkap")}</small>
                            {sc.share !== null && (
                              <div className="tm-mini-progress" aria-hidden="true">
                                <span style={{ width: `${Math.min(100, sc.share)}%` }} />
                              </div>
                            )}
                          </div>
                          {sc.res ? (
                            <div className="tm-row-right">
                              <b>{fmt(sc.res.residual)} m³</b>
                              <small>{sc.share !== null ? t("{0}% tertangani", pct(sc.share)) : "—"}</small>
                            </div>
                          ) : (
                            <span className="tm-badge is-warn">{t("Kapasitas?")}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  {!wide && tradeOff}
                  <span className="tm-list-label">{t("{0} pilihan paket terbaik", rows.length)}</span>
                  <div className="tm-list-group tm-bar-chart" aria-label={t("Grafik perbandingan paket")}>
                    {topChartRows.map((row, index) => {
                      const maxBase = Math.max(
                        0.1,
                        row.result?.baseline.runoffM3 ?? baseline?.baseline.runoffM3 ?? 1,
                      );
                      const residual = row.result?.residual ?? maxBase;
                      const remWidth = Math.min(100, (residual / maxBase) * 100);
                      const handledWidth = Math.max(0, 100 - remWidth);
                      return (
                        <button
                          key={row.id}
                          type="button"
                          className={`tm-chart-row${activeRow?.id === row.id ? " is-active" : ""}`}
                          onClick={() => setPickedId(row.id)}
                        >
                          <div className="tm-chart-labels">
                            <strong>{t("Paket {0} ({1} solusi)", index + 1, row.plan.components.filter((c) => c.enabled).length)}</strong>
                            <span>
                              {fmt(residual)} m³ / {row.result ? money(row.result.cost) : "—"}
                            </span>
                          </div>
                          <small className="tm-chart-desc">{t(row.description)}</small>
                          <div className="tm-split-bar is-compact" aria-hidden="true">
                            <span className="tm-bar-infil" style={{ width: `${handledWidth}%` }} />
                            <span className="tm-bar-rem" style={{ width: `${remWidth}%` }} />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="tm-docked-cta">
              <button
                type="button"
                className="tm-btn-primary tm-btn-block"
                disabled={!activeRow}
                onClick={() => {
                  if (!activeRow) return;
                  const next = commitSelectedMobilePlan(project, activeRow.plan);
                  onCommitPlan(next, t("Paket dipilih: {0}", t(activeRow.description)));
                }}
              >
                <span>{t("Pilih Paket Ini")}</span>
              </button>
            </div>
          </>
        )}
      </div>

      {infoOpen && (
        <MobileSheet
          title={t("Cara Memilih Paket Terbaik")}
          subtitle={t("{0} dari {1} kombinasi", rows.length, search.evaluated)}
          onClose={() => setInfoOpen(false)}
          footer={<button type="button" className="tm-btn-primary tm-btn-block" onClick={() => setInfoOpen(false)}>{t("Tutup")}</button>}
        >
          <div className="tm-info-copy">
            <p>{t("TIRTA membuang {0} paket di luar batas dan {1} paket yang kalah di semua kriteria. Sisa {2} paket menampilkan kompromi biaya vs sisa air.", search.rejected, search.dominated, rows.length)}</p>
          </div>
        </MobileSheet>
      )}
    </div>
  );
}
