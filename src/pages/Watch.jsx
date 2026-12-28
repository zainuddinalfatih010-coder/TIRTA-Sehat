import { useEffect, useState } from "react";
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
import { addDays, formatDay, toDay } from "../logic/dates.js";
import { downloadFile, fileName } from "../logic/download.js";
import { actionFor, statusReason } from "../logic/findings.js";
import { hasReminder } from "../logic/reminders.js";
import { printHtml, reportHtml } from "../logic/reportFile.js";
import { byUrgency, checkedPlaces, dayCycle, logCheck, safeWeeks, startRound, statusOf, stopSite, waitOf, weekState } from "../logic/rounds.js";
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

/** fromPlan: id tempat yang berasal dari rencana. waiting: id yang belum terpasang. rainNotes: catatan Siaga Hujan. first: id tempat yang dibuka dari pengingat. onSites menerima fungsi yang mengubah daftar tempat terbaru, supaya Urungkan tidak menimpa perubahan lain. */
export function Watch({ steps, sites, fromPlan, waiting, rainNotes, first, onShown, onOpenJobs, onSites, onToast }) {
  const tools = useText();
  const { t, fill, locale } = tools;
  const phone = useMedia(PHONE);
  const today = toDay(new Date());
  const [picked, setPicked] = useState(() => {
    if (first) return first;
    // Di antara yang sama mendesaknya, tempat dari rencana dibuka lebih dulu.
    const sorted = byUrgency(sites, today, waiting);
    const top = sorted.filter((other) => !waiting.includes(other.id) && statusOf(other, today) === statusOf(sorted[0], today));
    return (top.find((other) => fromPlan.includes(other.id)) ?? sorted[0])?.id;
  });
  useEffect(() => onShown(), [onShown]);
  const [asking, setAsking] = useState(false);
  const [managing, setManaging] = useState(false);
  const site = sites.find((other) => other.id === picked) ?? sites[0];

  const isLogged = site !== undefined && weekState(site, today).isLogged;

  const select = (id) => { setPicked(id); setAsking(false); };
  const replace = (id, change) => onSites((now) => now.map((other) => (other.id === id ? change(other) : other)));

  const log = (answers) => {
    const check = { date: today, ...answers };
    setAsking(false);
    const { stopped, from, checks } = site;
    const next = logCheck(site, check);
    replace(site.id, (now) => ({ ...now, checks: next.checks }));
    onToast(fill(isLogged ? t.pantau.diubah : t.pantau.dicatat, { nama: siteName(sites, site, t) }), () => replace(site.id, (now) => ({ ...now, stopped, from, checks })));
  };
  /** Berhenti atau lanjut setelah selesai. Dua-duanya bisa diurungkan. */
  const decide = (change, text) => {
    const { stopped, from, remind } = site;
    replace(site.id, change);
    onToast(fill(text, { nama: siteName(sites, site, t) }), () => replace(site.id, (now) => ({ ...now, stopped, from, remind })));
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
  const onlyLid = last !== undefined && actionFor(last) === "lid";
  const [label, word] = headlineOf({ status, stopped: site.stopped, wait, name, onlyLid, t, fill });
  const statusText = t.pantau[STATUS_KEYS[status].long];
  const reason = statusReason({ site, status, today, ...tools });

  const reminds = hasReminder(site);
  const remind = () => {
    replace(site.id, (now) => ({ ...now, remind: !reminds }));
    if (reminds) onToast(t.pantau.dimatikan);
    else if (wait === null || wait <= 0) onToast(t.pantau.terpasangSekarang);
    else onToast(fill(t.pantau.terpasang, { tanggal: formatDay(addDays(today, wait), locale, { day: "numeric", month: "long" }) }));
  };
  const checked = checkedPlaces(sites, waiting, today);
  const report = () => reportHtml(watchReport({ sites, fromPlan, waiting, rainNotes, today }, tools));
  const pdfButton = <button type="button" className="watch-pdf" onClick={() => printHtml(report()).catch(() => onToast(t.laporan.gagal))}><Icon name="download" size={phone ? 18 : 24} /><span>{t.laporan.pdf}</span></button>;
  const mainAction = () => {
    if (asking) return <CheckQuestions kind={site.kind} onDone={log} onCancel={() => setAsking(false)} />;
    if (isLater) return <MainButton onClick={() => onOpenJobs(site)}>{t.pantau.keKerja}</MainButton>;
    if (site.stopped) return <MainButton onClick={() => decide(startRound, t.pantau.dilanjutkan)}>{t.pantau.pantauLagi}</MainButton>;
    if (isDone) return <FinishChoice onStop={() => decide((now) => stopSite(now, today), t.pantau.dihentikan)} onContinue={() => decide(startRound, t.pantau.dilanjutkan)} />;
    const action = status === "risky" ? (onlyLid ? t.pantau.sudahTutup : t.pantau.sudahKuras) : isLogged ? t.pantau.ubahCek : t.pantau.utama;
    return <MainButton onClick={() => setAsking(true)}>{action}</MainButton>;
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
      <div className="stage"><SiklusHari key={site.id} kind={site.kind} cycle={dayCycle(site, today)} name={name} /></div>
      <div className="watch-actions">
        <DockAction>{mainAction()}</DockAction>
        {!asking && <div className="watch-links">
          {!phone && pdfButton}
          {!isLater && !isDone && <button type="button" className="watch-remind" aria-pressed={reminds} onClick={remind}><Icon name={reminds ? "check" : "calendar"} /><span>{reminds ? t.pantau.pengingatAktif : t.pantau.pengingat}</span></button>}
          <button type="button" className="watch-html" onClick={() => downloadFile(fileName("pantau", "html"), report(), "text/html")}>{t.pantau.html}</button>
        </div>}
      </div>
      {fromPlan.includes(site.id) && <p className="watch-plan"><strong>{t.pantau.dariRencana}. {t.panduan.alasan}:</strong> {t.panduan[`a_${site.kind}`]}</p>}
      <SiteCards sites={sites} waiting={waiting} today={today} selected={site.id} onSelect={select} onManage={() => setManaging(true)} />
      {checked.total > 0 && <p className="watch-count"><strong>{fill(t.pantau.sudahDicek, { n: checked.done, total: checked.total })}</strong> {t.pantau.cekSemua}</p>}
      <p className="watch-note">{t.pantau.batas}</p>
      {manage}
    </section>
  );
}
