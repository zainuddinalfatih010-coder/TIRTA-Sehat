import { useState } from "react";
import { Announce } from "../components/Announce.jsx";
import { CheckQuestions } from "../components/CheckQuestions.jsx";
import { DockAction } from "../components/DockAction.jsx";
import { Headline } from "../components/Headline.jsx";
import { Icon } from "../components/Icon.jsx";
import { MainButton } from "../components/MainButton.jsx";
import { SiklusHari } from "../components/SiklusHari.jsx";
import { SiteCards } from "../components/SiteCards.jsx";
import { SitesSheet } from "../components/SitesSheet.jsx";
import { StatusIcon } from "../components/Status.jsx";
import { WorkTabs } from "../components/WorkTabs.jsx";
import { STATUS_KEYS } from "../data/sites.js";
import { addDays, toDay } from "../logic/dates.js";
import { downloadFile, fileName } from "../logic/download.js";
import { statusReason } from "../logic/findings.js";
import { byUrgency, dayCycle, daysToCheck, problemsOf, siteStatus } from "../logic/monitor.js";
import { reportHtml } from "../logic/reportFile.js";
import { calendarFile } from "../logic/schedule.js";
import { siteName } from "../logic/sites.js";
import { watchReport } from "../logic/watchReport.js";
import { useText } from "../text/useText.js";

/** Kalimat pendek dan kata besar di judul, sesuai status dan jadwal tempat itu. */
function headlineOf({ status, wait, name, onlyLid, t, fill }) {
  const put = (text) => fill(text, { tempat: name });
  if (status === "waiting") return [put(t.pantau.masihRencana), t.pantau.pasang];
  if (status === "risky") return [put(t.pantau.adaLanjut), onlyLid ? t.pantau.tutupRapat : t.pantau.kuras];
  if (wait === null) return [put(t.pantau.belum), t.pantau.cekDulu];
  if (wait === 0) return [put(t.pantau.waktunya), t.pantau.hariIni];
  const days = fill(t.pantau.hari, { n: Math.abs(wait) });
  return [put(wait < 0 ? t.pantau.telat : t.pantau.lagi), days];
}

/** fromPlan: id tempat yang berasal dari rencana. waiting: id yang belum terpasang. onSites menerima fungsi yang mengubah daftar tempat terbaru, supaya Urungkan tidak menimpa perubahan lain. */
export function Watch({ steps, sites, fromPlan, waiting, onOpenJobs, onSites, onReminder, onToast }) {
  const tools = useText();
  const { t, fill } = tools;
  const today = toDay(new Date());
  const [picked, setPicked] = useState(() => {
    // Di antara yang sama mendesaknya, tempat dari rencana dibuka lebih dulu.
    const sorted = byUrgency(sites, today, waiting);
    const top = sorted.filter((other) => !waiting.includes(other.id) && siteStatus(other.checks, today) === siteStatus(sorted[0].checks, today));
    return (top.find((other) => fromPlan.includes(other.id)) ?? sorted[0])?.id;
  });
  const [asking, setAsking] = useState(false);
  const [managing, setManaging] = useState(false);
  const site = sites.find((other) => other.id === picked) ?? sites[0];

  const select = (id) => { setPicked(id); setAsking(false); };
  const replace = (id, change) => onSites((now) => now.map((other) => (other.id === id ? { ...other, checks: change(other.checks) } : other)));

  const log = (answers) => {
    const check = { date: today, ...answers };
    setAsking(false);
    replace(site.id, (checks) => [...checks, check]);
    onToast(fill(t.pantau.dicatat, { nama: siteName(sites, site, t) }), () => replace(site.id, (checks) => checks.filter((other) => other !== check)));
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
  const status = isLater ? "waiting" : siteStatus(site.checks, today);
  const wait = daysToCheck(site.checks, today);
  const last = [...site.checks].sort((a, b) => a.date.localeCompare(b.date)).at(-1);
  const onlyLid = last !== undefined && problemsOf(last).join() === "lid";
  const [label, word] = headlineOf({ status, wait, name, onlyLid, t, fill });
  const statusText = t.pantau[STATUS_KEYS[status].long];
  const reason = statusReason({ checks: site.checks, status, today, t, fill });

  const remind = () => {
    const date = wait === null || wait <= 0 ? today : addDays(today, wait);
    downloadFile(fileName(name, "ics"), calendarFile({ id: site.id, title: `${t.laporan.pengingat}: ${name}`, note: t.laporan.pengingatIsi, date }), "text/calendar");
    onReminder();
  };
  const exportReport = () => downloadFile(fileName("pantau", "html"), reportHtml(watchReport(sites, fromPlan, today, tools, waiting)), "text/html");

  return (
    <section className="panel watch">
      <WorkTabs page="pantau" steps={steps} />
      <Headline key={site.id} size="word" label={label} value={word}>
        <p className="watch-status"><StatusIcon status={status} size={26} />{statusText}</p>
        {reason && <p className="watch-reason">{reason}</p>}
      </Headline>
      <Announce text={`${label} ${word}. ${statusText}. ${reason}`} />
      <div className="stage"><SiklusHari key={site.id} kind={site.kind} cycle={dayCycle(site.checks, today)} name={name} /></div>
      <div className="watch-actions">
        <DockAction>{asking ? <CheckQuestions kind={site.kind} onDone={log} onCancel={() => setAsking(false)} />
          : isLater ? <MainButton onClick={() => onOpenJobs(site)}>{t.pantau.keKerja}</MainButton>
            : <MainButton onClick={() => setAsking(true)}>{t.pantau.utama}</MainButton>}</DockAction>
        {!asking && <div className="watch-links">
          {!isLater && <button type="button" onClick={remind} aria-label={t.pantau.pengingat}><Icon name="calendar" /><span>{t.pantau.pengingat}</span></button>}
          <button type="button" onClick={exportReport} aria-label={t.pantau.ekspor}><Icon name="download" /><span>{t.pantau.ekspor}</span></button>
        </div>}
      </div>
      {fromPlan.includes(site.id) && <p className="watch-plan"><strong>{t.pantau.dariRencana}. {t.panduan.alasan}:</strong> {t.panduan[`a_${site.kind}`]}</p>}
      <SiteCards sites={sites} waiting={waiting} today={today} selected={site.id} onSelect={select} onManage={() => setManaging(true)} />
      <p className="watch-note">{t.pantau.batas}</p>
      {manage}
    </section>
  );
}
