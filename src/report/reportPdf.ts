import type { Content, TDocumentDefinitions } from 'pdfmake/interfaces';
import type { HealthTone, RiskLevel } from '../domain/environmentalHealth';
import type { ProjectReport, ReportBlock, ReportSection } from './projectReport';
import { number, currency } from './projectReport';

const printable = (v: string) => v.replaceAll('→', 'ke').replaceAll('·', ' / ');

const STATE_BADGE: Record<ProjectReport['state'], { label: string; fill: string; color: string }> = {
  selected: { label: 'RENCANA PILIHAN', fill: '#E0F5F7', color: '#0A7A8C' },
  draft: { label: 'DRAF AKTIF', fill: '#FFF4E0', color: '#B45309' },
  stale: { label: 'PERLU TINJAU ULANG', fill: '#FEECEB', color: '#B91C1C' },
  alternative: { label: 'ALTERNATIF DITINJAU', fill: '#E8F3FC', color: '#1E4E8C' },
};

const HEALTH_TONE: Record<HealthTone, { fill: string; border: string; accent: string; text: string }> = {
  teal: { fill: '#EEFBF8', border: '#BEECE2', accent: '#0D9488', text: '#0F5149' },
  warn: { fill: '#FFFBEB', border: '#FDE68A', accent: '#D97706', text: '#92400E' },
  danger: { fill: '#FEF2F2', border: '#FECACA', accent: '#DC2626', text: '#991B1B' },
  neutral: { fill: '#F4F8FA', border: '#D7E6ED', accent: '#476582', text: '#1E3A4C' },
};

const RISK_STYLE: Record<RiskLevel, { fill: string; border: string; accent: string }> = {
  rendah: { fill: '#EEFBF8', border: '#BEECE2', accent: '#0D9488' },
  waspada: { fill: '#FFFBEB', border: '#FDE68A', accent: '#D97706' },
  rawan: { fill: '#FEF2F2', border: '#FECACA', accent: '#DC2626' },
  perlu_cek: { fill: '#F4F8FA', border: '#D7E6ED', accent: '#476582' },
};

const SUMMARY_PRIORITY = ['summary', 'verification', 'plan', 'rain', 'comparison', 'parcel'] as const;

function prioritizeSummarySections(sections: ReportSection[]): ReportSection[] {
  const ordered: ReportSection[] = [];
  const used = new Set<string>();
  for (const id of SUMMARY_PRIORITY) {
    const found = sections.find((s) => s.id === id);
    if (found) {
      ordered.push(found);
      used.add(found.id);
    }
  }
  for (const sec of sections) {
    if (used.has(sec.id) || sec.id === 'health') continue;
    ordered.push(sec);
  }
  return ordered;
}

function framedFigure(svg: string, caption: string, compact: boolean, mapHeight: number, marginBottom: number): Content {
  return {
    table: {
      widths: ['*'],
      body: [[
        {
          stack: [
            {
              svg,
              ...(compact && svg.includes('<polygon') ? { fit: [472, mapHeight] as [number, number] } : { width: 472 }),
              margin: [0, 2, 0, 8],
            },
            { text: printable(caption), style: 'caption' },
          ],
          fillColor: '#FAFDFE',
        },
      ]],
    },
    layout: {
      hLineWidth: () => 0.6,
      vLineWidth: () => 0.6,
      hLineColor: () => '#DCECF2',
      vLineColor: () => '#DCECF2',
      paddingTop: () => 10,
      paddingBottom: () => 10,
      paddingLeft: () => 12,
      paddingRight: () => 12,
    },
    unbreakable: true,
    margin: [0, 4, 0, marginBottom],
  };
}

function block(b: ReportBlock, compact = false, mapHeight = 160): Content[] {
  if (b.kind === 'text') {
    return [{ text: printable(b.text), unbreakable: b.text.length < 900, lineHeight: 1.42, margin: [0, 0, 0, 9] }];
  }
  if (b.kind === 'list') {
    return b.items.length
      ? [{ ul: b.items.map((v) => ({ text: printable(v), lineHeight: 1.38, margin: [0, 0, 0, compact ? 5 : 6] })), margin: [0, 2, 0, compact ? 6 : 12] }]
      : [];
  }
  if (b.kind === 'figure') {
    return [framedFigure(b.svg, b.caption, compact, mapHeight, compact ? 12 : 14)];
  }
  // Keep a short first data row with its header; long source rows must still split.
  return b.rows.length
    ? [{
        table: {
          headerRows: 1,
          keepWithHeaderRows: b.rows[0]!.every((value) => value.length < 700) ? 1 : 0,
          dontBreakRows: b.rows.every((row) => row.every((value) => value.length < 700)),
          widths: b.headers.map((_, i) => (b.headers.length === 4 && (i === 1 || i === 2) ? 'auto' : '*')),
          body: [
            b.headers.map((h) => ({ text: h, bold: true, fontSize: 9.5, fillColor: '#E5F4F8', color: '#0F2D42' })),
            ...b.rows.map((r, rowIdx) =>
              r.map((c) => ({
                text: printable(c),
                fontSize: 9,
                ...(rowIdx % 2 === 1 ? { fillColor: '#F9FCFD' } : {}),
              })),
            ),
          ],
        },
        layout: {
          hLineWidth: (i: number) => (i === 1 ? 1 : 0.5),
          vLineWidth: () => 0,
          hLineColor: (i: number) => (i === 1 ? '#9ACCE0' : '#DDEBF0'),
          paddingTop: () => (compact ? 6 : 8),
          paddingBottom: () => (compact ? 6 : 8),
          paddingLeft: () => 9,
          paddingRight: () => 9,
        },
        margin: [0, 6, 0, compact ? 14 : 16],
      }]
    : [{ text: 'Belum ada data untuk bagian ini.', style: 'caption', margin: [0, 0, 0, 10] }];
}

