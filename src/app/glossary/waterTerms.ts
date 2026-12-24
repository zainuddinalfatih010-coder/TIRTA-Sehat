/** Everyday water words in both interface languages. The meaning is an Indonesian key for `t()`. */
export const WATER_TERMS = [
  { id: "Limpasan", en: "Runoff", meaning: "Air hujan yang mengalir di permukaan karena tidak meresap." },
  { id: "Genangan", en: "Puddle", meaning: "Air yang diam di permukaan setelah hujan." },
  { id: "Curah hujan", en: "Rainfall", meaning: "Tinggi air hujan yang jatuh, dihitung dalam milimeter." },
  { id: "Resapan", en: "Infiltration", meaning: "Air yang masuk ke dalam tanah." },
  { id: "Talang", en: "Gutter", meaning: "Saluran di tepi atap yang mengumpulkan air hujan." },
  { id: "Tangki air hujan", en: "Rainwater tank", meaning: "Wadah tertutup untuk menyimpan air dari atap." },
  { id: "Sumur resapan", en: "Infiltration well", meaning: "Lubang dalam yang mengalirkan air ke tanah." },
  { id: "Taman hujan", en: "Rain garden", meaning: "Taman cekung yang menahan air sampai meresap." },
  { id: "Jentik", en: "Mosquito larvae", meaning: "Anak nyamuk yang hidup di air tergenang." },
  { id: "Demam berdarah", en: "Dengue fever", meaning: "Penyakit yang ditularkan nyamuk Aedes aegypti." },
  { id: "Kedap air", en: "Impervious", meaning: "Sifat permukaan yang tidak bisa ditembus air, seperti beton." },
  { id: "Air tanah", en: "Groundwater", meaning: "Air yang tersimpan di bawah permukaan tanah." },
] as const;

export type WaterTerm = (typeof WATER_TERMS)[number];

/** Three answers with the right one in a changing place. The same round always gives the same question. */
export function quizQuestion(round: number): { term: WaterTerm; choices: WaterTerm[] } {
  const total = WATER_TERMS.length;
  const pick = (n: number) => WATER_TERMS[((n % total) + total) % total]!;
  const at = round * 5;
  const choices = [pick(at + 3), pick(at + 7)];
  choices.splice((round * 2 + 1) % 3, 0, pick(at));
  return { term: pick(at), choices };
}
