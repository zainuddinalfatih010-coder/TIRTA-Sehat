import { useEffect, useState } from "react";

/** Waktu sekarang, diperbarui tiap menit supaya "10 menit yang lalu" tetap benar selama halamannya terbuka. */
export function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
