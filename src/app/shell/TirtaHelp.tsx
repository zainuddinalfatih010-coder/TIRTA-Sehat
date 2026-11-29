import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, CircleHelp, CloudRain, Droplets, Layers, Scale, BookOpen, Info } from "lucide-react";
import { ContextDialog } from "./ContextDialog";
import { CalculationSource } from "../shared/CalculationSource";
import { ScientificReference } from "../shared/ScientificReference";
import { scientificClaims } from "../../domain/evidenceRegistry";
import { coefficientGuidance } from "../../domain/coefficientGuidance";
import { surfaceLabels } from "../../domain/model";
import { MethodGuide } from './MethodGuide';

const topics = {
  overview: { title: "Cara kerja TIRTA", icon: BookOpen, claim: "CLAIM-LOCAL" },
  coefficient: { title: "Permukaan & koefisien", icon: Layers, claim: "CLAIM-POROUS" },
  rainfall: { title: "Hujan & limpasan", icon: CloudRain, claim: "CLAIM-DURATION" },
  interventions: { title: "Menangani air", icon: Droplets, claim: "CLAIM-STORAGE" },
  alternatives: { title: "Memilih di antara paket", icon: Scale, claim: "CLAIM-PARETO" },
  methods: { title: "Mengapa metode ini?", icon: BookOpen, claim: null },
} as const;
export type HelpTopic = keyof typeof topics;
const HelpContext = createContext<(topic: HelpTopic, method?: string) => void>(() => undefined);

// The short answer shown next to the question; the full "Dasar TIRTA" page stays one click away.
const briefs: Record<HelpTopic, string> = {
  overview: "TIRTA menghitung limpasan tiap zona dari luas × hujan × koefisien, lalu mengurangi air yang ditampung atau diresapkan intervensi yang Anda nyatakan. Hasilnya bahan pra-perencanaan, bukan jaminan bebas genangan.",
  coefficient: "Koefisien limpasan adalah bagian hujan yang menjadi aliran: 0,85 berarti sekitar 85% hujan di zona itu mengalir. Pilih dari patokan sesuai permukaan, atau isi nilai dari sumber Anda.",
  rainfall: "Limpasan dihitung per kejadian hujan: kedalaman hujan (mm) × luas × koefisien. Uji beberapa skenario hujan untuk melihat seberapa tahan rencananya.",
  interventions: "Tiap intervensi menangani air dari sumber yang Anda pilih sebatas kapasitas yang Anda nyatakan. Air yang belum tertangani menjadi sisa limpasan.",
  alternatives: "TIRTA menyusun paket dari intervensi Anda dan menampilkan yang tidak kalah sekaligus pada biaya, lahan, dan sisa limpasan. Tidak ada pemenang otomatis; Anda yang memilih.",
  methods: "Metode ini dipakai karena menangani air sesuai kapasitas yang Anda nyatakan, tanpa angka tebakan.",
};
const methodBriefs: Record<string, string> = {
  storage: "Tangki menampung air dari sumbernya sampai kapasitasnya penuh; air yang dipakai selama kejadian ikut mengurangi sisa.",
  infiltration: "Sumur atau area resapan memasukkan air ke tanah sebatas kapasitas yang Anda nyatakan; kemampuan resap tanah di lokasi perlu dibuktikan.",
  garden: "Rain garden menampung air permukaan sementara lalu meresapkannya; kapasitasnya bergantung pada luas, kedalaman tampungan, dan resapan tanah.",
  biopori: "Lubang biopori menambah resapan di tanah selain atap; kapasitas tiap lubang dinyatakan, bukan ditebak.",
  permeable: "Permukaan berpori menggantikan beton atau aspal sehingga sebagian hujan meresap; koefisiennya mengikuti sistem yang dinyatakan.",
};

