import { useEffect, useState } from "react";

/** Alamat #lahan-proporsi berarti halaman "lahan" dengan tab "proporsi". Tab pertama tidak ditulis di alamat. */
const TABS = {
  beranda: [""],
  lahan: ["", "proporsi"],
  solusi: [""],
  paket: ["", "daftar"],
  laporan: ["", "bukti", "cek", "sumber"],
  pantau: [""],
  panduan: ["", "dasar"],
};

function readRoute() {
  const [page, tab = ""] = location.hash.replace(/^#\/?/, "").split("-");
  return TABS[page]?.includes(tab) ? { page, tab } : { page: "beranda", tab: "" };
}

export function go(page, tab = "") {
  location.hash = tab ? `${page}-${tab}` : page;
}

export function useRoute() {
  const [route, setRoute] = useState(readRoute);
  useEffect(() => {
    const read = () => setRoute(readRoute());
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  return route;
}
