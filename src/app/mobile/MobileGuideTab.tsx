import { useState } from "react";
import {
  Drop,
  FirstAidKit,
  ShieldCheck,
  WarningCircle,
} from "@phosphor-icons/react";
import { SolutionIcon } from "./mobileIcons";
import { AnimatedCheckIcon, DirectionalPane, TabUnderline, m } from "./mobileMotion";
import { t } from "../../i18n";
import { useWideLayout } from "../shared/useWideLayout";
import { WaterGlossary } from "../glossary/WaterGlossary";

const QUICK_CHECKS = [
  {
    id: "boots",
    title: "Pakai alas kaki tertutup & sarung tangan",
    detail: "Saat membersihkan lumpur pasca-hujan agar terhindar dari kuman air kotor (Leptospirosis).",
  },
  {
    id: "drain",
    title: "Kuras wadah terbuka & alas pot",
    detail: "Hilangkan air tergenang agar telur nyamuk Aedes tidak menetas dalam siklus 7–10 hari.",
  },
  {
    id: "gutter",
    title: "Bersihkan daun di talang & mulut resapan",
    detail: "Memastikan air mengalir masuk ke tanah atau saluran dan surut di bawah 24 jam.",
  },
  {
    id: "lid",
    title: "Cek tutup tangki & kasa nyamuk",
    detail: "Pastikan penutup tandon rapat tanpa celah dan kasa halus pada pipa peluap tidak sobek.",
  },
] as const;

const SOLUTION_SAFETY = [
  {
    title: "Tangki Air (Tampung Atap)",
    family: "storage" as const,
    biopori: false,
    requirement: "Wajib tutup rapat + kasa anti-nyamuk + saringan daun awal",
    reason: "Menampung air hujan tanpa mengubah tangki menjadi sarang jentik.",
    tone: "blue",
  },
  {
    title: "Sumur Resapan",
    family: "infiltration" as const,
    biopori: false,
    requirement: "Wajib tutup pengaman kuat + bak kontrol bebas lumpur",
    reason: "Menyerapkan air atap cepat ke tanah sekaligus aman bagi aktivitas halaman.",
    tone: "teal",
  },
  {
    title: "Rain Garden (Taman Serap)",
    family: "rain-garden" as const,
    biopori: false,
    requirement: "Media tanah harus meresap tuntas < 24 jam pasca-hujan",
    reason: "Jika menggenang lebih dari sehari, cek saluran peluap atau gemburkan tanah.",
    tone: "green",
  },
  {
    title: "Lubang Biopori",
    family: "infiltration" as const,
    biopori: true,
    requirement: "Tutup berlubang rata tanah + kuras kompos berkala",
    reason: "Menjaga pori resapan tetap aktif dan mencegah tumpukan sampah menyumbat.",
    tone: "amber",
  },
] as const;

const GUIDE_TABS = ["siaga", "dasar", "kamus"] as const;
type GuideTab = (typeof GUIDE_TABS)[number];

