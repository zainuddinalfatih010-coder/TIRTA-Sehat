import { useCallback, useMemo, useRef, useState, useEffect } from "react";
import { bounce, glide } from "../gambar/animator.js";
import { getPlanet, pictureUrl } from "../gambar/assets.js";
import { useAnimator } from "../gambar/useAnimator.js";
import { useAsset } from "../gambar/useAsset.js";
import { PHONE, useMedia } from "../state/useMedia.js";

// Ukuran bingkai tempat gambar planet dibuat.
const FRAME = { width: 2200, height: 1276 };
const RING_SPEED = 4;
// Gambar pembuka baru tampil kalau planetnya belum siap setelah selama ini, dalam milidetik. Sama dengan jeda di parts.css.
const COVER_AFTER = 300;

function drawPlanet(context, { width, height, dt, time, still }, { engine, share, mm, selected }, memory) {
  memory.enter = still ? 1 : Math.min(1, memory.enter + dt / 0.7);
  memory.share = still ? share : glide(memory.share, share, dt, RING_SPEED);
  memory.mm = still ? mm : glide(memory.mm, mm, dt, 7);
  if (memory.selected !== selected) { memory.selected = selected; memory.glow = 0; }
  memory.glow = still ? 1 : glide(memory.glow, 1, dt, 7);
  context.globalAlpha = memory.enter;
  engine.draw(context, {
    cx: width / 2, cy: height / 2, width: width * (0.94 + 0.06 * bounce(memory.enter)),
    share: memory.share, mm: memory.mm, glow: selected === null ? 0 : memory.glow * 0.9, time: still ? 0 : time,
  });
  context.globalAlpha = 1;
  return true;
}

/** Titik di gambar (bingkai 2200) menjadi persen, untuk menaruh garis penunjuk. */
const toPercent = ([x, y]) => ({ x: (x / FRAME.width) * 100, y: (y / FRAME.height) * 100 });

/** Titik-titik di cincin adalah sisa hujan. Dipilih yang paling dekat dengan label di kiri. */
function restPoint(ring, share) {
  const dots = ring.filter((_, index) => index / ring.length > share + 0.05 && index / ring.length < 0.97);
  if (dots.length === 0) return null;
  const distance = ([x, y]) => Math.hypot(x - 330, y - 640);
  return toPercent(dots.reduce((best, dot) => (distance(dot) < distance(best) ? dot : best)));
}

/**
 * Planet lahan. sizes: luas enam permukaan. share: bagian hujan yang mengalir. from: panjang cincin saat dibuka.
 * cover: gambar pembuka selama planetnya dimuat. "sharp" kalau lahannya sama dengan lahan contoh, "soft" (dikaburkan) kalau bukan.
 * children(points) menggambar label; points berisi titik permukaan terpilih dan titik sisa hujan.
 */
export function PlanetLahan({ sizes, share, mm, selected = null, onSelect, from = 0, cover, onFail, children }) {
  const { asset, failed } = useAsset(getPlanet, useMedia(PHONE) ? 640 : 800);
  const land = sizes.join(",");
  const [ready, setReady] = useState(null);
  const opening = useRef(null);
  const [openedAt] = useState(() => performance.now());
  const seen = useRef(false);
  const goal = useRef(null);
  useEffect(() => { goal.current = { share, mm, sharp: cover === "sharp" }; });

  useEffect(() => { if (failed) onFail?.(); }, [failed, onFail]);

  // Menyusun permukaan butuh waktu, jadi hanya dilakukan saat luasnya berubah dan setelah tulisan tampil.
  useEffect(() => {
    if (!asset) return undefined;
    const timer = setTimeout(() => {
      if (asset.land !== land) { asset.engine.setLand(land.split(",").map(Number)); asset.land = land; asset.selected = null; }
      if (selected !== null && asset.selected !== selected) { asset.engine.select(selected); asset.selected = selected; }
      setReady((before) => {
        if (!before) seen.current = opening.current?.naturalWidth > 0 && performance.now() - openedAt > COVER_AFTER;
        return { asset, land, centers: asset.engine.centers, seen: seen.current };
      });
    }, 0);
    return () => clearTimeout(timer);
  }, [asset, land, selected, openedAt]);

  const start = useCallback(() => {
    // Kalau gambar pembuka sempat terlihat, planetnya melanjutkan dari sana, bukan masuk dari awal.
    const { share: full, mm: rain, sharp } = goal.current;
    return seen.current ? { enter: sharp ? 1 : 0, share: full, mm: rain, glow: 1, selected: null } : { enter: 0, share: from, mm: 0, glow: 0, selected: null };
  }, [from]);
  const canvas = useAnimator(ready !== null, drawPlanet, { engine: ready?.asset.engine, share, mm, selected }, start);

  const points = useMemo(() => {
    if (!ready) return { surface: null, rest: null };
    const [x0, y0, x1, y1] = ready.asset.box;
    const center = selected === null ? null : ready.centers[selected];
    return {
      surface: center && toPercent([x0 + center[0] * (x1 - x0), y0 + center[1] * (y1 - y0)]),
      rest: restPoint(ready.asset.ring, share),
    };
  }, [ready, selected, share]);

  const onClick = (event) => {
    if (!ready || !onSelect) return;
    const area = event.currentTarget.getBoundingClientRect();
    const [x0, y0, x1, y1] = ready.asset.box;
    const x = ((event.clientX - area.left) / area.width) * FRAME.width;
    const y = ((event.clientY - area.top) / area.height) * FRAME.height;
    const found = ready.asset.engine.hit((x - x0) / (x1 - x0), (y - y0) / (y1 - y0));
    if (found >= 0) onSelect(found);
  };

  return (
    <div className="planet">
      {cover && !failed && (!ready || ready.seen) && <img ref={opening} className={`planet-cover float is-${cover} ${ready ? "is-done" : ""}`} src={pictureUrl("planet-awal")} alt="" fetchPriority="high" />}
      <canvas ref={canvas} className="float" aria-hidden="true" onClick={onClick} />
      {children?.(points)}
    </div>
  );
}