export function HelpButton({ topic, label = "Kenapa?", compact = false, method, direct = false }: { topic: HelpTopic; label?: string; compact?: boolean; method?: string; /** Open the full page at once (the "Dasar TIRTA" entry), not the short answer. */ direct?: boolean }) {
  const open = useContext(HelpContext);
  const [at, setAt] = useState<{ top: number; left: number } | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const card = useRef<HTMLSpanElement>(null);
  const id = useId();
  useEffect(() => {
    if (!at) return;
    const close = () => setAt(null);
    const outside = (event: PointerEvent) => { const t = event.target as Node; if (!button.current?.contains(t) && !card.current?.contains(t)) close(); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { event.stopPropagation(); close(); button.current?.focus(); } };
    document.addEventListener("pointerdown", outside); document.addEventListener("keydown", escape, true);
    // Follow the button when the page or a panel scrolls, instead of closing under the reader.
    const follow = () => { const next = place(); if (next) setAt(prev => prev && prev.top === next.top && prev.left === next.left ? prev : next); };
    addEventListener("scroll", follow, true); addEventListener("resize", follow);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape, true); removeEventListener("scroll", follow, true); removeEventListener("resize", follow); };
  }, [at]);
  function place() {
    const element = button.current; if (!element) return null;
    const box = element.getBoundingClientRect(), width = Math.min(320, innerWidth - 32);
    return { top: Math.round(box.bottom + 6), left: Math.round(Math.max(16, Math.min(box.left, innerWidth - width - 16))) };
  }
  const toggle = () => { if (direct) { open(topic, method); return; } setAt(at ? null : place()); };
  const brief = (topic === "methods" && method ? methodBriefs[method] : undefined) ?? briefs[topic];
  // The button stays where layouts expect it; the short answer floats in a portal, inside an open modal
  // dialog when there is one (a modal sits in the top layer and would cover anything in <body>).
  return <>
    <button /* BTN help entry */ ref={button} type="button" className="help-entry text-button" aria-expanded={direct ? undefined : !!at} aria-controls={at ? id : undefined} onClick={toggle}><CircleHelp size={19} aria-hidden="true" /><span className={compact ? "sr-only" : undefined}>{label}</span></button>
    {at && createPortal(<span ref={card} className="help-brief-card" id={id} role="note" style={{ top: at.top, left: at.left }}>
      <span>{brief}</span>
      <button /* BTN Baca lengkap */ type="button" className="text-button" onClick={() => { setAt(null); open(topic, method); }}>Baca lengkap</button>
    </span>, button.current?.closest<HTMLElement>("dialog[open]") ?? document.body)}
  </>;
}

