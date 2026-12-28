import { BigNumber } from "./BigNumber.jsx";

/** Judul halaman: satu kalimat pendek, satu angka besar, dan satuannya. */
export function Headline({ label, value, format, unit, size = "", children }) {
  return (
    <div className={`headline ${size}`}>
      <h1>
        <span className="headline-label">{label}</span>{" "}
        {typeof value === "number" ? <BigNumber value={value} format={format} /> : <span className="big-number">{value}</span>}{" "}
        {unit && <span className="headline-unit">{unit}</span>}
      </h1>
      {children}
    </div>
  );
}