function executiveKpiCard(r: ProjectReport): Content {
  if (!r.metrics) {
    return {
      table: {
        widths: ['*'],
        body: [[{
          stack: [
            { text: 'RINGKASAN HASIL BELUM TERSEDIA', fontSize: 8.5, bold: true, color: '#B45309', margin: [0, 0, 0, 4] },
            { text: printable(r.status), fontSize: 10, color: '#78350F', lineHeight: 1.38 },
          ],
          fillColor: '#FFFBEB',
        }]],
      },
      layout: {
        hLineWidth: () => 0.7,
        vLineWidth: (i: number) => (i === 0 ? 3 : 0.7),
        hLineColor: () => '#FDE68A',
        vLineColor: (i: number) => (i === 0 ? '#D97706' : '#FDE68A'),
        paddingTop: () => 11,
        paddingBottom: () => 11,
        paddingLeft: () => 14,
        paddingRight: () => 14,
      },
      unbreakable: true,
      margin: [0, 4, 0, 14],
    };
  }

  const m = r.metrics;
  const handledM3 = Math.max(0, m.baseline - m.residual);
  const handledPct = m.baseline > 0 ? (handledM3 / m.baseline) * 100 : null;
  const handledLiters = Math.round(handledM3 * 1000);

  return {
    table: {
      widths: ['*'],
      body: [[{
        stack: [
          {
            columns: [
              { text: `Paket aktif: ${printable(r.planName)}`, fontSize: 9.5, bold: true, color: '#0F2D42', width: '*' },
              { text: `Skenario ${printable(r.scenarioName)}`, fontSize: 8.5, color: '#4B677B', width: 'auto', alignment: 'right' },
            ],
            margin: [0, 0, 0, 10],
          },
          {
            columns: [
              {
                width: '*',
                stack: [
                  { text: 'AIR TERTANGANI', fontSize: 7.5, bold: true, color: '#4B677B', margin: [0, 0, 0, 3] },
                  { text: handledPct !== null ? `${number(handledPct)}%` : '0%', fontSize: 20, bold: true, color: '#0A7A8C' },
                  { text: `${number(handledM3)} m³ (${number(handledLiters)} L)`, fontSize: 8.5, color: '#2B5368', margin: [0, 2, 0, 0] },
                ],
              },
              {
                width: '*',
                stack: [
                  { text: 'SISA MELUAP', fontSize: 7.5, bold: true, color: '#4B677B', margin: [0, 0, 0, 3] },
                  { text: `${number(m.residual)} m³`, fontSize: 20, bold: true, color: '#0F2D42' },
                  { text: `Dari ${number(m.baseline)} m³ awal`, fontSize: 8.5, color: '#2B5368', margin: [0, 2, 0, 0] },
                ],
              },
              {
                width: '*',
                stack: [
                  { text: 'ESTIMASI BIAYA', fontSize: 7.5, bold: true, color: '#4B677B', margin: [0, 0, 0, 3] },
                  { text: currency(m.cost), fontSize: 15, bold: true, color: '#0F2D42', margin: [0, 3, 0, 0] },
                  { text: 'Biaya total paket', fontSize: 8.5, color: '#2B5368', margin: [0, 4, 0, 0] },
                ],
              },
              {
                width: '*',
                stack: [
                  { text: 'LAHAN SOLUSI', fontSize: 7.5, bold: true, color: '#4B677B', margin: [0, 0, 0, 3] },
                  { text: `${number(m.area)} m²`, fontSize: 18, bold: true, color: '#0F2D42', margin: [0, 1, 0, 0] },
                  { text: 'Luas area terpakai', fontSize: 8.5, color: '#2B5368', margin: [0, 3, 0, 0] },
                ],
              },
            ],
            columnGap: 10,
          },
        ],
        fillColor: '#EFF8FB',
      }]],
    },
    layout: {
      hLineWidth: () => 0.8,
      vLineWidth: () => 0.8,
      hLineColor: () => '#C7E3EC',
      vLineColor: () => '#C7E3EC',
      paddingTop: () => 13,
      paddingBottom: () => 13,
      paddingLeft: () => 14,
      paddingRight: () => 14,
    },
    unbreakable: true,
    margin: [0, 4, 0, 14],
  };
}

function healthSpotlightCard(r: ProjectReport): Content {
  const h = r.healthSummary;
  const tone = HEALTH_TONE[h.tone] ?? HEALTH_TONE.neutral;
  const topSteps = h.actionSteps.slice(0, 3);
  return {
    table: {
      widths: ['*'],
      body: [[{
        stack: [
          {
            columns: [
              { text: `KESEHATAN LINGKUNGAN · ${h.statusLabel.toUpperCase()}`, fontSize: 8.5, bold: true, color: tone.accent, width: '*' },
              {
                text: `Jentik DBD: ${h.mosquitoLabel}  /  Kontak Genangan: ${h.contactLabel}`,
                fontSize: 8,
                bold: true,
                color: tone.text,
                width: 'auto',
                alignment: 'right',
              },
            ],
            margin: [0, 0, 0, 5],
          },
          { text: printable(h.summary), fontSize: 9.5, color: '#1E3A4C', lineHeight: 1.38, margin: [0, 0, 0, topSteps.length ? 6 : 0] },
          ...(topSteps.length
            ? [{
                ul: topSteps.map((step) => ({
                  text: printable(step),
                  fontSize: 9,
                  color: '#2B5368',
                  margin: [0, 0, 0, 3] as [number, number, number, number],
                })),
                margin: [0, 0, 0, 0] as [number, number, number, number],
              }]
            : []),
        ],
        fillColor: tone.fill,
      }]],
    },
    layout: {
      hLineWidth: () => 0.7,
      vLineWidth: (i: number) => (i === 0 ? 3 : 0.7),
      hLineColor: () => tone.border,
      vLineColor: (i: number) => (i === 0 ? tone.accent : tone.border),
      paddingTop: () => 11,
      paddingBottom: () => 11,
      paddingLeft: () => 14,
      paddingRight: () => 14,
    },
    unbreakable: true,
    margin: [0, 0, 0, 16],
  };
}

function verificationCallout(heading: Content, blocks: Content[]): Content {
  return {
    table: {
      widths: ['*'],
      body: [[{
        stack: [heading, ...blocks],
        fillColor: '#FFFBF2',
      }]],
    },
    layout: {
      hLineWidth: () => 0.7,
      vLineWidth: (i: number) => (i === 0 ? 3 : 0.7),
      hLineColor: () => '#F2D69E',
      vLineColor: (i: number) => (i === 0 ? '#D97706' : '#F2D69E'),
      paddingTop: () => 12,
      paddingBottom: () => 10,
      paddingLeft: () => 14,
      paddingRight: () => 14,
    },
    margin: [0, 4, 0, 16],
  };
}

