import { Capacitor, registerPlugin } from '@capacitor/core';
import type { ProjectReport, ReportBlock, ReportSection } from './projectReport';
import { number, currency } from './projectReport';
import { escapeXml as esc } from './reportFigures';
import styles from './report.css?raw';

const SUMMARY_PRIORITY = ['summary', 'verification', 'plan', 'rain', 'comparison', 'parcel'] as const;

function orderedSections(r: ProjectReport): ReportSection[] {
  if (r.detail !== 'summary') return r.sections;
  const out: ReportSection[] = [];
  const used = new Set<string>();
  for (const id of SUMMARY_PRIORITY) {
    const match = r.sections.find((s) => s.id === id);
    if (match) {
      out.push(match);
      used.add(match.id);
    }
  }
  for (const s of r.sections) {
    if (!used.has(s.id) && s.id !== 'health') out.push(s);
  }
  return out;
}

export function reportBlockHtml(b: ReportBlock): string {
  if (b.kind === 'text') return `<p>${esc(b.text).replaceAll('\n', '<br>')}</p>`;
  if (b.kind === 'list') return b.items.length ? `<ul>${b.items.map((v) => `<li>${esc(v)}</li>`).join('')}</ul>` : '';
  if (b.kind === 'figure') return `<figure>${b.svg.replace('<svg ', `<svg aria-label="${esc(b.caption)}" `)}<figcaption>${esc(b.caption)}</figcaption></figure>`;
  return b.rows.length
    ? `<div class="report-table-wrap"><table><thead><tr>${b.headers.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${b.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c).replaceAll('\n', '<br>')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
    : '<p>Belum ada data untuk bagian ini.</p>';
}

export function reportHeaderHtml(r: ProjectReport): string {
  const m = r.metrics;
  const handledM3 = m ? Math.max(0, m.baseline - m.residual) : null;
  const handledPct = m && handledM3 !== null && m.baseline > 0 ? (handledM3 / m.baseline) * 100 : null;
  const h = r.healthSummary;
  const kpiHtml = m
    ? `<div class="report-kpi-grid">
        <div class="report-kpi-head"><strong>${esc(r.planName)}</strong><span>${esc(r.scenarioName)}</span></div>
        <div class="report-kpi-cols">
          <div><small>Air tertangani</small><strong>${handledPct !== null ? `${number(handledPct)}%` : '0%'}</strong><em>${number(handledM3 ?? 0)} m³</em></div>
          <div><small>Sisa meluap</small><strong>${number(m.residual)} m³</strong><em>Dari ${number(m.baseline)} m³ awal</em></div>
          <div><small>Estimasi biaya</small><strong>${currency(m.cost)}</strong><em>Paket terpilih</em></div>
          <div><small>Lahan solusi</small><strong>${number(m.area)} m²</strong><em>Luas terpakai</em></div>
        </div>
      </div>`
    : `<div class="report-result"><span>${r.state === 'selected' ? 'Rencana pilihan Anda' : r.state === 'alternative' ? 'Alternatif yang ditinjau' : 'Paket yang sedang disusun'}</span><p>${esc(r.status)}</p></div>`;

  const healthHtml = `<div class="report-health-card is-${esc(h.tone)}">
    <div class="report-health-head"><strong>Kesehatan Lingkungan · ${esc(h.statusLabel)}</strong><span>Jentik DBD: ${esc(h.mosquitoLabel)} · Kontak Genangan: ${esc(h.contactLabel)}</span></div>
    <p>${esc(h.summary)}</p>
    ${h.actionSteps.length ? `<ul>${h.actionSteps.slice(0, 3).map((step) => `<li>${esc(step)}</li>`).join('')}</ul>` : ''}
  </div>`;

  return `<header class="report-masthead"><strong>TIRTA SEHAT</strong><span>${r.detail === 'summary' ? 'LAPORAN RINGKAS' : 'LAPORAN RINCI'}</span></header>
    <h1>${esc(r.title)}</h1>
    <p class="report-meta">Revisi ${r.revision} · ${esc(r.scenarioName)} · ${r.mode === 'demo' ? 'CONTOH SINTETIS — bukan data lapangan' : 'Data dan asumsi pengguna'}${r.detail === 'detailed' ? `<br>Snapshot proyek: ${esc(r.updatedAt)}` : ''}</p>
    <p class="report-status">${esc(r.status)}</p>
    ${kpiHtml}
    ${healthHtml}`;
}

export function reportHtml(r: ProjectReport): string {
  const sections = orderedSections(r);
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>${esc(r.title)} — Laporan TIRTA Sehat</title><style>${styles}</style></head><body><main class="tirta-report">${reportHeaderHtml(r)}<nav aria-label="Isi laporan">${sections.map((s) => `<a href="#${s.id}">${esc(s.title)}</a>`).join('')}</nav>${sections.map((s) => `<section id="${s.id}" class="report-section-card${s.id === 'verification' ? ' is-callout' : ''}"><h2>${esc(s.title)}</h2>${s.blocks.map(reportBlockHtml).join('')}</section>`).join('')}<footer>TIRTA Sehat · revisi ${r.revision}${r.detail === 'detailed' ? `<br>Identitas input: ${esc(r.inputFingerprint)}` : ''}</footer></main></body></html>`;
}