export function TirtaHelpProvider({ children }: { children: ReactNode }) {
  const [topic, setTopic] = useState<HelpTopic | null>(null);
  const [method, setMethod] = useState('rainfall');
  const current = topic ? topics[topic] : null;
  const claim = scientificClaims.find(item => item.id === current?.claim);
  return <HelpContext.Provider value={(next, id) => { setTopic(next); setMethod(id ?? 'rainfall'); }}>
    {children}
    {topic && current && <ContextDialog /* DLG Dasar TIRTA */ title="Dasar TIRTA" className="basics-page" onClose={() => setTopic(null)} footer={<button /* BTN Kembali ke pekerjaan saya */ onClick={() => setTopic(null)}><ArrowLeft size={18} />Kembali ke pekerjaan saya</button>}>
      <div className="basics-layout">
        <nav /* NAV Topik Dasar TIRTA */ aria-label="Topik Dasar TIRTA">{Object.entries(topics).map(([id, item]) => <button /* BTN Topik Dasar TIRTA */ key={id} aria-current={topic === id ? "page" : undefined} onClick={() => setTopic(id as HelpTopic)}><item.icon size={20} /><span>{item.title}</span></button>)}</nav>
        <article className="basics-article" key={topic}>
          <span className="section-kicker">Dasar perhitungan dan penggunaan</span><h1>{current.title}</h1>
          {topic === "overview" && <>
            <p className="basics-lead">TIRTA menghitung limpasan pada persil dan membandingkan intervensi berdasarkan hujan, kapasitas, biaya, dan lahan.</p>
            <div className="basics-process">{["Modelkan lahan", "Uji hujan", "Coba intervensi", "Bandingkan", "Pilih rencana"].map((text, i) => <span key={text}><b>{i + 1}</b>{text}</span>)}</div>
            <h2>Sketsa bukan peta lokasi</h2><p>Bentuk menunjukkan susunan zona. Luas mengikuti dimensi yang Anda nyatakan; TIRTA tidak melakukan survei, mengukur GPS atau memprediksi genangan.</p>
            <h2>Belum diketahui bukan nol</h2><p>Isian kosong berarti belum diketahui. Lengkapi data untuk menghitung hasil; catat sumber atau asumsi yang Anda gunakan.</p>
          </>}
          {topic === "coefficient" && <>
            <p className="basics-lead">C menyatakan bagian air hujan yang menjadi limpasan dalam model ini. Permukaan membantu Anda mencari patokan; permukaan tidak memilih C secara otomatis.</p>
            <div className="coefficient-diagram" aria-label="C berada dari nol hingga satu, bukan nilai otomatis"><span>0<small>Tidak menjadi limpasan</small></span><div className="coefficient-scale" /><span>1<small>Seluruhnya menjadi limpasan</small></span></div>
            <h2>Bagaimana memilihnya?</h2><p>Pilih kelas permukaan, buka patokan, lalu tentukan nilai yang sesuai bahan dan kondisi. Simpan sumber atau asumsi bersama nilai tersebut. Jika memakai nilai di luar patokan, catat alasannya.</p>
            <div className="basics-surfaces">{Object.entries(coefficientGuidance).map(([id, item]) => <div key={id}><span className={`material-swatch ${id}`} /><div><strong>{surfaceLabels[id as keyof typeof surfaceLabels]}</strong><span>{item.ranges.length ? item.ranges.map(range => `${range.label}: ${range.low.toLocaleString("id-ID")}–${range.high.toLocaleString("id-ID")}`).join(" · ") : "Tidak ada satu rentang universal"}</span><a href={item.url} target="_blank" rel="noreferrer">{item.source}</a></div></div>)}</div>
            <p className="basics-caution"><Info size={20} />Patokan TxDOT berasal dari konteks debit puncak Rational Method. Di TIRTA ini hanya panduan pra-perencanaan, bukan C volumetrik yang telah dikalibrasi untuk persil Anda. Perkerasan berpori USGS tidak mewakili semua tanah berpori.</p>
          </>}
          {topic === "rainfall" && <>
            <p className="basics-lead">Hujan adalah kedalaman air yang diuji pada seluruh persil. Volume air bertambah ketika lahan lebih luas atau hujan lebih dalam.</p>
            <div className="basics-equation"><span>Luas lahan <b>A · m²</b></span><b>×</b><span>Hujan <b>P / 1.000 · m</b></span><b>=</b><span>Air jatuh <b>V hujan · m³</b></span></div>
            <div className="basics-equation"><span>Air jatuh <b>V hujan</b></span><b>×</b><span>Bagian limpasan <b>C · 0–1</b></span><b>=</b><span>Limpasan <b>V limpasan · m³</b></span></div>
            <h2>Skenario saya atau data hujan?</h2><p>Angka uji Anda dicatat sebagai asumsi tanpa sumber eksternal. Data dari stasiun atau dokumen memerlukan sumber. Kosong berbeda dari 0 mm.</p>
            <CalculationSource method="runoff" />
          </>}
          {topic === "interventions" && <>
            <p className="basics-lead">Tangki menampung air untuk penggunaan yang Anda rencanakan. Resapan, taman hujan, dan perlakuan berpori memerlukan bukti kapasitas dan kondisi pemasangan.</p>
            <div className="basics-water-ledger"><span>Limpasan awal</span><b>=</b><span>Ditampung</span><b>+</b><span>Dimanfaatkan</span><b>+</b><span>Diinfiltrasikan</span><b>+</b><span>Sisa</span></div>
            <h2>Air tidak dihitung dua kali</h2><p>Intervensi dibatasi kapasitas yang Anda nyatakan dan limpasan yang tersedia. Simbol pada sketsa bukan ukuran tampungan; kedekatan zona bukan hubungan aliran.</p>
            <h2>Mengapa masih perlu data?</h2><p>Biaya dan kapasitas saja belum membuktikan intervensi cocok untuk lokasi. Tinjauan ilmiah membedakan data belum cukup, layak dengan syarat, dan pilihan yang tidak sesuai.</p><CalculationSource method="ledger" />
          </>}
          {topic === "alternatives" && <>
            <p className="basics-lead">Paket dengan sisa limpasan terendah belum tentu paling murah atau paling hemat lahan. Bandingkan sesuai prioritas rencana.</p>
            <div className="basics-process"><span><Scale size={24} />Biaya</span><span><Layers size={24} />Lahan</span><span><Droplets size={24} />Sisa limpasan</span></div>
            <h2>Yang dibandingkan harus sebanding</h2><p>TIRTA memeriksa kombinasi opsi yang Anda isi sesuai batas rencana, tanpa skor berbobot. Bandingkan juga hasilnya pada hujan yang lebih berat.</p><CalculationSource method="pareto" />
          </>}
          {topic === 'methods' && <MethodGuide initial={method} />}
          {claim && <section /* PNL Bukti & batas penggunaan */ className="basics-evidence"><h2>Bukti & batas penggunaan</h2><p>{claim.wording}</p><p className="quiet">{claim.limitations}</p><ScientificReference claimId={claim.id} label="Buka referensi terkait" /><ScientificReference label="Jelajahi seluruh referensi" /></section>}
          <p className="basics-caution"><Info size={20} />Estimasi pra-perencanaan. Bukan desain konstruksi, simulasi banjir, atau sertifikasi keselamatan.</p>
        </article>
      </div>
    </ContextDialog>}
  </HelpContext.Provider>;
}