function sehatHealthPillarCard(r: ProjectReport): Content {
  const h = r.healthSummary;
  const tone = HEALTH_TONE[h.tone] ?? HEALTH_TONE.neutral;
  const mos = RISK_STYLE[h.mosquitoRisk] ?? RISK_STYLE.perlu_cek;
  const con = RISK_STYLE[h.contactRisk] ?? RISK_STYLE.perlu_cek;

  return {
    table: {
      widths: ['*'],
      body: [[{
        stack: [
          {
            columns: [
              { text: `KESEHATAN LINGKUNGAN · ${h.statusLabel.toUpperCase()}`, fontSize: 8.5, bold: true, color: tone.accent, width: '*' },
              ...(h.beforeLabel
                ? [{ text: printable(`${h.beforeLabel} ke ${h.statusLabel}`), fontSize: 8, bold: true, color: tone.text, width: 'auto', alignment: 'right' as const }]
                : []),
            ],
            margin: [0, 0, 0, 6],
          },
          { text: printable(h.summary), fontSize: 10, bold: true, color: '#0F2D42', lineHeight: 1.4, margin: [0, 0, 0, 10] },
          {
            columns: [
              {
                width: '*',
                table: {
                  widths: ['*'],
                  body: [[{
                    stack: [
                      { text: 'RISIKO JENTIK NYAMUK (DBD)', fontSize: 7.5, bold: true, color: '#4B677B', margin: [0, 0, 0, 2] },
                      { text: h.mosquitoLabel, fontSize: 13, bold: true, color: mos.accent, margin: [0, 0, 0, 3] },
                      { text: 'Siklus Aedes 7–10 hari: tutup rapat tangki, kasa nyamuk, & cek rutin tiap pekan.', fontSize: 8, color: '#315B70', lineHeight: 1.32 },
                    ],
                    fillColor: '#FFFFFF',
                  }]],
                },
                layout: {
                  hLineWidth: () => 0.6,
                  vLineWidth: (i: number) => (i === 0 ? 2.5 : 0.6),
                  hLineColor: () => mos.border,
                  vLineColor: (i: number) => (i === 0 ? mos.accent : mos.border),
                  paddingTop: () => 8,
                  paddingBottom: () => 8,
                  paddingLeft: () => 10,
                  paddingRight: () => 10,
                },
              },
              {
                width: '*',
                table: {
                  widths: ['*'],
                  body: [[{
                    stack: [
                      { text: 'KONTAK GENANGAN (LEPTOSPIROSIS)', fontSize: 7.5, bold: true, color: '#4B677B', margin: [0, 0, 0, 2] },
                      { text: h.contactLabel, fontSize: 13, bold: true, color: con.accent, margin: [0, 0, 0, 3] },
                      { text: 'Area aktivitas & jalur jalan harus surut < 24 jam agar aman dari air kotor.', fontSize: 8, color: '#315B70', lineHeight: 1.32 },
                    ],
                    fillColor: '#FFFFFF',
                  }]],
                },
                layout: {
                  hLineWidth: () => 0.6,
                  vLineWidth: (i: number) => (i === 0 ? 2.5 : 0.6),
                  hLineColor: () => con.border,
                  vLineColor: (i: number) => (i === 0 ? con.accent : con.border),
                  paddingTop: () => 8,
                  paddingBottom: () => 8,
                  paddingLeft: () => 10,
                  paddingRight: () => 10,
                },
              },
            ],
            columnGap: 10,
          },
        ],
        fillColor: tone.fill,
      }]],
    },
    layout: {
      hLineWidth: () => 0.8,
      vLineWidth: (i: number) => (i === 0 ? 3.5 : 0.8),
      hLineColor: () => tone.border,
      vLineColor: (i: number) => (i === 0 ? tone.accent : tone.border),
      paddingTop: () => 12,
      paddingBottom: () => 12,
      paddingLeft: () => 14,
      paddingRight: () => 14,
    },
    unbreakable: true,
    margin: [0, 2, 0, 14],
  };
}

