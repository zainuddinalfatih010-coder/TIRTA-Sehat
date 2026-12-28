export const newId = () => Math.random().toString(36).slice(2, 10);

export const totalSize = (areas) => areas.reduce((sum, area) => sum + area.size, 0);

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/** Menerima "12,5" maupun "12.5". Hasilnya null kalau bukan angka. */
export function readNumber(text) {
  const clean = String(text).trim().replace(",", ".");
  return /^\d+(\.\d+)?$/.test(clean) ? Number(clean) : null;
}
