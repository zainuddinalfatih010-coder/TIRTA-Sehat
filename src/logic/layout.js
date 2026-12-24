const GAP = 24;
export const ISO_WIDTH = 2 * Math.cos(Math.PI / 6);

/** Lebar dan tinggi satu balok di layar, dalam piksel. */
export function blockBox(size, surface, scale) {
  const side = Math.sqrt(size) * scale;
  const rise = surface === "roof" ? side * 0.3 : surface === "garden" ? Math.min(26, side * 0.3) : 0;
  // Genangan air atap jatuh di depan bangunan, jadi balok atap butuh ruang tambahan di bawah.
  const front = surface === "roof" ? side * 0.2 : 0;
  return { side, rise, width: side * ISO_WIDTH, height: side + rise + front + 12 };
}

/** Jumlah baris dan tinggi seluruh balok kalau disusun dari kiri dan turun saat penuh. */
function stack(boxes, width, labelWidth, labelHeight) {
  let rows = 0;
  let height = 0;
  let x = Infinity;
  let rowHeight = 0;
  for (const box of boxes) {
    const itemWidth = Math.max(box.width, labelWidth);
    if (itemWidth > width) return { rows: Infinity, height: Infinity };
    if (x + GAP + itemWidth > width) {
      height += rowHeight + (rowHeight ? GAP : 0);
      rows += 1;
      rowHeight = 0;
      x = 0;
    } else x += GAP;
    x += itemWidth;
    rowHeight = Math.max(rowHeight, box.height + labelHeight);
  }
  return { rows, height: height + rowHeight };
}

/**
 * Skala terbesar (piksel per meter) yang membuat semua balok muat. Perbandingan luasnya tetap.
 * Kalau dengan sedikit lebih kecil barisnya berkurang, itu yang dipilih supaya tidak ada balok sendirian di bawah.
 */
export function fitScale(areas, { width, height, labelWidth, labelHeight, maxSide = 210 }) {
  const longest = Math.sqrt(Math.max(...areas.map((area) => area.size)));
  let best = null;
  let scale = maxSide / longest;
  for (let tries = 0; tries < 60; tries++, scale *= 0.96) {
    if (best && scale < best.scale * 0.66) break;
    const boxes = areas.map((area) => blockBox(area.size, area.surface, scale));
    const stacked = stack(boxes, width, labelWidth, labelHeight);
    if (stacked.height <= height && (!best || stacked.rows < best.rows)) best = { scale, rows: stacked.rows };
  }
  return best?.scale ?? scale;
}
