import { expect, test } from "vitest";
import { backupOf, mergeWatch, readBackup } from "../../src/logic/backup.js";
import { newProject } from "../../src/logic/project.js";
import { newSite, startingSites } from "../../src/logic/sites.js";

const safe = (date) => ({ date, puddle: false, larvae: false });
const project = newProject("Rumah");
const file = (watch) => JSON.parse(JSON.stringify(backupOf(project, watch)));
const pot = newSite("pot", { checks: [safe("2026-12-01"), safe("2026-12-08")], from: 1, remind: true, plans: ["p"] });
const note = { date: "2026-12-02", issues: [1] };

test("cadangan membawa proyek, tempat, hasil cek, pengingat, dan catatan Siaga Hujan", () => {
  const read = readBackup(file({ sites: [pot], rainNotes: ["2026-11-30", note] }));
  expect(read.project).toEqual(project);
  expect(read.watch).toEqual({ sites: [pot], rainNotes: [{ date: "2026-11-30", issues: null }, note] });
});

test("cadangan versi lama tetap terbuka, yang rusak ditolak", () => {
  expect(readBackup(JSON.parse(JSON.stringify(project)))).toEqual({ project, watch: null });
  const good = file({ sites: [pot], rainNotes: [note] });
  for (const watch of [null, {}, { sites: [{}], rainNotes: [] }, { sites: [{ ...pot, kind: "kolam" }], rainNotes: [] }, { sites: [{ ...pot, from: 9 }], rainNotes: [] }, { sites: [], rainNotes: [{ date: "kemarin", issues: [] }] }, { sites: [], rainNotes: [{ ...note, issues: [7] }] }]) {
    expect(readBackup({ ...good, watch })).toBeNull();
  }
  expect(readBackup({})).toBeNull();
});

test("di browser baru tempat bawaan diganti, di browser lama tidak ada hasil cek yang hilang", () => {
  const fresh = mergeWatch({ sites: startingSites([]), rainNotes: [] }, { sites: [pot], rainNotes: [note] });
  expect(fresh.sites.map((site) => site.kind)).toEqual(["biopore", "gutter", "tank", "pot"]);
  expect(fresh.rainNotes).toEqual([note]);
  const newer = { ...pot, checks: [...pot.checks, safe("2026-12-15")] };
  const mine = newSite("well", { name: "Sumur depan" });
  const now = { sites: [newer, mine], rainNotes: ["2026-12-20", { ...note, issues: [] }] };
  expect(mergeWatch(now, { sites: [pot], rainNotes: [note] })).toEqual({ sites: [newer, mine], rainNotes: [{ ...note, issues: [] }, { date: "2026-12-20", issues: null }] });
  expect(mergeWatch({ sites: [pot], rainNotes: [] }, { sites: [newer], rainNotes: [] }).sites).toEqual([newer]);
});
