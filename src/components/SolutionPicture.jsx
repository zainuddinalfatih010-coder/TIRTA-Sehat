import { useId } from "react";
import { waterTone } from "./waterTone.js";

const WATER_TONES = [0.95, 0.7, 0.5, 0.25];

/** Air di dalam wadah, dari dasar (bottom) naik sesuai bagian yang terisi (0 sampai 1). */
function Water({ x, width, top, bottom, level }) {
  const height = (bottom - top) * level;
  return WATER_TONES.map((tone, index) => {
    const part = height * (1 - index / WATER_TONES.length);
    return <rect key={tone} x={x} width={width} y={bottom - part} height={part} fill={waterTone(tone)} />;
  });
}

const DRAWINGS = {
  tank: (level) => (
    <>
      <rect x="20" y="16" width="52" height="58" fill="#7b111c" />
      <Water x={20} width={52} top={18} bottom={74} level={level} />
      <path d="M20 16h52v58h-52zM14 9h64v7h-64zM72 62h10v6" fill="none" stroke="#fbfcff" strokeWidth="3" />
    </>
  ),
  well: (level) => (
    <>
      <path d="M0 20h92v56h-92z" fill="#7b111c" />
      <Water x={30} width={32} top={22} bottom={70} level={level} />
      <path d="M0 20h28M64 20h28M30 20v50h32v-50M24 14h44" fill="none" stroke="#fbfcff" strokeWidth="3" />
      <path d="M30 32h5M30 44h5M30 56h5M57 32h5M57 44h5M57 56h5" stroke="#fbfcff" strokeWidth="2" />
    </>
  ),
  garden: (level, clip) => (
    <>
      <clipPath id={clip}><path d="M12 36l14 26h40l14 -26z" /></clipPath>
      <path d="M0 36h92v40h-92z" fill="#7b111c" />
      <g clipPath={`url(#${clip})`}><Water x={10} width={72} top={38} bottom={62} level={level} /></g>
      <path d="M0 36h12l14 26h40l14 -26h12" fill="none" stroke="#fbfcff" strokeWidth="3" />
      <path d="M36 62v-34M36 44q-9 -2 -11 -12q10 1 11 12M36 36q8 -2 10 -12q-9 1 -10 12M56 62v-28M56 46q8 -2 10 -11q-9 1 -10 11M56 40q-8 -2 -9 -10q8 1 9 10" fill="#dff3e4" stroke="#dff3e4" strokeWidth="2" />
    </>
  ),
  biopore: (level) => (
    <>
      <path d="M0 24h92v52h-92z" fill="#7b111c" />
      {[14, 34, 54, 74].map((x) => (
        <g key={x}>
          <Water x={x - 4} width={8} top={26} bottom={68} level={level} />
          <path d={`M${x - 5} 24v44h10v-44`} fill="none" stroke="#fbfcff" strokeWidth="2.4" />
        </g>
      ))}
      <path d="M0 24h9M19 24h10M39 24h10M59 24h10M79 24h13" stroke="#fbfcff" strokeWidth="3" />
    </>
  ),
};

/** Potongan samping satu solusi. level adalah bagian yang terisi air. */
export function SolutionPicture({ id, level }) {
  const clip = useId();
  return (
    <svg className="solution-picture" width="92" height="78" viewBox="0 0 92 78" aria-hidden="true">
      {DRAWINGS[id](Math.min(1, level), clip)}
    </svg>
  );
}
