import { useRef } from "react";

/**
 * Deretan pilihan berbentuk pil. kind "tablist" untuk pindah tampilan, "radiogroup" untuk memilih nilai.
 * Panah kiri dan kanan memindahkan pilihan, seperti pola WAI-ARIA.
 */
export function Segments({ label, options, value, onChange, kind = "tablist", className = "" }) {
  const list = useRef(null);
  const isTabs = kind === "tablist";

  const onKeyDown = (event) => {
    const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    // Dihitung dari tombol yang sedang fokus, supaya dua tekanan cepat tidak dianggap satu.
    const index = [...list.current.children].indexOf(event.target);
    const next = event.key === "Home" ? 0 : event.key === "End" ? options.length - 1 : move && (index + move + options.length) % options.length;
    if (next === undefined) return;
    event.preventDefault();
    onChange(options[next].id);
    list.current.children[next].focus();
  };

  return (
    <div className={`segments ${className}`} role={kind} aria-label={label} ref={list} onKeyDown={onKeyDown}>
      {options.map((option) => {
        const chosen = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            role={isTabs ? "tab" : "radio"}
            {...{ [isTabs ? "aria-selected" : "aria-checked"]: chosen }}
            tabIndex={chosen ? 0 : -1}
            onClick={() => onChange(option.id)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
