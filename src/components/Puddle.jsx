import { waterTone } from "./waterTone.js";

/** Genangan dengan lapisan yang sama seperti awan. radius dalam piksel mendatar. */
export function Puddle({ center: [x, y], radius, rain }) {
  const rings = Math.max(2, Math.min(7, Math.ceil(rain / 20) + 1));
  return (
    <g className="puddle">
      {Array.from({ length: rings }, (_, index) => {
        const ring = rings - index;
        const size = (radius * ring) / rings;
        return <ellipse key={ring} cx={x} cy={y} style={{ rx: size, ry: size * 0.577 }} fill={waterTone(1 - ((rings - ring) / rings) * 0.75)} />;
      })}
    </g>
  );
}
