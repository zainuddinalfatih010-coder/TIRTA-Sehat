import { useCallback, useEffect, useRef, useState } from "react";
import { sampleProject } from "../data/sample.js";
import { deleteProject, loadProjects, readSetting, saveProject, writeSetting } from "../logic/projectStore.js";
import { firstNotes } from "../logic/rainNotes.js";
import { stamp } from "../logic/recent.js";
import { startingSites } from "../logic/sites.js";

const SETTINGS = ["language", "activeId", "sites", "reminder", "steps", "rainNotes"];
const EMPTY = { projects: [], broken: 0, language: null, activeId: null, sites: null, reminder: false, steps: null, rainNotes: null };

async function load() {
  const { projects, broken } = await loadProjects();
  const values = await Promise.all(SETTINGS.map(readSetting));
  return { ...EMPTY, projects, broken, ...Object.fromEntries(SETTINGS.map((key, index) => [key, values[index]])) };
}

/**
 * Semua data pengguna. Setiap perubahan langsung tampil, lalu disimpan ke IndexedDB.
 * draft adalah proyek yang belum disimpan: lahan contoh, atau proyek baru yang masih kosong.
 */
export function useAppData() {
  const [data, setData] = useState(null);
  const [draft, setDraft] = useState(sampleProject);
  // Yang gagal disimpan, misalnya "proyek:123". Peringatannya baru hilang setelah hal yang sama berhasil disimpan.
  const [failed, setFailed] = useState([]);

  useEffect(() => {
    load()
      .catch(() => { setFailed(["baca"]); return EMPTY; })
      .then((found) => setData({ ...found, sites: found.sites ?? startingSites(found.projects), rainNotes: found.rainNotes ?? firstNotes(found.steps) }));
  }, []);

  /** Menjawab true kalau berhasil disimpan. */
  const keep = useCallback((key, work) => work.then(
    () => { setFailed((now) => (now.length > 0 ? now.filter((other) => other !== key && other !== "baca") : now)); return true; },
    () => { setFailed((now) => [...now.filter((other) => other !== key), key]); return false; },
  ), []);

  const setSetting = useCallback((key, value) => {
    setData((now) => ({ ...now, [key]: value }));
    keep(key, writeSetting(key, value));
  }, [keep]);

  // Keadaan terbaru, dipakai Urungkan dan waktu ubah, bukan keadaan saat tombolnya muncul.
  const latest = useRef(data);
  useEffect(() => { latest.current = data; }, [data]);

  /** Menyimpan proyek apa adanya, termasuk waktu ubahnya. Dipakai saat memulihkan dan mengimpor. */
  const putProject = useCallback((project) => {
    setData((now) => {
      const known = now.projects.some((other) => other.id === project.id);
      const projects = known ? now.projects.map((other) => (other.id === project.id ? project : other)) : [...now.projects, project];
      return { ...now, projects, activeId: project.id };
    });
    return keep(`proyek:${project.id}`, Promise.all([saveProject(project), writeSetting("activeId", project.id)]));
  }, [keep]);

  /** Perubahan oleh pengguna: waktu ubahnya ikut maju. */
  const setProject = useCallback((project) => {
    const before = latest.current.projects.find((other) => other.id === project.id);
    return putProject(stamp(project, before, Date.now()));
  }, [putProject]);

  const changeProject = useCallback((id, change) => {
    const project = latest.current.projects.find((other) => other.id === id);
    if (project) setProject(change(project));
  }, [setProject]);

  const changeSites = useCallback((change) => setSetting("sites", change(latest.current.sites)), [setSetting]);

  const removeProject = useCallback((id) => {
    setData((now) => ({ ...now, projects: now.projects.filter((project) => project.id !== id), activeId: now.activeId === id ? null : now.activeId }));
    keep(`proyek:${id}`, deleteProject(id));
  }, [keep]);

  /** Membuka draf tanpa menyimpannya dulu. */
  const openDraft = useCallback((project) => {
    setDraft(project);
    setData((now) => ({ ...now, activeId: null }));
  }, []);

  const project = data?.projects.find((other) => other.id === data.activeId) ?? draft;
  return { data, project, saved: failed.length === 0, setSetting, setProject, putProject, changeProject, changeSites, removeProject, openDraft };
}
