import { useId } from "react";
import { waterTone } from "./waterTone.js";

// Tiga bentuk awan, digambar di bidang 640 x 400: ujung runcing dan punggung bergelombang.
// curls: [pusat ikal], [titik mulai di garis luar], jumlah putaran (minus berarti berlawanan arah jarum jam)
const SHAPES = [
  {
    outline: "M12 216C72 218 100 198 112 166C94 112 152 68 206 98C218 34 322 20 356 82C408 46 480 86 474 146C506 142 534 160 540 184C564 206 596 214 630 208C584 240 556 258 512 254C490 302 420 314 382 282C368 314 346 342 318 376C306 338 292 314 272 286C230 316 158 302 144 256C92 264 50 248 12 216Z",
    curls: [[[166, 150], [206, 98], 1.55], [[286, 104], [356, 82], 1.6], [[418, 124], [474, 146], 1.5], [[446, 246], [382, 282], 1.35], [[214, 252], [272, 286], -1.35]],
  },
  {
    outline: "M10 236C80 240 118 214 130 172C128 104 214 70 266 114C300 48 420 60 434 140C478 138 510 164 514 196C548 222 588 230 632 222C580 262 540 280 486 270C450 318 370 316 338 280C326 306 306 330 282 350C274 322 264 302 250 284C200 306 142 294 122 266C80 268 40 258 10 236Z",
    curls: [[[204, 160], [266, 114], 1.6], [[354, 118], [434, 140], 1.7], [[402, 250], [338, 280], 1.35]],
  },
  {
    outline: "M20 230C110 232 160 200 190 150C214 84 330 70 372 142C424 128 468 160 470 200C520 226 566 232 622 224C560 272 490 290 420 268C392 300 350 330 312 366C300 326 282 296 256 274C180 296 90 280 20 230Z",
    curls: [[[288, 164], [372, 142], 1.75], [[422, 186], [470, 200], 1.4]],
  },
];

/** Garis ikal yang mengecil dari garis luar menuju pusatnya. */
function curlPath([[x, y], [fromX, fromY], turns]) {
  const radius = Math.hypot(fromX - x, fromY - y);
  const angle = Math.atan2(fromY - y, fromX - x);
  const points = Array.from({ length: 61 }, (_, step) => {
    const part = step / 60;
    const r = radius * (0.13 + 0.87 * (1 - part) ** 1.5);
    const a = angle + part * turns * Math.PI * 2;
    return `${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`;
  });
  return `M${points.join("L")}`;
}

const LINES = SHAPES.map(({ outline, curls }) => outline + curls.map(curlPath).join(""));
const LINE = 3;

/**
 * Satu awan Mega Mendung. layers: banyaknya lapis warna.
 * Tiap lapis adalah garis yang sama dengan tebal berbeda, dari yang paling tebal ke yang paling tipis.
 */
export function MegaMendung({ shape = 0, layers }) {
  const id = useId();
  const lines = LINES[shape];
  // Makin banyak lapis, makin tebal seluruhnya, supaya tiap lapis tetap terlihat jelas.
  const reach = 30 + layers * 8;
  return (
    <svg className="mega-mendung" viewBox="0 0 640 400" aria-hidden="true">
      <clipPath id={id}><path d={SHAPES[shape].outline} /></clipPath>
      <g clipPath={`url(#${id})`} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d={SHAPES[shape].outline} fill={waterTone(0)} />
        {Array.from({ length: layers }, (_, index) => {
          const layer = layers - index;
          return <path key={layer} d={lines} stroke={waterTone(0.08 + 0.8 * (1 - (layer - 0.5) / layers))} strokeWidth={LINE + (layer / layers) * reach} />;
        })}
        <path d={lines} stroke="#ffffff" strokeWidth={LINE} />
      </g>
      <path d={SHAPES[shape].outline} fill="none" stroke="#ffffff" strokeWidth={LINE} strokeLinejoin="round" />
    </svg>
  );
}
