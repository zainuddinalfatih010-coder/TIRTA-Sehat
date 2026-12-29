import { useMemo } from "react";
import { SITE_KINDS } from "../data/sites.js";
import { formatRange } from "../logic/dates.js";
import { bounce } from "../gambar/animator.js";
import { getDays, getPicture } from "../gambar/assets.js";
import { useAnimator } from "../gambar/useAnimator.js";
import { useAsset } from "../gambar/useAsset.js";
import { useText } from "../text/useText.js";

const DAYS_PER_SECOND = 26;
// Gelembung yang lebih jauh dari kamera daripada ini digambar di belakang bendanya.
const BEHIND = 11;
// Letak tulisan "Minggu n" dari titiknya, dalam persen bingkai.
const LABELS = { 1: [-0.5, 7.2], 2: [4, 8], 3: [6.5, -4.5], 4: [-6.2, 0] };

async function loadCycle(kind) {
  const [days, bead, hero] = await Promise.all([getDays(), getPicture("gelembung"), getPicture(SITE_KINDS[kind].picture)]);
  // Data gambarnya menaruh tanda minggu di hari ke-7, 14, 21, dan 28. Enam hari sebelum tanda pertama tidak dipakai,
  // supaya jalurnya mulai di minggu pertama, menuju minggu berikutnya, dan tidak menyambung dari minggu keempat.
  const path = days.filter(({ day }) => day >= 7).map((day) => ({ ...day, day: day.day - 6 }));
  return { days: path, bead, hero, kind: SITE_KINDS[kind] };
}

function drawSign(context, x, y, radius, state) {
  context.fillStyle = state === "issue" ? "#ff9b86" : "#eafaf6";
  context.beginPath();
  context.arc(x, y, radius, 0, 7);
  context.fill();
  context.strokeStyle = state === "issue" ? "#3a1a08" : "#0b6b50";
  context.lineWidth = radius * 0.2;
  context.beginPath();
  if (state === "issue") {
    context.moveTo(x, y - radius * 0.5); context.lineTo(x, y + radius * 0.12);
    context.moveTo(x, y + radius * 0.45); context.lineTo(x, y + radius * 0.5);
  } else {
    context.moveTo(x - radius * 0.42, y); context.lineTo(x - radius * 0.1, y + radius * 0.34); context.lineTo(x + radius * 0.45, y - radius * 0.32);
  }
  context.stroke();
}

