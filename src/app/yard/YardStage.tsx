import { useDeferredValue, useMemo, useState } from "react";
import { ArrowCounterClockwise } from "@phosphor-icons/react";
import type { ProjectV2 } from "../../domain/projectV2";
import type { Plan } from "../../domain/planningEngine";
import { MAX_RAIN_MM, rainOutcome } from "../../domain/rainWhatIf";
import { fmt } from "../shared/productionBridge";
import { rainBmkgClass, rainDepthMm } from "../mobile/mobileHelpers";
import { t } from "../../i18n";
import { RainSlider } from "./RainSlider";
import { YardScene } from "./YardScene";
import { buildYard, emptyYard } from "./yardModel";
import "./yard.css";

/** The plot before anything is recorded, so a new project starts with a picture instead of a gap. */
export function EmptyYardStage({ areaM2, rainMm }: { areaM2: number | null; rainMm: number }) {
  const model = useMemo(() => emptyYard(areaM2 && areaM2 > 0 ? areaM2 : 100), [areaM2]);
  return (
    <figure className="yard-stage is-empty">
      <YardScene model={model} rainMm={rainMm} />
      <figcaption className="yard-controls">
        <p>
          {areaM2
            ? t("Halaman {0} m² ini masih kosong. Tambahkan atap, teras, atau taman untuk membangunnya.", fmt(areaM2))
            : t("Isi luas persil dulu, lalu tambahkan atap, teras, atau taman.")}
        </p>
      </figcaption>
    </figure>
  );
}

/** The yard in 3D with a rain slider. Trying another depth never changes the saved project. */
export function YardStage({
  project,
  scenario,
  solutions,
  highlightId,
  onZoneClick,
}: {
  project: ProjectV2;
  scenario: string;
  solutions: "none" | "enabled" | Plan;
  highlightId?: string | null;
  onZoneClick?: (id: string) => void;
}) {
  const saved = rainDepthMm(project, scenario);
  const [trial, setTrial] = useState<{ scenario: string; mm: number } | null>(null);
  const rainMm = trial?.scenario === scenario ? trial.mm : saved ?? 0;
  const settled = useDeferredValue(rainMm);

  const components = useMemo(
    () =>
      solutions === "none"
        ? []
        : (solutions === "enabled" ? project.components : solutions.components).filter((c) => c.enabled && c.family !== "permeable"),
    [project.components, solutions],
  );
  const outcome = useMemo(
    () => (saved === null ? null : rainOutcome(project, scenario, settled, typeof solutions === "string" ? components.map((c) => c.id) : solutions)),
    [project, scenario, settled, solutions, components, saved],
  );
  const model = useMemo(() => buildYard(project, components, outcome), [project, components, outcome]);
  if (!model || model.zones.length === 0) return null;

  const trying = saved !== null && rainMm !== saved;
  return (
    <figure className="yard-stage">
      <YardScene model={model} rainMm={outcome ? rainMm : 0} highlightId={highlightId} onZoneClick={onZoneClick} showValues={outcome !== null} />
      {!outcome && (
        <figcaption className="yard-controls">
          <p>{t("Hitungan air muncul setelah hujan dan seluruh luas halaman tercatat.")}</p>
        </figcaption>
      )}
      {saved !== null && outcome && (
        <figcaption className="yard-controls">
          <div className="yard-readout">
            <span>{t(rainBmkgClass(rainMm))}</span>
            <strong>{t("{0} m³ meluap", fmt(outcome.residualM3))}</strong>
          </div>
          <RainSlider value={Math.min(MAX_RAIN_MM, rainMm)} onChange={(mm) => setTrial({ scenario, mm })} />
          <div className="yard-note">
            <span>
              {!outcome.solutionsCounted
                ? t("Solusi belum lengkap, jadi belum dihitung di gambar.")
                : trying
                  ? t("Percobaan saja, data proyek tidak berubah.")
                  : model.schematic
                    ? t("Bentuk dan posisi hanya ilustrasi dari luas yang dicatat.")
                    : t("Geser untuk mencoba hujan lain.")}
            </span>
            {trying && (
              <button type="button" onClick={() => setTrial(null)}>
                <ArrowCounterClockwise size={13} weight="bold" aria-hidden="true" />
                {t("Kembali ke {0} mm", fmt(saved))}
              </button>
            )}
          </div>
        </figcaption>
      )}
    </figure>
  );
}
