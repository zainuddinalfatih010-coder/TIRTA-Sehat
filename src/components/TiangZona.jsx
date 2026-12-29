import { useMemo, useRef } from "react";
import { bounce, glide } from "../gambar/animator.js";
import { getColumns } from "../gambar/assets.js";
import { column } from "../gambar/gambar-tirta.js";
import { useAnimator } from "../gambar/useAnimator.js";
import { useAsset } from "../gambar/useAsset.js";
import { runoffVolume } from "../logic/formulas.js";
import { zoneName } from "../logic/land.js";
import { useColumnRoom } from "../state/useColumnRoom.js";
import { PHONE, useMedia } from "../state/useMedia.js";
import { useText } from "../text/useText.js";
import { Icon } from "./Icon.jsx";

// Ukuran dalam satuan rancangan. height: tinggi kanvas, floor: jarak lantai dari bawah kanvas,
// scale: besar gambar, room: tinggi tiang paling besar di tiap urutan. Di laptop dibatasi lagi oleh useColumnRoom.
const LAPTOP = { height: 560, floor: 56, scale: 0.47, glow: 118, shadow: 104, room: [447, 430] };
const PHONE_SIZE = { height: 196, floor: 20, scale: 0.151, glow: 40, shadow: 34, room: [152, 132, 132, 132, 132, 98] };

const NO_ROOM = [];
const roomAt = (size, index) => size.room[Math.min(index, size.room.length - 1)];

/** Tinggi gambar tiang sampai titik teratasnya. Permukaan atasnya miring, jadi sedikit lebih tinggi dari ukuran tiangnya. */
const topOf = (height, { capSize, capHeight }, scale) => Math.max(0, height - capHeight * scale) + capSize.base * scale;

/** Satu skala untuk semua tiang, sehingga perbandingan tingginya selalu sama dengan perbandingan liternya. */
function heightPerVolume(zones, pictures, size, rooms) {
  return Math.min(...zones.map(({ volume, surface }, index) => {
    if (volume <= 0) return Infinity;
    const { capSize, capHeight } = pictures[surface];
    const cap = capHeight * size.scale;
    const free = rooms ? Math.max(cap, rooms[index] - capSize.base * size.scale + cap) : Infinity;
    return Math.min(roomAt(size, index), free) / volume;
  }));
}

function oval(context, x, y, radius, flat, color, alpha) {
  context.save();
  context.translate(x, y);
  context.scale(1, flat);
  const gradient = context.createRadialGradient(0, 0, 0, 0, 0, radius);
  gradient.addColorStop(0, `rgba(${color},${alpha})`);
  gradient.addColorStop(1, `rgba(${color},0)`);
  context.fillStyle = gradient;
  context.fillRect(-radius, -radius, radius * 2, radius * 2);
  context.restore();
}

function drawColumns(context, { width, height, dt, still }, { pictures, zones, slots, selected, size, perVolume }, memory) {
  const unit = height / size.height;
  const slot = width / slots;
  const floor = height - size.floor * unit;
  const scale = size.scale * unit;
  memory.time = still ? 99 : memory.time + dt;
  let moving = memory.time < 3;

  zones.forEach((zone, index) => {
    const goal = { height: zone.volume > 0 ? perVolume * zone.volume * unit : 0, x: (index + 0.5) * slot };
    const now = memory.zones.get(zone.id) ?? { height: goal.height, x: goal.x, born: memory.time - (memory.time > 1 ? 0 : -index * 0.07) };
    now.height = still ? goal.height : glide(now.height, goal.height, dt, 7);
    now.x = still ? goal.x : glide(now.x, goal.x, dt, 7);
    if (Math.abs(now.height - goal.height) + Math.abs(now.x - goal.x) > 0.3) moving = true;
    memory.zones.set(zone.id, now);

    const grown = still ? 1 : Math.min(1, Math.max(0, (memory.time - now.born) / 0.6));
    if (grown < 1) moving = true;
    const { tall, cap, soft, tallSize, capSize, capHeight } = pictures[zone.surface];
    if (zone.id === selected) oval(context, now.x, floor, size.glow * unit, 0.2, "255,190,140", 0.5);
    oval(context, now.x + 2 * unit, floor, size.shadow * unit, 0.19, "1,28,27", 0.9);
    context.globalAlpha = Math.min(1, grown * 3);
    column(context, tall, cap, soft, tallSize, capSize, { cx: now.x, floor, height: (now.height / scale) * bounce(grown), capHeight, scale });
    context.globalAlpha = 1;
  });
  return moving;
}

