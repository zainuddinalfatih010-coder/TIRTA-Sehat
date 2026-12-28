// Menyimpan proyek di IndexedDB, penyimpanan bawaan browser yang muat lebih banyak daripada localStorage.
import { checkProject, projectFromPlace } from "./project.js";
import { readOldPlaces } from "./oldPlaces.js";

const NAME = "tirta-sehat";
let opening = null;

function open() {
  opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("projects", { keyPath: "id" });
      request.result.createObjectStore("settings");
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      // Tab lain butuh versi baru: tutup, lalu buka lagi saat dipakai.
      db.onversionchange = () => { db.close(); opening = null; };
      db.onclose = () => { opening = null; };
      resolve(db);
    };
  }).catch((error) => {
    opening = null;
    throw error;
  });
  return opening;
}

/** Satu transaksi. Berhasil semua atau batal semua, dan baru selesai setelah datanya benar-benar tersimpan. */
async function run(mode, work) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(["projects", "settings"], mode);
    let result;
    transaction.oncomplete = () => resolve(result);
    transaction.onabort = () => reject(transaction.error);
    work(transaction.objectStore("projects"), transaction.objectStore("settings"), (value) => { result = value; });
  });
}

/** Menyalin tempat dari localStorage, sekali saja. Simpanan lamanya tidak dihapus. */
function moveOldPlaces(projects, settings) {
  const { places, language } = readOldPlaces();
  places.map((place, index) => projectFromPlace(place, index + 1)).filter(Boolean).forEach((project) => projects.put(project));
  if (language) settings.put(language, "language");
  settings.put(true, "moved");
}

/** broken adalah jumlah proyek yang tidak terbaca. Datanya dibiarkan, tidak dihapus. */
export function loadProjects() {
  return run("readwrite", (projects, settings, done) => {
    settings.get("moved").onsuccess = (event) => {
      if (!event.target.result) moveOldPlaces(projects, settings);
      projects.getAll().onsuccess = ({ target }) => {
        const valid = target.result.map(checkProject).filter(Boolean).sort((a, b) => a.createdAt - b.createdAt);
        done({ projects: valid, broken: target.result.length - valid.length });
      };
    };
  });
}

export const saveProject = (project) => run("readwrite", (projects) => { projects.put(project); });
export const deleteProject = (id) => run("readwrite", (projects) => { projects.delete(id); });

export const readSetting = (key) => run("readonly", (_, settings, done) => {
  settings.get(key).onsuccess = (event) => done(event.target.result ?? null);
});
export const writeSetting = (key, value) => run("readwrite", (_, settings) => { settings.put(value, key); });
