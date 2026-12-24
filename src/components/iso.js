const COS = Math.cos(Math.PI / 6);

/**
 * Alat gambar isometrik. Koordinat x dan y dalam satuan bebas (meter), z ke atas.
 * scale adalah piksel per satuan, origin adalah letak titik (0, 0, 0) di gambar.
 */
export function isoDrawer(scale, [originX, originY]) {
  const point = (x, y, z = 0) => [originX + (x - y) * COS * scale, originY + (x + y) * 0.5 * scale - z * scale];
  const text = (points) => points.map((pair) => pair.map((value) => value.toFixed(1)).join(" ")).join("L");
  return {
    point,
    /** Bidang datar pada ketinggian z. */
    flat: (corners, z = 0) => `M${text(corners.map(([x, y]) => point(x, y, z)))}Z`,
    /** Dinding tegak dari titik a ke b, dari ketinggian low sampai high. */
    wall: (a, b, high, low = 0) => `M${text([point(...a, low), point(...b, low), point(...b, high), point(...a, high)])}Z`,
    line: (a, b, z = 0) => `M${text([point(...a, z), point(...b, z)])}`,
  };
}