/** Health-first, polygon-free report specifically designed for TIRTA Sehat PDF/HTML downloads. */
export function sehatReportPdfDefinition(r: ProjectReport): TDocumentDefinitions {
  const h = r.healthSummary;
  const badge = STATE_BADGE[r.state];

  const section = (id: string) => r.sections.find((s) => s.id === id);
  const summarySec = section('summary');
  const planSec = section('plan');
  const rainSec = section('rain');
  const comparisonSec = section('comparison');
  const parcelSec = section('parcel');
  const verificationSec = section('verification');

  const summaryFigures = (summarySec?.blocks.filter((b) => b.kind === 'figure') ?? []) as Array<Extract<ReportBlock, { kind: 'figure' }>>;
  const balanceFig = summaryFigures[0];
  const resourceFig = summaryFigures[1];
  const summaryTexts = (summarySec?.blocks.filter((b) => b.kind === 'text') ?? []) as Array<Extract<ReportBlock, { kind: 'text' }>>;
  const coreSummaryTexts = summaryTexts
    .filter((t) => !t.text.startsWith('Hasil adalah neraca volume satu kejadian'))
    .slice(0, 3);

  // Page 2: Checklist items + actionSteps deduplicated cleanly
  const checklistRows: Array<{ title: string; detail: string; priority: 'Wajib' | 'Saran' }> = h.checklistItems.map((item) => ({
    title: item.label,
    detail: item.message,
    priority: item.severity === 'warn' ? 'Wajib' : 'Saran',
  }));
  for (const step of h.actionSteps) {
    const lower = step.toLowerCase();
    const alreadyCovered = checklistRows.some(
      (row) => lower.includes(row.title.toLowerCase()) || row.detail.toLowerCase().includes(lower.slice(0, 22)),
    );
    if (!alreadyCovered) {
      checklistRows.push({ title: 'Langkah pencegahan 7 hari', detail: step, priority: 'Saran' });
    }
  }

  const monitorStatsLabel =
    h.monitoringStats.totalChecks > 0
      ? `Riwayat pemantauan: ${h.monitoringStats.totalChecks} kali dicek (${h.monitoringStats.safeChecks} kali aman).`
      : 'Belum ada riwayat cek — mulai rutinitas cek 7 hari setelah instalasi terpasang.';

  // Page 3: Area breakdown WITHOUT <polygon parcel sketch
  const parcelNonPolygonBlocks = (parcelSec?.blocks ?? []).filter(
    (b) => !(b.kind === 'figure' && b.svg.includes('<polygon')) && b.kind !== 'text',
  );

  // Page 4: Verification + Recommendations + Kemenkes/WHO References
  const recommendationActions = r.recommendation?.actions ?? [];
  const verificationListItems =
    verificationSec?.blocks.flatMap((b) => (b.kind === 'list' ? b.items : [])) ?? [];

  const appendixSections = r.sections.filter((s) =>
    r.detail === 'detailed'
      ? ['context', 'method', 'provenance', 'data-notes', 'sources'].includes(s.id)
      : ['provenance', 'data-notes', 'sources'].includes(s.id),
  );

  return {
    pageSize: 'A4',
    pageMargins: [44, 54, 44, 50],
    info: {
      title: `${r.title} — Laporan TIRTA Sehat`,
      author: 'TIRTA Sehat',
      subject: 'Ringkasan Pengelolaan Air Hujan & Kesehatan Lingkungan',
      creationDate: new Date(r.updatedAt),
      modDate: new Date(r.updatedAt),
    },
    defaultStyle: { font: 'Roboto', fontSize: 10, lineHeight: 1.42, color: '#1E3A4C' },
    pageBreakBefore: (node, queries) => node.headlineLevel === 1 && queries.getFollowingNodesOnPage().length === 0,
    styles: {
      h1: { fontSize: 23, bold: true, color: '#0F2D42', lineHeight: 1.18 },
      h2: { fontSize: 14, bold: true, color: '#0F2D42' },
      caption: { fontSize: 8.5, color: '#4B677B', lineHeight: 1.32 },
      eyebrow: { fontSize: 8.5, bold: true, color: '#0A7A8C' },
    },
    header: () => ({
      stack: [
        {
          columns: [
            { text: `TIRTA SEHAT  /  ${r.detail === 'summary' ? 'LAPORAN AIR & KESEHATAN' : 'LAPORAN RINCI'}`, style: 'eyebrow', width: '*' },
            { text: badge.label, fontSize: 7.5, bold: true, color: badge.color, width: 'auto', alignment: 'right' },
          ],
          margin: [44, 20, 44, 5],
        },
        { canvas: [{ type: 'line', x1: 44, y1: 0, x2: 551, y2: 0, lineWidth: 0.8, lineColor: '#D6E9F0' }] },
      ],
    }),
    footer: (page, total) => ({
      stack: [
        { canvas: [{ type: 'line', x1: 44, y1: 0, x2: 551, y2: 0, lineWidth: 0.6, lineColor: '#DCEBF0' }] },
        {
          columns: [
            { text: `TIRTA Sehat · revisi ${r.revision} · perlindungan air hujan & kesehatan halaman`, width: '*' },
            { text: `Halaman ${page} / ${total}`, alignment: 'right', width: 'auto' },
          ],
          fontSize: 8,
          color: '#5C798C',
          margin: [44, 8, 44, 0],
        },
      ],
    }),
    content: [
      // PAGE 1: Executive Health + Water Overview
      { text: r.title, style: 'h1', margin: [0, 2, 0, 5] },
      {
        text: `${r.scenarioName} · Revisi ${r.revision} · ${r.mode === 'demo' ? 'Contoh sintetis (bukan data lapangan)' : 'Data & asumsi pengguna'}${r.detail === 'detailed' ? ` · Snapshot: ${r.updatedAt}` : ''}`,
        style: 'caption',
        margin: [0, 0, 0, 12],
      },
      sehatHealthPillarCard(r),
      executiveKpiCard(r),
      ...(balanceFig ? [framedFigure(balanceFig.svg, balanceFig.caption, true, 160, 12)] : []),
      { text: 'Ringkasan Dampak Air Hujan', style: 'h2', margin: [0, 4, 0, 8] },
      ...(coreSummaryTexts.length
        ? coreSummaryTexts.flatMap((t) => block(t, true))
        : [{ text: printable(r.status), lineHeight: 1.42, margin: [0, 0, 0, 10] } as Content]),

      // PAGE 2: Dedicated Environmental Health & 7-Day Monitoring Guide
      { text: 'PILAR KESEHATAN LINGKUNGAN · PSN 3M PLUS & SANITASI WHO', style: 'eyebrow', pageBreak: 'before', margin: [0, 0, 0, 5] },
      { text: 'Panduan Kesehatan Lingkungan & Pemantauan 7 Hari', style: 'h1', margin: [0, 0, 0, 10] },
      ...(h.reasons.length
        ? [
            { text: 'Dasar Penilaian Risiko di Lokasi Anda', style: 'h2', margin: [0, 2, 0, 7] } as Content,
            {
              ul: h.reasons.map((reason) => ({
                text: printable(reason),
                lineHeight: 1.38,
                margin: [0, 0, 0, 5] as [number, number, number, number],
              })),
              margin: [0, 0, 0, 12] as [number, number, number, number],
            } as Content,
          ]
        : []),
      { text: 'Checklist Keamanan Kesehatan Solusi & Halaman', style: 'h2', margin: [0, 2, 0, 8] },
      ...(checklistRows.length
        ? [{
            table: {
              headerRows: 1,
              dontBreakRows: true,
              widths: [24, '*', 54],
              body: [
                [
                  { text: 'Cek', bold: true, fontSize: 9, fillColor: '#E5F4F8', color: '#0F2D42', alignment: 'center' as const },
                  { text: 'Langkah Kesehatan & Sanitasi', bold: true, fontSize: 9.5, fillColor: '#E5F4F8', color: '#0F2D42' },
                  { text: 'Prioritas', bold: true, fontSize: 9, fillColor: '#E5F4F8', color: '#0F2D42', alignment: 'center' as const },
                ],
                ...checklistRows.map((row, idx) => [
                  { text: '[  ]', fontSize: 9.5, color: '#0A7A8C', bold: true, alignment: 'center' as const, ...(idx % 2 === 1 ? { fillColor: '#F9FCFD' } : {}) },
                  {
                    stack: [
                      { text: printable(row.title), bold: true, fontSize: 9.5, color: '#0F2D42', margin: [0, 0, 0, 2] },
                      { text: printable(row.detail), fontSize: 9, color: '#315B70', lineHeight: 1.36 },
                    ],
                    ...(idx % 2 === 1 ? { fillColor: '#F9FCFD' } : {}),
                  },
                  {
                    text: row.priority,
                    fontSize: 8.5,
                    bold: true,
                    color: row.priority === 'Wajib' ? '#B45309' : '#0A7A8C',
                    alignment: 'center' as const,
                    ...(idx % 2 === 1 ? { fillColor: '#F9FCFD' } : {}),
                  },
                ]),
              ],
            },
            layout: {
              hLineWidth: (i: number) => (i === 1 ? 1 : 0.5),
              vLineWidth: () => 0,
              hLineColor: (i: number) => (i === 1 ? '#9ACCE0' : '#DDEBF0'),
              paddingTop: () => 7,
              paddingBottom: () => 7,
              paddingLeft: () => 8,
              paddingRight: () => 8,
            },
            margin: [0, 2, 0, 14] as [number, number, number, number],
          } as Content]
        : [{ text: 'Tidak ada temuan keamanan tambahan.', color: '#4B677B', margin: [0, 0, 0, 12] } as Content]),
      {
        table: {
          widths: ['*'],
          body: [[{
            stack: [
              { text: 'JADWAL PEMANTAUAN RUTIN 7 HARI (SIKLUS JENTIK DBD)', fontSize: 8.5, bold: true, color: '#0D9488', margin: [0, 0, 0, 4] },
              { text: monitorStatsLabel, fontSize: 9.5, bold: true, color: '#0F2D42', margin: [0, 0, 0, 6] },
              {
                ul: h.monitoringPrompts.map((prompt) => ({
                  text: printable(prompt),
                  fontSize: 9,
                  color: '#1E3A4C',
                  lineHeight: 1.38,
                  margin: [0, 0, 0, 4] as [number, number, number, number],
                })),
                margin: [0, 0, 0, 0] as [number, number, number, number],
              },
            ],
            fillColor: '#EEFBF8',
          }]],
        },
        layout: {
          hLineWidth: () => 0.7,
          vLineWidth: (i: number) => (i === 0 ? 3 : 0.7),
          hLineColor: () => '#BEECE2',
          vLineColor: (i: number) => (i === 0 ? '#0D9488' : '#BEECE2'),
          paddingTop: () => 11,
          paddingBottom: () => 10,
          paddingLeft: () => 14,
          paddingRight: () => 14,
        },
        unbreakable: true,
        margin: [0, 0, 0, 14],
      },
      {
        table: {
          widths: ['*'],
          body: [[{
            stack: [
              { text: 'PROTOKOL CEPAT SAAT HUJAN DERAS / GENANGAN', fontSize: 8.5, bold: true, color: '#B45309', margin: [0, 0, 0, 5] },
              {
                ul: h.emergencySteps.map((step) => ({
                  text: printable(step),
                  fontSize: 9,
                  color: '#78350F',
                  lineHeight: 1.38,
                  margin: [0, 0, 0, 4] as [number, number, number, number],
                })),
                margin: [0, 0, 0, 0] as [number, number, number, number],
              },
            ],
            fillColor: '#FFFBEB',
          }]],
        },
        layout: {
          hLineWidth: () => 0.7,
          vLineWidth: (i: number) => (i === 0 ? 3 : 0.7),
          hLineColor: () => '#FDE68A',
          vLineColor: (i: number) => (i === 0 ? '#D97706' : '#FDE68A'),
          paddingTop: () => 11,
          paddingBottom: () => 10,
          paddingLeft: () => 14,
          paddingRight: () => 14,
        },
        unbreakable: true,
        margin: [0, 0, 0, 10],
      },

      // PAGE 3: Solutions, Rainfall Resilience & Clean Area Table (NO Polygon Sketch!)
      { text: 'DETAIL SOLUSI & KONTRIBUSI AREA (TANPA SKETSA POLIGON)', style: 'eyebrow', pageBreak: 'before', margin: [0, 0, 0, 5] },
      { text: planSec?.title ?? 'Solusi Terpilih', style: 'h2', margin: [0, 0, 0, 8] },
      ...(planSec ? planSec.blocks.flatMap((b) => block(b, true)) : []),
      ...(resourceFig ? [framedFigure(resourceFig.svg, resourceFig.caption, true, 120, 14)] : []),
      ...(rainSec
        ? [
            { text: rainSec.title, style: 'h2', headlineLevel: 1, margin: [0, 6, 0, 8] } as Content,
            ...rainSec.blocks.flatMap((b) => block(b, true)),
          ]
        : []),
      ...(comparisonSec
        ? [
            {
              stack: [
                { text: comparisonSec.title, style: 'h2', margin: [0, 6, 0, 8] } as Content,
                ...comparisonSec.blocks.flatMap((b) => block(b, true)),
              ],
              unbreakable: true,
            } as Content,
          ]
        : []),
      { text: 'Rincian Area & Penyumbang Air Hujan', style: 'h2', headlineLevel: 1, margin: [0, 6, 0, 8] },
      ...(parcelNonPolygonBlocks.length
        ? parcelNonPolygonBlocks.flatMap((b) => block(b, true))
        : [{ text: 'Belum ada rincian area yang dicatat.', color: '#4B677B', margin: [0, 0, 0, 12] } as Content]),

      // PAGE 4: Verification Action Plan, Recommendations & Kemenkes/WHO References
      { text: 'RENCANA AKSI & RUJUKAN RESMI', style: 'eyebrow', pageBreak: 'before', margin: [0, 0, 0, 5] },
      { text: 'Prioritas Sebelum Pemasangan & Rekomendasi', style: 'h1', margin: [0, 0, 0, 10] },
      ...(r.recommendation?.userReason
        ? [{
            table: {
              widths: ['auto', '*'],
              body: [[
                { text: 'Alasan pilihan Anda', bold: true, color: '#0F2D42', fontSize: 9.5 },
                { text: printable(r.recommendation.userReason), fontSize: 9.5, color: '#1E3A4C' },
              ]],
            },
            layout: {
              hLineWidth: () => 0.7,
              vLineWidth: (i: number) => (i === 0 ? 3 : 0.7),
              hLineColor: () => '#C7E3EC',
              vLineColor: (i: number) => (i === 0 ? '#0A7A8C' : '#C7E3EC'),
              paddingTop: () => 9,
              paddingBottom: () => 9,
              paddingLeft: () => 11,
              paddingRight: () => 11,
            },
            fillColor: '#EFF8FB',
            margin: [0, 0, 0, 14] as [number, number, number, number],
          } as Content]
        : []),
      ...(recommendationActions.length
        ? [{
            table: {
              headerRows: 1,
              dontBreakRows: recommendationActions.every((item) => item.title.length + item.detail.length < 700),
              widths: [26, '*'],
              body: [
                [
                  { text: 'No.', bold: true, fontSize: 9.5, color: '#0F2D42', fillColor: '#E5F4F8' },
                  { text: 'Prioritas sebelum diterapkan', bold: true, fontSize: 10, color: '#0F2D42', fillColor: '#E5F4F8' },
                ],
                ...recommendationActions.map((item, idx) => [
                  { text: String(idx + 1), color: '#496b7c' },
                  {
                    stack: [
                      { text: printable(item.title), bold: true, color: '#0F2D42', margin: [0, 0, 0, 2] },
                      { text: printable(item.detail), fontSize: 9, lineHeight: 1.38, color: '#2B5368' },
                    ],
                    ...(idx % 2 === 1 ? { fillColor: '#F9FCFD' } : {}),
                  },
                ]),
              ],
            },
            layout: {
              hLineWidth: (i: number) => (i === 1 ? 1 : 0.5),
              vLineWidth: () => 0,
              hLineColor: (i: number) => (i === 1 ? '#9ACCE0' : '#DDEBF0'),
              paddingTop: () => 8,
              paddingBottom: () => 8,
              paddingLeft: () => 10,
              paddingRight: () => 10,
            },
            margin: [0, 0, 0, 14] as [number, number, number, number],
          } as Content]
        : []),
      ...(verificationListItems.length
        ? [verificationCallout(
            { text: 'Asumsi Penting & Catatan Data', style: 'h2', margin: [0, 0, 0, 6] },
            [{
              ul: verificationListItems.map((item) => ({
                text: printable(item),
                fontSize: 9,
                lineHeight: 1.38,
                margin: [0, 0, 0, 4] as [number, number, number, number],
              })),
            }],
          )]
        : []),
      ...(r.recommendation
        ? [{
            columns: [
              {
                width: '*',
                stack: [
                  { text: 'Kenapa pilihan ini masuk akal', style: 'h2', margin: [0, 0, 0, 7] },
                  {
                    ul: r.recommendation.strengths.map((t) => ({
                      text: printable(t),
                      fontSize: 9,
                      lineHeight: 1.38,
                      margin: [0, 0, 0, 5] as [number, number, number, number],
                    })),
                  },
                ],
              },
              {
                width: '*',
                stack: [
                  { text: 'Jika ingin meningkatkan hasil', style: 'h2', margin: [0, 0, 0, 7] },
                  ...(r.recommendation.improvement.length
                    ? [{
                        ul: r.recommendation.improvement.map((t) => ({
                          text: printable(t),
                          fontSize: 9,
                          lineHeight: 1.38,
                          margin: [0, 0, 0, 5] as [number, number, number, number],
                        })),
                      }]
                    : [{ text: 'Tidak ada fokus tambahan yang muncul dari sisa limpasan pada skenario aktif.', fontSize: 9, color: '#4B677B' }]),
                ],
                margin: [14, 0, 0, 0] as [number, number, number, number],
              },
            ],
            columnGap: 16,
            unbreakable: true,
            margin: [0, 2, 0, 16] as [number, number, number, number],
          } as Content]
        : []),
      {
        table: {
          widths: ['*'],
          body: [[{
            stack: [
              { text: 'RUJUKAN KESEHATAN LINGKUNGAN & BATAS PENGGUNAAN', fontSize: 8.5, bold: true, color: '#0A7A8C', margin: [0, 0, 0, 6] },
              {
                ul: [
                  { text: 'Kemenkes RI — PSN 3M Plus (DBD): Siklus telur hingga nyamuk Aedes aegypti dewasa berlangsung 7–10 hari; kuras & cek wadah air minimal tiap 7 hari serta tutup rapat.', fontSize: 9, lineHeight: 1.38, margin: [0, 0, 0, 4] as [number, number, number, number] },
                  { text: 'Kemenkes RI — Pencegahan Leptospirosis: Hindari kontak langsung kulit dengan genangan atau lumpur sisa banjir; gunakan sepatu bot dan sarung tangan karet saat membersihkan saluran.', fontSize: 9, lineHeight: 1.38, margin: [0, 0, 0, 4] as [number, number, number, number] },
                  { text: 'WHO — Rainwater Harvesting Hygiene: Tangki non-minum wajib memakai tutup rapat, kasa anti-nyamuk <= 1 mm, pembuang air hujan pertama (first-flush), dan tanda bukan air minum.', fontSize: 9, lineHeight: 1.38, margin: [0, 0, 0, 6] as [number, number, number, number] },
                ],
              },
              { text: printable(h.disclaimer), fontSize: 8.5, color: '#4B677B', lineHeight: 1.35, margin: [0, 2, 0, 3] },
              { text: 'Hasil neraca air merupakan pra-perencanaan volume satu kejadian berdasarkan data yang dimasukkan. Bukan pengganti desain teknik sipil atau uji laboratorium kualitas air.', fontSize: 8.5, color: '#4B677B', lineHeight: 1.35 },
            ],
            fillColor: '#F8FCFE',
          }]],
        },
        layout: {
          hLineWidth: () => 0.7,
          vLineWidth: () => 0.7,
          hLineColor: () => '#DCECF2',
          vLineColor: () => '#DCECF2',
          paddingTop: () => 11,
          paddingBottom: () => 11,
          paddingLeft: () => 13,
          paddingRight: () => 13,
        },
        unbreakable: true,
        margin: [0, 4, 0, 12],
      },
      ...appendixSections.flatMap((s) => [
        { text: s.title, style: 'h2', headlineLevel: 1, margin: [0, 12, 0, 8] } as Content,
        ...s.blocks.flatMap((b) => block(b, r.detail === 'summary')),
      ]),
      ...(r.detail === 'detailed'
        ? [{ text: `Model laporan v${r.version} / Identitas input: ${r.inputFingerprint}`, style: 'caption', unbreakable: true, margin: [0, 10, 0, 0] } as Content]
        : []),
    ],
  };
}

