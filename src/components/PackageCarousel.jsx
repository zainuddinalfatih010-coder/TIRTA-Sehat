import { useEffect, useRef } from "react";
import { STILL, useMedia } from "../state/useMedia.js";
import { packageName } from "../logic/solutionNames.js";
import { useText } from "../text/useText.js";
import { Icon } from "./Icon.jsx";
import { PackageBubble } from "./PackageBubble.jsx";

/** Grafik untuk HP: satu gelembung per layar, digeser ke samping atau dengan tombol panah. */
export function PackageCarousel({ packages, selected, onSelect }) {
  const { t, fill } = useText();
  const still = useMedia(STILL);
  const track = useRef(null);
  const timer = useRef(0);
  const index = packages.findIndex((pack) => pack.id === selected.id);

  // Paket terpilih selalu di tengah, juga saat halaman baru dibuka.
  useEffect(() => {
    const slide = track.current.children[index];
    if (slide) track.current.scrollTo({ left: slide.offsetLeft - (track.current.clientWidth - slide.clientWidth) / 2, behavior: "instant" });
  }, [index]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const onScroll = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const { scrollLeft, clientWidth, children } = track.current;
      const distance = (slide) => Math.abs(slide.offsetLeft + slide.clientWidth / 2 - scrollLeft - clientWidth / 2);
      const nearest = [...children].reduce((best, slide) => (distance(slide) < distance(best) ? slide : best));
      onSelect(nearest.dataset.id);
    }, 120);
  };
  const move = (step) => {
    const slide = track.current.children[index + step];
    track.current.scrollTo({ left: slide.offsetLeft - (track.current.clientWidth - slide.clientWidth) / 2, behavior: still ? "instant" : "smooth" });
  };

  return (
    <div className="carousel">
      <ul className="carousel-track" ref={track} tabIndex={0} onScroll={onScroll} aria-label={t.paket.daftarPaket}>
        {packages.map((pack) => (
          <li key={pack.id} data-id={pack.id} className={pack.id === selected.id ? "is-chosen" : ""} aria-current={pack.id === selected.id}>
            <span className="sr-only">{packageName(pack.ids, t)}</span>
            <PackageBubble ids={pack.ids} />
          </li>
        ))}
      </ul>
      <div className="carousel-steps" hidden={packages.length < 2}>
        <button type="button" className="round-button" aria-label={t.umum.sebelumnya} disabled={index <= 0} onClick={() => move(-1)}><Icon name="back" size={20} /></button>
        <span className="carousel-dots" role="img" aria-label={fill(t.paket.ke, { n: index + 1, total: packages.length })}>{packages.map((pack) => <i key={pack.id} className={pack.id === selected.id ? "is-chosen" : ""} />)}</span>
        <button type="button" className="round-button" aria-label={t.umum.berikutnya} disabled={index >= packages.length - 1} onClick={() => move(1)}><Icon name="next" size={20} /></button>
      </div>
    </div>
  );
}
