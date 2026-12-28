import { SURFACE_IDS, SURFACES } from "../data/surfaces.js";
import { Planet, fadeCap } from "./gambar-tirta.js";

/** Alamat gambar dihitung dari alamat halaman, karena GitHub Pages memakai subfolder. */
export const pictureUrl = (name) => new URL(`gambar/${name}.webp`, document.baseURI).href;

export function makeCanvas(width, height) {
  return Object.assign(document.createElement("canvas"), { width, height });
}

async function loadPicture(name) {
  const image = new Image();
  image.src = pictureUrl(name);
  await image.decode();
  return image;
}

async function loadData(name) {
  const response = await fetch(new URL(`gambar/${name}.json`, document.baseURI));
  if (!response.ok) throw new Error(`${name}.json tidak terbaca`);
  return response.json();
}

/** Menyimpan hasil muat supaya halaman yang dibuka lagi langsung siap. Yang gagal boleh dicoba lagi. */
function remember(load) {
  const results = new Map();
  return (key) => {
    if (!results.has(key)) {
      results.set(key, load(key).catch((error) => { results.delete(key); throw error; }));
    }
    return results.get(key);
  };
}

export const getPicture = remember(loadPicture);
const getData = remember(loadData);

/** Mesin planet untuk satu ukuran tekstur: 640 di HP, 800 di laptop. */
export const getPlanet = remember(async (size) => {
  const [geo, ring, strip, ...balls] = await Promise.all([
    getData("planet"), getData("ring"), getPicture("air"), ...SURFACE_IDS.map((_, index) => getPicture(`bola${index}`)),
  ]);
  return { engine: new Planet({ geo, ring, balls, strip, makeCanvas, size }), box: geo.box, ring: ring.c, land: "" };
});

// Tinggi bagian atas tiap tiang, dari ukuran asli gambarnya.
const CAP_HEIGHT = { roof: 420, paved: 420, garden: 500, soil: 800, porous: 300, paving: 400 };
const UNITS_PER_LITRE = 951 / 5400;

/** Gambar tiang tiap permukaan: { roof: { tall, cap, soft, tallSize, capSize, capHeight }, ... }. */
export const getColumns = remember(async () => {
  const meta = await getData("tiang");
  const entries = await Promise.all(SURFACE_IDS.map(async (id) => {
    const { picture } = SURFACES[id];
    const [tall, cap] = await Promise.all([getPicture(`tinggi_${picture}`), getPicture(`atas_${picture}`)]);
    const capSize = meta[`cap_${picture}`];
    const capHeight = CAP_HEIGHT[id] * UNITS_PER_LITRE;
    return [id, { tall, cap, soft: fadeCap(cap, capSize, capHeight, makeCanvas), tallSize: meta[`tall_${picture}`], capSize, capHeight }];
  }));
  return Object.fromEntries(entries);
});

/** 28 titik hari untuk gambar siklus. x dan y 0 sampai 1, y sudah dihitung dari atas. */
export const getDays = remember(async () => {
  const days = await getData("hari");
  return days.map(([day, x, y, depth, big]) => ({ day, x, y: 1 - y, depth, big }));
});
