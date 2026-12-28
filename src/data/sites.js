// Jenis tempat yang dipantau. width: lebar benda di gambar siklus, sebagai bagian dari lebar bingkai.
// scene: gambarnya sudah seukuran bingkai. lift: seberapa jauh dasarnya dari tengah, 1 berarti di lantai.
export const SITE_KINDS = {
  pot: { text: "pot", picture: "pot", thumb: "k_pot", scene: true },
  biopore: { text: "biopori", picture: "biopori", thumb: "k_biopori", width: 0.37, lift: 1 },
  gutter: { text: "talang", picture: "talang", thumb: "k_talang", width: 0.44, lift: 0.62 },
  tank: { text: "tangki", picture: "tangki", thumb: "k_tangki", width: 0.3, lift: 1 },
  well: { text: "sumur", picture: "sumur", thumb: "k_sumur", width: 0.38, lift: 1 },
  garden: { text: "garden", picture: "rain-garden", thumb: "k_rain-garden", width: 0.42, lift: 1 },
};

/** Tempat yang sudah ada saat Pantau pertama kali dibuka. */
export const STARTING_KINDS = ["pot", "biopore", "gutter", "tank"];

/** Kunci tulisan untuk tiap status di teks.json bagian pantau. */
export const STATUS_KEYS = {
  risky: { long: "rawan", short: "rawan" },
  due: { long: "cek", short: "cek" },
  improving: { long: "membaik", short: "membaikPendek" },
  safe: { long: "aman", short: "amanPendek" },
  done: { long: "selesaiStatus", short: "selesai" },
  waiting: { long: "belumPasang", short: "belumPasangPendek" },
};
