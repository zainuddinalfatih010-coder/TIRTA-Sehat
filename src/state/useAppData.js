import { useCallback, useEffect, useRef, useState } from "react";
import { sampleProject } from "../data/sample.js";
import { deleteProject, loadProjects, readSetting, saveProject, writeSetting } from "../logic/projectStore.js";
import { firstNotes } from "../logic/rainNotes.js";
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
  const [saved, setSaved] = useState(true);

  useEffect(() => {
    load()
      .catch(() => { setSaved(false); return EMPTY; })
      .then((found) => setData({ ...found, sites: found.sites ?? startingSites(found.projects), rainNotes: found.rainNotes ?? firstNotes(found.steps) }));
  }, []);

  const keep = useCallback((work) => { work.then(() => setSaved(true), () => setSaved(false)); }, []);

  const setSetting = useCallback((key, value) => {
    setData((now) => ({ ...now, [key]: value }));
    keep(writeSetting(key, value));
  }, [keep]);

  const setProject = useCallback((project) => {
    setData((now) => {
      const known = now.projects.some((other) => other.id === project.id);
      const projects = known ? now.projects.map((other) => (other.id === project.id ? project : other)) : [...now.projects, project];
      return { ...now, projects, activeId: project.id };
    });
    keep(Promise.all([saveProject(project), writeSetting("activeId", project.id)]));
  }, [keep]);

  // Untuk Urungkan: mengubah keadaan terbaru, bukan keadaan saat tombolnya muncul.
  const latest = useRef(data);
  useEffect(() => { latest.current = data; }, [data]);
  const changeProject = useCallback((id, change) => {
    const project = latest.current.projects.find((other) => other.id === id);
    if (project) setProject(change(project));
  }, [setProject]);

  const changeSites = useCallback((change) => setSetting("sites", change(latest.current.sites)), [setSetting]);

  const removeProject = useCallback((id) => {
    setData((now) => ({ ...now, projects: now.projects.filter((project) => project.id !== id), activeId: now.activeId === id ? null : now.activeId }));
    keep(deleteProject(id));
  }, [keep]);

  /** Membuka draf tanpa menyimpannya dulu. */
  const openDraft = useCallback((project) => {
    setDraft(project);
    setData((now) => ({ ...now, activeId: null }));
  }, []);

  const project = data?.projects.find((other) => other.id === data.activeId) ?? draft;
  return { data, project, saved, setSetting, setProject, changeProject, changeSites, removeProject, openDraft };
}
