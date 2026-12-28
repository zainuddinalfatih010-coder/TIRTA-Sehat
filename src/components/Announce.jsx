import { useEffect, useState } from "react";

/** Membacakan hasil terbaru ke pembaca layar, ditunda supaya penggeser tidak cerewet. */
export function Announce({ text }) {
  const [spoken, setSpoken] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSpoken(text), 600);
    return () => clearTimeout(timer);
  }, [text]);
  return <p className="sr-only" aria-live="polite">{spoken}</p>;
}
