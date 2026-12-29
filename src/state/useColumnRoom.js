import { useEffect, useState } from "react";

// Semua yang tidak boleh tertimpa tiang di layar lebar.
const OTHERS = ".work-steps, .step-hint, .sample-bar, .view-tabs, .headline, .land-rain, .land-action, .zone-card";
const GAP = 16;

/**
 * Tinggi yang tersedia untuk tiap tiang, dalam satuan rancangan, diukur dari letak tulisan, tombol, dan kartu yang sebenarnya.
 * Jadi hasilnya benar di semua ukuran layar dan zoom. root: ref wadah tiang. least: tinggi terkecil gambar tiap tiang, 0 untuk tempat Tambah zona.
 * Kalau tinggi terkecil itu pun tidak muat, panelnya ditinggikan lewat --land-min. Hasilnya null sebelum diukur dan di HP.
 */
export function useColumnRoom(root, { active, slots, height, floor, least }) {
  const [rooms, setRooms] = useState(null);
  const needs = least.join(",");

  useEffect(() => {
    const box = root.current;
    const panel = box.closest(".land");
    if (!active) return undefined;
    const measure = () => {
      const canvas = box.querySelector("canvas").getBoundingClientRect();
      const frame = panel.getBoundingClientRect();
      const { left, width } = box.getBoundingClientRect();
      const unit = canvas.height / height;
      const ground = canvas.bottom - floor * unit;
      const slot = canvas.width / slots;
      const others = [...panel.querySelectorAll(OTHERS)].map((element) => element.getBoundingClientRect()).filter((other) => other.width > 0);
      // Deretan yang bisa digeser: tiang bisa berada di semua tempat sebelah kirinya.
      const slides = canvas.width > width + 1;
      let above = -Infinity;
      let tallest = 0;
      const next = needs.split(",").map((need, index) => {
        const start = left + index * slot;
        const bottoms = others.filter((other) => other.left < start + slot && other.right > start && start < left + width).map((other) => other.bottom);
        above = Math.max(slides ? above : -Infinity, ...bottoms);
        tallest = Math.max(tallest, above - frame.top + GAP + need * unit + frame.bottom - ground);
        return Math.round((ground - above - GAP) / unit);
      });
      panel.style.setProperty("--land-min", `${Math.ceil(tallest)}px`);
      setRooms((before) => (before?.join() === next.join() ? before : next));
    };
    const observer = new ResizeObserver(measure);
    [panel, box, ...panel.querySelectorAll(OTHERS)].forEach((element) => observer.observe(element));
    return () => { observer.disconnect(); panel.style.removeProperty("--land-min"); };
  }, [root, active, slots, height, floor, needs]);

  return active ? rooms : null;
}
