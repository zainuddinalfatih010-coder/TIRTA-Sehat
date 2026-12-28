import { useState } from "react";
import { Announce } from "../components/Announce.jsx";
import { CheckQuestions } from "../components/CheckQuestions.jsx";
import { DockAction } from "../components/DockAction.jsx";
import { FinishChoice } from "../components/FinishChoice.jsx";
import { Headline } from "../components/Headline.jsx";
import { Icon } from "../components/Icon.jsx";
import { MainButton } from "../components/MainButton.jsx";
import { SiklusHari } from "../components/SiklusHari.jsx";
import { SafeWeeks } from "../components/SafeWeeks.jsx";
import { SiteCards } from "../components/SiteCards.jsx";
import { SitesSheet } from "../components/SitesSheet.jsx";
import { StatusIcon } from "../components/Status.jsx";
import { WorkTabs } from "../components/WorkTabs.jsx";
import { STATUS_KEYS } from "../data/sites.js";
import { addDays, toDay } from "../logic/dates.js";
import { downloadFile, fileName } from "../logic/download.js";
import { statusReason } from "../logic/findings.js";
import { problemsOf } from "../logic/monitor.js";
import { printHtml, reportHtml } from "../logic/reportFile.js";
import { byUrgency, dayCycle, safeWeeks, startRound, statusOf, stopSite, waitOf } from "../logic/rounds.js";
import { calendarFile } from "../logic/schedule.js";
import { siteName } from "../logic/sites.js";
import { watchReport } from "../logic/watchReport.js";
import { PHONE, useMedia } from "../state/useMedia.js";
import { useText } from "../text/useText.js";

/** Kalimat pendek dan kata besar di judul, sesuai status dan jadwal tempat itu. */
function headlineOf({ status, stopped, wait, name, onlyLid, t, fill }) {
  const put = (text) => fill(text, { tempat: name });
  if (status === "waiting") return [put(t.pantau.masihRencana), t.pantau.pasang];
  if (status === "risky") return [put(t.pantau.adaLanjut), onlyLid ? t.pantau.tutupRapat : t.pantau.kuras];
  if (status === "done") return [put(stopped ? t.pantau.judulBerhenti : t.pantau.judulSelesai), t.pantau.selesai];
  if (wait === null) return [put(t.pantau.belum), t.pantau.cekDulu];
  if (wait === 0) return [put(t.pantau.waktunya), t.pantau.hariIni];
  const days = fill(t.pantau.hari, { n: Math.abs(wait) });
  return [put(wait < 0 ? t.pantau.telat : t.pantau.lagi), days];
}