const start = () => ({ time: 0, zones: new Map() });

/** Satu tiang untuk setiap zona. Tingginya sebanding dengan liter limpasan. */
export function TiangZona({ areas, all, rain, selected, onSelect, onAdd }) {
  const { t, fill, litres, number } = useText();
  const phone = useMedia(PHONE);
  const { asset, failed } = useAsset(getColumns);
  const size = phone ? PHONE_SIZE : LAPTOP;
  const zones = useMemo(() => areas.map((area) => ({ id: area.id, surface: area.surface, volume: runoffVolume(rain, [area]) })), [areas, rain]);
  const slots = phone ? Math.max(6, zones.length) : Math.max(7, zones.length + 1);
  const root = useRef(null);
  const least = asset && !phone ? [...zones.map(({ surface }) => Math.ceil(asset[surface].capSize.base * size.scale)), 0] : NO_ROOM;
  const rooms = useColumnRoom(root, { active: least.length > 0, slots, height: size.height, floor: size.floor, least });
  const measured = asset !== null && (phone || rooms?.length === least.length);
  const perVolume = measured ? heightPerVolume(zones, asset, size, rooms) : 0;
  const canvas = useAnimator(measured, drawColumns, { pictures: asset, zones, slots, selected, size, perVolume }, start);
  const tops = zones.map(({ volume, surface }, index) => (phone || !measured ? roomAt(size, index) : Math.round(topOf(volume > 0 ? perVolume * volume : 0, asset[surface], size.scale))));

  const total = zones.reduce((sum, zone) => sum + zone.volume, 0);
  const [first, second] = zones;
  // Labelnya di samping puncak tiang pertama, jadi tiang kedua harus cukup rendah.
  const showLargest = total > 0 && (!second || second.volume / first.volume < 0.72) && (phone || (measured && tops[0] - (tops[1] ?? 0) > 130));

  return (
    <div ref={root} className="columns" style={{ "--slots": slots, "--first": tops[0] }}>
      <div className="columns-track">
        <canvas ref={canvas} aria-hidden="true" />
        {showLargest && (
          <div className="largest">
            <p className="pill">{t.lahan.terbesar.split("{persen}")[0]}<strong>{number((first.volume / total) * 100)}%</strong></p>
          </div>
        )}
        <ul aria-label={t.lahan.daftarZona}>
          {areas.map((area, index) => {
            const amount = litres(zones[index].volume);
            return (
              <li key={area.id}>
                <button type="button" className="zone-column" aria-pressed={area.id === selected} aria-label={`${zoneName(all, area, t)}, ${fill(t.umum.liter, { n: amount })}`} onClick={() => onSelect(area.id)} style={{ "--room": tops[index] }}>
                  <span className={`zone-label ${amount.length > 6 ? "is-wide" : ""} ${amount.length > 7 ? "is-long" : ""}`}><strong>{amount}<span className="only-wide"> L</span></strong><span className="only-wide">{zoneName(all, area, t)}</span><span className="only-narrow">{zoneName(all, area, t, true)}</span></span>
                </button>
              </li>
            );
          })}
          <li className="add-zone-slot"><button type="button" className="add-zone" onClick={onAdd}><i><Icon name="plus" size={24} /></i>{t.lahan.tambah}</button></li>
        </ul>
      </div>
      {failed && <p className="fallback-note">{t.umum.gambarGagal}</p>}
    </div>
  );
}