export function MobileGuideTab({
  onGoHome,
}: {
  onGoHome: () => void;
}) {
  const wide = useWideLayout();
  const [chosenTab, setSubTab] = useState<GuideTab>("siaga");
  const subTab = wide && chosenTab === "kamus" ? "siaga" : chosenTab;
  const [tabDir, setTabDir] = useState<1 | -1>(1);
  const [checkedIds, setCheckedIds] = useState<string[]>([]);

  const switchSubTab = (next: GuideTab) => {
    if (next === subTab) return;
    setTabDir(GUIDE_TABS.indexOf(next) > GUIDE_TABS.indexOf(subTab) ? 1 : -1);
    setSubTab(next);
  };

  const toggleCheck = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <div className="tm-screen-body tm-guide-screen">
      <section className="tm-home-stage tm-hub-stage" aria-label={t("Ringkasan panduan kesehatan")}>
        <div className="tm-brand-pitch tm-hub-pitch">
          <h1>{t("Siaga Halaman Sehat")}</h1>
          <p>{t("Langkah praktis pasca-hujan, syarat aman tiap solusi, dan rujukan resmi yang dipakai TIRTA.")}</p>
        </div>
        {wide && <WaterGlossary />}
      </section>

      <div className="tm-home-sheet tm-hub-sheet">
        <div className="tm-underline-tabs" role="tablist" aria-label={t("Bagian panduan")}>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === "siaga"}
            onClick={() => switchSubTab("siaga")}
          >
            {t("Siaga Hujan")}
            {subTab === "siaga" && <TabUnderline layoutId="guide-subtab-line" />}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === "dasar"}
            onClick={() => switchSubTab("dasar")}
          >
            {t("Solusi & Dasar")}
            {subTab === "dasar" && <TabUnderline layoutId="guide-subtab-line" />}
          </button>
          {!wide && (
            <button type="button" role="tab" aria-selected={subTab === "kamus"} onClick={() => switchSubTab("kamus")}>
              {t("Kamus Air")}
              {subTab === "kamus" && <TabUnderline layoutId="guide-subtab-line" />}
            </button>
          )}
        </div>

        <div className="tm-scroll-area" tabIndex={0}>
          <DirectionalPane paneKey={subTab} direction={tabDir} className="tm-pane-stack">
            {subTab === "kamus" ? (
              <WaterGlossary />
            ) : subTab === "siaga" ? (
              <div className="tm-pane-stack">
              <div className="tm-guide-card">
                <div className="tm-guide-card-head">
                  <div className="tm-guide-title">
                    <FirstAidKit size={18} weight="duotone" aria-hidden="true" />
                    <strong>{t("Checklist 5 Menit Pasca-Hujan")}</strong>
                  </div>
                  <span className={`tm-cycle-count ${checkedIds.length === QUICK_CHECKS.length ? "is-teal" : ""}`}>{t("{0}/{1} selesai", checkedIds.length, QUICK_CHECKS.length)}</span>
                </div>

                <div className="tm-guide-prog-track" aria-hidden="true">
                  <span
                    className="tm-guide-prog-fill"
                    style={{ width: `${(checkedIds.length / QUICK_CHECKS.length) * 100}%` }}
                  />
                </div>

                <div className="tm-guide-check-list">
                  {QUICK_CHECKS.map((item) => {
                    const checked = checkedIds.includes(item.id);
                    return (
                      <m.button
                        key={item.id}
                        type="button"
                        whileTap={{ scale: 0.985 }}
                        transition={{ duration: 0.12 }}
                        className={`tm-guide-check-row ${checked ? "is-checked" : ""}`}
                        aria-pressed={checked}
                        onClick={() => toggleCheck(item.id)}
                      >
                        <span className="tm-guide-checkbox" aria-hidden="true">
                          {checked && <AnimatedCheckIcon size={12} />}
                        </span>
                        <div className="tm-guide-check-text">
                          <strong>{t(item.title)}</strong>
                          <small>{t(item.detail)}</small>
                        </div>
                      </m.button>
                    );
                  })}
                </div>
              </div>

              <div className="tm-guide-alert-grid" aria-label={t("Tanda area harus segera ditangani")}>
                <div className="tm-guide-alert-card is-danger">
                  <WarningCircle size={17} weight="duotone" aria-hidden="true" />
                  <div>
                    <strong>{t("Genangan > 24 Jam")}</strong>
                    <small>{t("Berisiko menjadi tempat berkembang jentik nyamuk DBD.")}</small>
                  </div>
                </div>
                <div className="tm-guide-alert-card is-warn">
                  <Drop size={17} weight="duotone" aria-hidden="true" />
                  <div>
                    <strong>{t("Jalur Aktivitas Basah")}</strong>
                    <small>{t("Genangan di area bermain/teras tingkatkan risiko kontak kuman.")}</small>
                  </div>
                </div>
              </div>

              <button type="button" className="tm-btn-pale tm-btn-block" onClick={onGoHome}>
                <span>{t("Mulai Rencanakan Lahan di Beranda")}</span>
              </button>
            </div>
          ) : (
            <div className="tm-pane-stack">
              <div className="tm-guide-card">
                <div className="tm-guide-card-head">
                  <div className="tm-guide-title">
                    <ShieldCheck size={18} weight="duotone" aria-hidden="true" />
                    <strong>{t("Syarat Aman 4 Solusi Air Hujan")}</strong>
                  </div>
                </div>
                <div className="tm-guide-sol-list">
                  {SOLUTION_SAFETY.map((sol) => (
                    <div key={sol.title} className={`tm-guide-sol-row is-${sol.tone}`}>
                      <span className={`tm-guide-sol-ico is-${sol.tone}`}>
                        <SolutionIcon family={sol.family} biopori={sol.biopori} size={18} />
                      </span>
                      <div className="tm-guide-sol-body">
                        <strong>{t(sol.title)}</strong>
                        <span>{t(sol.requirement)}</span>
                        <small>{t(sol.reason)}</small>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="tm-guide-ref-card">
                <strong>{t("Dasar Ilmiah & Batasan TIRTA")}</strong>
                <ul>
                  <li>
                    <b>{t("Kemenkes RI (PSN 3M Plus):")}</b>{" "}{t("siklus hidup nyamuk")}{" "}<i>{t("Aedes aegypti")}</i>{" "}{t("7–10 hari menjadi dasar jadwal cek mingguan.")}
                  </li>
                  <li>
                    <b>{t("WHO Rainwater Harvesting Hygiene:")}</b>{" "}{t("pencegahan kontaminasi dengan tutup rapat, kasa, dan pemisah kotoran awal.")}
                  </li>
                  <li>
                    <b>{t("BMKG & Rasional Hidrologi:")}</b>{" "}{t("perhitungan debit air hujan menggunakan luas permukaan (m²), koefisien limpasan, dan kedalaman hujan (mm).")}
                  </li>
                </ul>
                <small>{t("Batasan: TIRTA melakukan skrining pencegahan berbasis kondisi lingkungan, bukan diagnosis medis maupun uji laboratorium kualitas air minum.")}</small>
              </div>
            </div>
          )}
          </DirectionalPane>
        </div>
      </div>
    </div>
  );
}