function drawCycle(context, { width, height, dt, time, still }, { asset, cycle }, memory) {
  const { days, bead, hero, kind } = asset;
  memory.enter = still ? 1 : Math.min(1, memory.enter + dt / 0.7);
  memory.day = still ? cycle.filled : memory.day + Math.max(-1.2, Math.min(dt * DAYS_PER_SECOND, cycle.filled - memory.day));
  context.lineCap = "round";
  context.lineJoin = "round";

  const drawDay = ({ day, x, y, depth, big }) => {
    const shown = Math.min(1, Math.max(0, memory.day - day + 1));
    const cx = x * width;
    const cy = y * height + (still ? 0 : Math.sin(time * 1.4 + day * 0.7) * width * 0.0016);
    const week = big ? cycle.weeks[(day - 1) / 7] : null;
    if (week?.state === "issue") {
      context.globalAlpha = memory.enter;
      drawSign(context, cx, cy, width * 0.024, "issue");
      context.globalAlpha = 1;
    } else if (week?.state === "now") {
      const pulse = still ? 1 : 1 + 0.16 * Math.sin(time * 3);
      const radius = width * 0.024;
      const glow = context.createRadialGradient(cx, cy, 0, cx, cy, radius * 3 * pulse);
      glow.addColorStop(0, "rgba(255,190,140,.6)");
      glow.addColorStop(1, "rgba(255,190,140,0)");
      context.fillStyle = glow;
      context.fillRect(cx - radius * 4, cy - radius * 4, radius * 8, radius * 8);
      context.fillStyle = "#ffb383";
      context.beginPath();
      context.arc(cx, cy, radius, 0, 7);
      context.fill();
      context.fillStyle = "#3a1a08";
      context.font = `700 ${radius}px Outfit, sans-serif`;
      context.textAlign = "center";
      context.fillText(week.week, cx, cy + radius * 0.36);
    } else if (shown > 0 && week?.state !== "missed" && week?.state !== "next") {
      const radius = ((big ? 0.332 : 0.1945) * width * bounce(shown)) / depth;
      const side = (radius * 2 * 700) / 576;
      context.globalAlpha = Math.min(1, shown * 2);
      context.drawImage(bead, cx - side / 2, y * height - side / 2 + (cy - y * height), side, side);
      if (week?.state === "done") drawSign(context, cx, cy, width * 0.017 * bounce(shown), week.state);
      context.globalAlpha = 1;
    } else {
      context.strokeStyle = "rgba(190,240,233,.75)";
      context.lineWidth = Math.max(1, width * 0.0016);
      context.setLineDash(big ? [width * 0.0053, width * 0.0053] : []);
      context.beginPath();
      context.arc(cx, cy, big ? width * 0.0204 : (width * 0.0366) / depth, 0, 7);
      if (big) { context.fillStyle = "#0a4a47"; context.fill(); }
      context.stroke();
      context.setLineDash([]);
    }
  };

  days.filter((day) => day.depth > BEHIND).forEach(drawDay);
  const drop = (1 - bounce(memory.enter)) * width * 0.027;
  context.globalAlpha = Math.min(1, memory.enter * 2.2);
  if (kind.scene) {
    context.drawImage(hero, 0, drop, width, height);
  } else {
    const w = width * kind.width;
    const h = (w * hero.height) / hero.width;
    context.drawImage(hero, (width - w) / 2, height / 2 + width * 0.2177 * kind.lift - h + drop, w, h);
  }
  context.globalAlpha = 1;
  days.filter((day) => day.depth <= BEHIND).forEach(drawDay);
  return true;
}

const start = () => ({ enter: 0, day: 0 });

/** Gelembung hari dari minggu pertama ke minggu keempat, mengelilingi tempat yang dipantau. Di tiap minggu ada rentang tanggalnya. Sebelum cek pertama, Minggu 1 menyebut kapan mulainya. */
export function SiklusHari({ kind, cycle, name }) {
  const { t, fill, locale } = useText();
  const { asset, failed } = useAsset(loadCycle, kind);
  const canvas = useAnimator(asset !== null, drawCycle, { asset, cycle }, start);
  const when = ({ week, start, end }) => (start ? formatRange({ start, end }, locale) : week === 1 ? t.pantau.mulaiMinggu : null);
  const spots = useMemo(() => asset?.days.filter((day) => day.big) ?? [], [asset]);

  return (
    <div className="cycle">
      <canvas ref={canvas} aria-hidden="true" />
      {spots.map((spot, index) => {
        const week = cycle.weeks[index];
        const [dx, dy] = LABELS[index + 1];
        return <span key={week.week} aria-hidden="true" className={`week week-${index + 1} is-${week.state}`} style={{ left: `${spot.x * 100 + dx}%`, top: `${spot.y * 100 + dy}%` }}>{fill(t.pantau.minggu, { n: week.week })}{when(week) && <small>{when(week)}</small>}</span>;
      })}
      <div className={failed ? "fallback" : "sr-only"}>
        {failed && <p>{t.umum.gambarGagal}</p>}
        <ul aria-label={fill(t.pantau.siklus, { nama: name })}>
          {cycle.weeks.map((week) => <li key={week.week}>{fill(t.pantau.minggu, { n: week.week })}: {t.pantau[`minggu_${week.state}`]}{when(week) && `, ${when(week)}`}</li>)}
        </ul>
      </div>
    </div>
  );
}