/** fromPlan: id tempat yang berasal dari rencana. waiting: id yang belum terpasang. rainNotes: tanggal Siaga Hujan selesai. onSites menerima fungsi yang mengubah daftar tempat terbaru, supaya Urungkan tidak menimpa perubahan lain. */
export function Watch({ steps, sites, fromPlan, waiting, rainNotes, onOpenJobs, onSites, onReminder, onToast }) {
  const tools = useText();
  const { t, fill } = tools;
  const phone = useMedia(PHONE);
  const today = toDay(new Date());
  const [picked, setPicked] = useState(() => {
    // Di antara yang sama mendesaknya, tempat dari rencana dibuka lebih dulu.
    const sorted = byUrgency(sites, today, waiting);
    const top = sorted.filter((other) => !waiting.includes(other.id) && statusOf(other, today) === statusOf(sorted[0], today));
    return (top.find((other) => fromPlan.includes(other.id)) ?? sorted[0])?.id;
  });
  const [asking, setAsking] = useState(false);
  const [managing, setManaging] = useState(false);
  const site = sites.find((other) => other.id === picked) ?? sites[0];

  const select = (id) => { setPicked(id); setAsking(false); };
  const replace = (id, change) => onSites((now) => now.map((other) => (other.id === id ? change(other) : other)));

  const log = (answers) => {
    const check = { date: today, ...answers };
    setAsking(false);
    const { stopped, from } = site;
    replace(site.id, (now) => ({ ...now, checks: [...now.checks, check] }));
    onToast(fill(t.pantau.dicatat, { nama: siteName(sites, site, t) }), () => replace(site.id, (now) => ({ ...now, stopped, from, checks: now.checks.filter((other) => other !== check) })));
  };
  /** Berhenti atau lanjut setelah selesai. Dua-duanya bisa diurungkan. */
  const decide = (change, text) => {
    const { stopped, from } = site;
    replace(site.id, change);
    onToast(fill(text, { nama: siteName(sites, site, t) }), () => replace(site.id, (now) => ({ ...now, stopped, from })));
  };
  const add = (next) => { onSites((now) => [...now, next]); setPicked(next.id); };
  const remove = (old) => {
    const index = sites.indexOf(old);
    onSites((now) => now.filter((other) => other.id !== old.id));
    onToast(fill(t.pantau.dihapus, { nama: siteName(sites, old, t) }), () => onSites((now) => now.toSpliced(index, 0, old)));
  };
  const manage = managing && <SitesSheet sites={sites} fromPlan={fromPlan} onAdd={add} onRemove={remove} onClose={() => setManaging(false)} />;

  if (!site) {
    return (
      <section className="panel watch is-empty">
        <WorkTabs page="pantau" steps={steps} />
        <h1 className="headline-label">{t.pantau.kosong}</h1>
        <DockAction><MainButton onClick={() => setManaging(true)}>{t.pantau.tambah}</MainButton></DockAction>
        {manage}
      </section>
    );
  }

  const name = siteName(sites, site, t);
  const isLater = waiting.includes(site.id);
  const status = isLater ? "waiting" : statusOf(site, today);
  const wait = waitOf(site, today);
  const isDone = status === "done";
  const last = [...site.checks].sort((a, b) => a.date.localeCompare(b.date)).at(-1);
  const onlyLid = last !== undefined && problemsOf(last).join() === "lid";
  const [label, word] = headlineOf({ status, stopped: site.stopped, wait, name, onlyLid, t, fill });
  const statusText = t.pantau[STATUS_KEYS[status].long];
  const reason = statusReason({ site, status, t, fill });

  const remind = () => {
    const date = wait === null || wait <= 0 ? today : addDays(today, wait);
    downloadFile(fileName(name, "ics"), calendarFile({ id: site.id, title: `${t.laporan.pengingat}: ${name}`, note: t.laporan.pengingatIsi, date }), "text/calendar");
    onReminder();
  };
  const report = () => reportHtml(watchReport({ sites, fromPlan, waiting, rainNotes, today }, tools));
  const pdfButton = <button type="button" className="watch-pdf" onClick={() => printHtml(report()).catch(() => onToast(t.laporan.gagal))}><Icon name="download" size={phone ? 18 : 24} /><span>{t.laporan.pdf}</span></button>;
  const mainAction = () => {
    if (asking) return <CheckQuestions kind={site.kind} onDone={log} onCancel={() => setAsking(false)} />;
    if (isLater) return <MainButton onClick={() => onOpenJobs(site)}>{t.pantau.keKerja}</MainButton>;
    if (site.stopped) return <MainButton onClick={() => decide(startRound, t.pantau.dilanjutkan)}>{t.pantau.pantauLagi}</MainButton>;
    if (isDone) return <FinishChoice onStop={() => decide((now) => stopSite(now, today), t.pantau.dihentikan)} onContinue={() => decide(startRound, t.pantau.dilanjutkan)} />;
    return <MainButton onClick={() => setAsking(true)}>{t.pantau.utama}</MainButton>;
  };

  return (
    <section className="panel watch">
      <WorkTabs page="pantau" steps={steps} />
      <Headline key={site.id} size="word" label={label} value={word}>
        <p className="watch-status"><StatusIcon status={status} size={26} />{isDone ? t.pantau.amanPendek : statusText}</p>
        <div className="watch-progress">{!isLater && <SafeWeeks count={safeWeeks(site)} />}{phone && pdfButton}</div>
        {reason && <p className="watch-reason">{reason}</p>}
      </Headline>
      <Announce text={`${label} ${word}. ${statusText}. ${isLater ? "" : fill(t.pantau.hitungan, { n: safeWeeks(site) })}. ${reason}`} />
      <div className="stage"><SiklusHari key={site.id} kind={site.kind} cycle={dayCycle(site, today)} name={name} withDates={isDone} /></div>
      <div className="watch-actions">
        <DockAction>{mainAction()}</DockAction>
        {!asking && <div className="watch-links">
          {!phone && pdfButton}
          {!isLater && !isDone && <button type="button" onClick={remind} aria-label={t.pantau.pengingat}><Icon name="calendar" /><span>{t.pantau.pengingat}</span></button>}
          <button type="button" className="watch-html" onClick={() => downloadFile(fileName("pantau", "html"), report(), "text/html")}>{t.pantau.html}</button>
        </div>}
      </div>
      {fromPlan.includes(site.id) && <p className="watch-plan"><strong>{t.pantau.dariRencana}. {t.panduan.alasan}:</strong> {t.panduan[`a_${site.kind}`]}</p>}
      <SiteCards sites={sites} waiting={waiting} today={today} selected={site.id} onSelect={select} onManage={() => setManaging(true)} />
      <p className="watch-note">{t.pantau.batas}</p>
      {manage}
    </section>
  );
}