/** Health-first, polygon-free HTML report mirroring `sehatReportPdfDefinition`. */
export function sehatReportHtml(r: ProjectReport): string {
  const h = r.healthSummary;
  const m = r.metrics;
  const handledM3 = m ? Math.max(0, m.baseline - m.residual) : null;
  const handledPct = m && handledM3 !== null && m.baseline > 0 ? (handledM3 / m.baseline) * 100 : null;
  const section = (id: string) => r.sections.find((s) => s.id === id);
  const summarySec = section('summary');
  const planSec = section('plan');
  const rainSec = section('rain');
  const comparisonSec = section('comparison');
  const parcelSec = section('parcel');
  const verificationSec = section('verification');

  const summaryFigs = summarySec?.blocks.filter((b) => b.kind === 'figure') ?? [];
  const balanceFig = summaryFigs[0];
  const resourceFig = summaryFigs[1];
  const summaryTexts = summarySec?.blocks.filter((b) => b.kind === 'text').slice(0, 3) ?? [];

  const checklistRows = h.checklistItems.map((item) => ({
    title: item.label,
    detail: item.message,
    priority: item.severity === 'warn' ? 'Wajib' : 'Saran',
  }));
  for (const step of h.actionSteps) {
    const lower = step.toLowerCase();
    if (!checklistRows.some((row) => lower.includes(row.title.toLowerCase()))) {
      checklistRows.push({ title: 'Langkah pencegahan 7 hari', detail: step, priority: 'Saran' });
    }
  }

  const parcelNonPoly = (parcelSec?.blocks ?? []).filter(
    (b) => !(b.kind === 'figure' && b.svg.includes('<polygon')) && b.kind !== 'text',
  );
  const verificationList = verificationSec?.blocks.flatMap((b) => (b.kind === 'list' ? b.items : [])) ?? [];
  const appendixSections = r.sections.filter((s) =>
    r.detail === 'detailed'
      ? ['context', 'method', 'provenance', 'data-notes', 'sources'].includes(s.id)
      : ['provenance', 'data-notes', 'sources'].includes(s.id),
  );

  const monitorStats =
    h.monitoringStats.totalChecks > 0
      ? `Riwayat pemantauan: ${h.monitoringStats.totalChecks} kali dicek (${h.monitoringStats.safeChecks} kali aman).`
      : 'Belum ada riwayat cek — mulai rutinitas cek 7 hari setelah instalasi terpasang.';

  const kpiBlock = m
    ? `<div class="report-kpi-grid">
        <div class="report-kpi-head"><strong>${esc(r.planName)}</strong><span>${esc(r.scenarioName)}</span></div>
        <div class="report-kpi-cols">
          <div><small>Air tertangani</small><strong>${handledPct !== null ? `${number(handledPct)}%` : '0%'}</strong><em>${number(handledM3 ?? 0)} m³</em></div>
          <div><small>Sisa meluap</small><strong>${number(m.residual)} m³</strong><em>Dari ${number(m.baseline)} m³ awal</em></div>
          <div><small>Estimasi biaya</small><strong>${currency(m.cost)}</strong><em>Paket terpilih</em></div>
          <div><small>Lahan solusi</small><strong>${number(m.area)} m²</strong><em>Luas terpakai</em></div>
        </div>
      </div>`
    : `<div class="report-result"><span>Status Paket</span><p>${esc(r.status)}</p></div>`;

  const body = `
    <header class="report-masthead"><strong>TIRTA SEHAT</strong><span>${r.detail === 'summary' ? 'LAPORAN AIR & KESEHATAN' : 'LAPORAN RINCI'}</span></header>
    <h1>${esc(r.title)}</h1>
    <p class="report-meta">${esc(r.scenarioName)} · Revisi ${r.revision} · ${r.mode === 'demo' ? 'Contoh sintetis (bukan data lapangan)' : 'Data dan asumsi pengguna'}</p>
    <div class="report-health-card is-${esc(h.tone)}">
      <div class="report-health-head"><strong>Kesehatan Lingkungan · ${esc(h.statusLabel)}</strong>${h.beforeLabel ? `<span>${esc(h.beforeLabel)} ke ${esc(h.statusLabel)}</span>` : ''}</div>
      <p>${esc(h.summary)}</p>
      <div class="report-risk-pair">
        <div class="report-risk-box"><small>Risiko Jentik Nyamuk (DBD)</small><strong>${esc(h.mosquitoLabel)}</strong><span>Siklus Aedes 7–10 hari: tutup rapat tangki, kasa nyamuk, &amp; cek mingguan.</span></div>
        <div class="report-risk-box"><small>Kontak Genangan (Leptospirosis)</small><strong>${esc(h.contactLabel)}</strong><span>Area aktivitas harus surut &lt; 24 jam agar aman dari air kotor.</span></div>
      </div>
    </div>
    ${kpiBlock}
    ${balanceFig ? reportBlockHtml(balanceFig) : ''}
    ${summaryTexts.map(reportBlockHtml).join('')}

    <section id="panduan-kesehatan">
      <h2>Panduan Kesehatan Lingkungan &amp; Pemantauan 7 Hari</h2>
      ${h.reasons.length ? `<ul>${h.reasons.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>` : ''}
      ${checklistRows.length ? `<div class="report-table-wrap"><table><thead><tr><th>Langkah Kesehatan &amp; Sanitasi</th><th>Prioritas</th></tr></thead><tbody>${checklistRows.map((row) => `<tr><td><strong>${esc(row.title)}</strong><br>${esc(row.detail)}</td><td>${esc(row.priority)}</td></tr>`).join('')}</tbody></table></div>` : ''}
      <div class="report-monitor-card">
        <strong>Jadwal Pemantauan Rutin 7 Hari (Siklus Jentik DBD)</strong>
        <p>${esc(monitorStats)}</p>
        <ul>${h.monitoringPrompts.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
      </div>
      <div class="report-emergency-card">
        <strong>Protokol Cepat Saat Hujan Deras / Genangan</strong>
        <ul>${h.emergencySteps.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
      </div>
    </section>

    <section id="solusi-dan-area">
      <h2>${esc(planSec?.title ?? 'Solusi Terpilih')}</h2>
      ${planSec ? planSec.blocks.map(reportBlockHtml).join('') : ''}
      ${resourceFig ? reportBlockHtml(resourceFig) : ''}
      ${rainSec ? `<h2>${esc(rainSec.title)}</h2>${rainSec.blocks.map(reportBlockHtml).join('')}` : ''}
      ${comparisonSec ? `<h2>${esc(comparisonSec.title)}</h2>${comparisonSec.blocks.map(reportBlockHtml).join('')}` : ''}
      <h2>Rincian Area &amp; Penyumbang Air Hujan</h2>
      ${parcelNonPoly.length ? parcelNonPoly.map(reportBlockHtml).join('') : '<p>Belum ada rincian area.</p>'}
    </section>

    <section id="rekomendasi-rujukan">
      <h2>Prioritas Sebelum Pemasangan &amp; Rekomendasi</h2>
      ${r.recommendation?.userReason ? `<p class="report-status"><strong>Alasan pilihan Anda:</strong> ${esc(r.recommendation.userReason)}</p>` : ''}
      ${r.recommendation?.actions.length ? `<div class="report-table-wrap"><table><thead><tr><th>No.</th><th>Prioritas sebelum diterapkan</th></tr></thead><tbody>${r.recommendation.actions.map((a, i) => `<tr><td>${i + 1}</td><td><strong>${esc(a.title)}</strong><br>${esc(a.detail)}</td></tr>`).join('')}</tbody></table></div>` : ''}
      ${verificationList.length ? `<div class="report-emergency-card"><strong>Asumsi Penting &amp; Catatan Data</strong><ul>${verificationList.map((v) => `<li>${esc(v)}</li>`).join('')}</ul></div>` : ''}
      <div class="report-refs-box">
        <strong>Rujukan Kesehatan Lingkungan (Kemenkes RI &amp; WHO)</strong>
        <ul>
          <li>Kemenkes RI — PSN 3M Plus (DBD): Siklus telur hingga nyamuk Aedes aegypti dewasa berlangsung 7–10 hari; kuras &amp; cek wadah air minimal tiap 7 hari serta tutup rapat.</li>
          <li>Kemenkes RI — Pencegahan Leptospirosis: Hindari kontak langsung kulit dengan genangan atau lumpur sisa banjir; gunakan sepatu bot dan sarung tangan karet saat membersihkan saluran.</li>
          <li>WHO — Rainwater Harvesting Hygiene: Tangki non-minum wajib memakai tutup rapat, kasa anti-nyamuk &lt;= 1 mm, pembuang air hujan pertama (first-flush), dan tanda bukan air minum.</li>
        </ul>
        <p>${esc(h.disclaimer)}</p>
      </div>
    </section>

    ${appendixSections.map((s) => `<section id="${s.id}"><h2>${esc(s.title)}</h2>${s.blocks.map(reportBlockHtml).join('')}</section>`).join('')}
    <footer>TIRTA Sehat · revisi ${r.revision}${r.detail === 'detailed' ? `<br>Identitas input: ${esc(r.inputFingerprint)}` : ''}</footer>`;

  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>${esc(r.title)} — Laporan TIRTA Sehat</title><style>${styles}</style></head><body><main class="tirta-report">${body}</main></body></html>`;
}

export function reportFilename(title: string, suffix: string): string {
  const clean = title.normalize('NFKC').replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 72) || 'Proyek';
  return `TIRTA-${clean}.${suffix}`;
}

interface NativeDownloadBridge {
  saveAndOpen(options: {
    filename: string;
    mimeType: string;
    base64Data: string;
    openAfterSave?: boolean;
  }): Promise<{ saved: boolean; savedToDownloads: boolean; filename: string }>;
}

const NativeDownload = registerPlugin<NativeDownloadBridge>('NativeDownload');

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca berkas untuk disimpan.'));
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx < 0) {
        reject(new Error('Format data berkas tidak valid.'));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.readAsDataURL(blob);
  });
}

export async function downloadBlob(blob: Blob, name: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    const base64Data = await blobToBase64(blob);
    await NativeDownload.saveAndOpen({
      filename: name,
      mimeType: blob.type || 'application/octet-stream',
      base64Data,
      openAfterSave: true,
    });
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