export function reportPdfDefinition(r: ProjectReport): TDocumentDefinitions {
  const smallParcel = r.sections.find((s) => s.id === 'parcel')?.blocks.find((b) => b.kind === 'table');
  const smallMap =
    smallParcel?.kind === 'table' &&
    smallParcel.rows.length <= 2 &&
    r.sections.find((s) => s.id === 'plan')?.blocks.every((b) => b.kind === 'table' && b.rows.length === 0);
  const mapHeight = smallMap ? 92 : 168;

  const nonEmptySections = r.sections.filter((s) => s.blocks.some((b) => b.kind !== 'table' || b.rows.length > 0));
  const sections = r.detail === 'summary' ? prioritizeSummarySections(nonEmptySections) : r.sections;

  const badge = STATE_BADGE[r.state];

  const recommendationPage: Content[] = r.recommendation
    ? [{
        pageBreak: 'before',
        stack: [
          { text: 'REKOMENDASI & RENCANA AKSI', style: 'eyebrow', margin: [0, 0, 0, 6] },
          { text: printable(r.recommendation.headline), style: 'h1', margin: [0, 0, 0, 8] },
          { text: printable(r.recommendation.summary), color: '#4B677B', lineHeight: 1.42, margin: [0, 0, 0, 14] },
          ...(r.recommendation.userReason
            ? [{
                table: {
                  widths: ['auto', '*'],
                  body: [[
                    { text: 'Alasan pilihan Anda', bold: true, color: '#0F2D42', fontSize: 9.5 },
                    { text: printable(r.recommendation.userReason), fontSize: 9.5, color: '#1E3A4C' },
                  ]],
                },
                layout: {
                  hLineWidth: () => 0.7,
                  vLineWidth: (i: number) => (i === 0 ? 3 : 0.7),
                  hLineColor: () => '#C7E3EC',
                  vLineColor: (i: number) => (i === 0 ? '#0A7A8C' : '#C7E3EC'),
                  paddingTop: () => 9,
                  paddingBottom: () => 9,
                  paddingLeft: () => 11,
                  paddingRight: () => 11,
                },
                fillColor: '#EFF8FB',
                margin: [0, 0, 0, 16],
              } as Content]
            : []),
          {
            stack: [
              { text: 'Kenapa pilihan ini masuk akal', style: 'h2', margin: [0, 0, 0, 8] },
              {
                ul: r.recommendation.strengths.map((text) => ({
                  text: printable(text),
                  lineHeight: 1.4,
                  margin: [0, 0, 0, 6],
                })),
              },
            ],
            margin: [0, 0, 0, 14],
          },
          ...(r.recommendation.actions.length
            ? [{
                table: {
                  headerRows: 1,
                  dontBreakRows: r.recommendation.actions.every(
                    (item) => item.title.length + item.detail.length < 700,
                  ),
                  widths: [26, '*'],
                  body: [
                    [
                      { text: 'No.', bold: true, fontSize: 9.5, color: '#0F2D42', fillColor: '#E5F4F8' },
                      { text: 'Prioritas sebelum diterapkan', bold: true, fontSize: 10.5, color: '#0F2D42', fillColor: '#E5F4F8' },
                    ],
                    ...r.recommendation.actions.map((item, index) => [
                      { text: String(index + 1), color: '#496b7c' },
                      {
                        stack: [
                          { text: printable(item.title), bold: true, color: '#0F2D42', margin: [0, 0, 0, 3] },
                          { text: printable(item.detail), lineHeight: 1.38, color: '#2B5368' },
                        ],
                        ...(index % 2 === 1 ? { fillColor: '#F9FCFD' } : {}),
                      },
                    ]),
                  ],
                },
                layout: {
                  hLineWidth: (i: number) => (i === 1 ? 1 : 0.5),
                  vLineWidth: () => 0,
                  hLineColor: (i: number) => (i === 1 ? '#9ACCE0' : '#DDEBF0'),
                  paddingTop: () => 9,
                  paddingBottom: () => 9,
                  paddingLeft: () => 10,
                  paddingRight: () => 10,
                },
                margin: [0, 0, 0, 18],
              } as Content]
            : [{ text: 'Prioritas sebelum diterapkan', style: 'h2', margin: [0, 0, 0, 7] }, { text: 'Tidak ada pemeriksaan tambahan yang dibangkitkan dari data rencana saat ini.', color: '#4B677B', margin: [0, 0, 0, 14] }] as Content[]),
          {
            columns: [
              {
                width: '*',
                stack: [
                  { text: 'Ketahanan pada skenario hujan', style: 'h2', margin: [0, 0, 0, 8] },
                  {
                    ul: r.recommendation.scenarioNotes.map((text) => ({
                      text: printable(text),
                      lineHeight: 1.38,
                      margin: [0, 0, 0, 5],
                    })),
                  },
                ],
              },
              {
                width: '*',
                stack: [
                  { text: 'Jika ingin meningkatkan hasil', style: 'h2', margin: [0, 0, 0, 8] },
                  ...(r.recommendation.improvement.length
                    ? [{
                        ul: r.recommendation.improvement.map((text) => ({
                          text: printable(text),
                          lineHeight: 1.38,
                          margin: [0, 0, 0, 5],
                        })),
                      }]
                    : [{ text: 'Tidak ada fokus tambahan yang muncul dari sisa limpasan pada skenario aktif.', color: '#4B677B' }]),
                ],
                margin: [16, 0, 0, 0],
              },
            ],
            columnGap: 18,
            unbreakable:
              r.recommendation.scenarioNotes.join('').length + r.recommendation.improvement.join('').length < 1500,
          },
        ],
      } as Content]
    : [];

  return {
    pageSize: 'A4',
    pageMargins: [44, 54, 44, 50],
    info: {
      title: `${r.title} — Laporan TIRTA Sehat`,
      author: 'TIRTA Sehat',
      subject: 'Ringkasan Rencana Pengelolaan Air Hujan & Kesehatan Lingkungan',
      creationDate: new Date(r.updatedAt),
      modDate: new Date(r.updatedAt),
    },
    defaultStyle: { font: 'Roboto', fontSize: 10, lineHeight: 1.42, color: '#1E3A4C' },
    pageBreakBefore: (node, queries) => node.headlineLevel === 1 && queries.getFollowingNodesOnPage().length === 0,
    styles: {
      h1: { fontSize: 24, bold: true, color: '#0F2D42', lineHeight: 1.18 },
      h2: { fontSize: r.detail === 'summary' ? 14 : 15.5, bold: true, color: '#0F2D42' },
      caption: { fontSize: 8.5, color: '#4B677B', lineHeight: 1.32 },
      eyebrow: { fontSize: 8.5, bold: true, color: '#0A7A8C' },
    },
    header: () => ({
      stack: [
        {
          columns: [
            { text: `TIRTA SEHAT  /  ${r.detail === 'summary' ? 'LAPORAN RINGKAS' : 'LAPORAN RINCI'}`, style: 'eyebrow', width: '*' },
            { text: badge.label, fontSize: 7.5, bold: true, color: badge.color, width: 'auto', alignment: 'right' },
          ],
          margin: [44, 20, 44, 5],
        },
        {
          canvas: [{ type: 'line', x1: 44, y1: 0, x2: 551, y2: 0, lineWidth: 0.8, lineColor: '#D6E9F0' }],
        },
      ],
    }),
    footer: (page, total) => ({
      stack: [
        { canvas: [{ type: 'line', x1: 44, y1: 0, x2: 551, y2: 0, lineWidth: 0.6, lineColor: '#DCEBF0' }] },
        {
          columns: [
            { text: `TIRTA Sehat · revisi ${r.revision} · pra-perencanaan air hujan`, width: '*' },
            { text: `Halaman ${page} / ${total}`, alignment: 'right', width: 'auto' },
          ],
          fontSize: 8,
          color: '#5C798C',
          margin: [44, 8, 44, 0],
        },
      ],
    }),
    content: [
      { text: r.title, style: 'h1', margin: [0, 2, 0, 6] },
      {
        text: `${r.scenarioName} · Revisi ${r.revision} · ${r.mode === 'demo' ? 'Contoh sintetis (bukan data lapangan)' : 'Data & asumsi pengguna'}${r.detail === 'detailed' ? ` · Snapshot: ${r.updatedAt}` : ''}`,
        style: 'caption',
        margin: [0, 0, 0, 10],
      },
      { text: printable(r.status), fontSize: 9.5, color: badge.color, margin: [0, 0, 0, 10] },
      executiveKpiCard(r),
      healthSpotlightCard(r),
      ...sections.flatMap((s, index): Content[] => {
        const heading: Content = {
          text: s.title,
          style: 'h2',
          headlineLevel: 1,
          margin: [0, index > 0 ? (r.detail === 'summary' ? 14 : 18) : 2, 0, r.detail === 'summary' ? 8 : 11],
        };
        if (s.id === 'verification' && r.detail === 'summary') {
          const innerHeading: Content = { text: s.title, style: 'h2', margin: [0, 0, 0, 8] };
          return [verificationCallout(innerHeading, s.blocks.flatMap((b) => block(b, true, mapHeight)))];
        }
        // Keep the parcel heading attached to its map; unbreakable + direct heading text preserves layout and contracts.
        if (s.id === 'parcel' && s.blocks[0]?.kind === 'text' && s.blocks[1]?.kind === 'figure') {
          return [
            { stack: [heading, ...s.blocks.slice(0, 2).flatMap((b) => block(b, r.detail === 'summary', mapHeight))], unbreakable: true },
            ...s.blocks.slice(2).flatMap((b) => block(b, r.detail === 'summary', mapHeight)),
          ];
        }
        const first = s.blocks[0];
        const comparisonTable = s.blocks[1];
        if (
          s.id === 'comparison' &&
          first?.kind === 'text' &&
          first.text.length < 220 &&
          comparisonTable?.kind === 'table' &&
          comparisonTable.rows.length <= 4 &&
          comparisonTable.rows.every((row) => row.every((value) => value.length < 220))
        ) {
          return [
            { stack: [heading, ...s.blocks.slice(0, 2).flatMap((b) => block(b, r.detail === 'summary', mapHeight))], unbreakable: true },
            ...s.blocks.slice(2).flatMap((b) => block(b, r.detail === 'summary', mapHeight)),
          ];
        }
        if (
          first?.kind === 'table' &&
          first.rows.length <= 4 &&
          first.rows.every((row) => row.every((value) => value.length < 220))
        ) {
          return [
            { stack: [heading, ...block(first, r.detail === 'summary', mapHeight)], unbreakable: true },
            ...s.blocks.slice(1).flatMap((b) => block(b, r.detail === 'summary', mapHeight)),
          ];
        }
        return [heading, ...s.blocks.flatMap((b) => block(b, r.detail === 'summary', mapHeight))];
      }),
      ...(r.detail === 'detailed'
        ? [{ text: `Model laporan v${r.version} / Identitas input: ${r.inputFingerprint}`, style: 'caption', unbreakable: true, margin: [0, 10, 0, 0] } as Content]
        : []),
      ...recommendationPage,
    ],
  };
}

/** Only loaded for PDF export; packaged fonts and all code work without a server. */
export async function reportPdfBlob(r: ProjectReport, options: { variant?: 'sehat' | 'legacy' } = {}): Promise<Blob> {
  const [{ default: pdf }, { default: fonts }] = await Promise.all([
    import('pdfmake/build/pdfmake'),
    import('pdfmake/build/vfs_fonts'),
  ]);
  pdf.addVirtualFileSystem(fonts);
  const definition = options.variant === 'legacy' ? reportPdfDefinition(r) : sehatReportPdfDefinition(r);
  return pdf.createPdf(definition).getBlob();
}
