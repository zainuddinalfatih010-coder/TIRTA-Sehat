/** Mengunduh teks sebagai berkas. */
export function downloadFile(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type: `${type};charset=utf-8` }));
  const link = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** "SMA 1, halaman" menjadi "tirta-sma-1-halaman.json". */
export function fileName(name, extension) {
  const clean = name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
  return `tirta-${clean || "laporan"}.${extension}`;
}
