import { expect, test } from "vitest";
import { sampleProject } from "../../src/data/sample.js";
import { addDays, toDay } from "../../src/logic/dates.js";
import { checkProject, newProject } from "../../src/logic/project.js";
import { agoText, byEdited, lastProject, stamp } from "../../src/logic/recent.js";
import { currentStep, workSteps } from "../../src/logic/steps.js";
import { watchLine, watchSummary } from "../../src/logic/watchSummary.js";
import { textTools } from "../../src/text/textTools.js";

const make = (id, editedAt, createdAt = 1) => newProject(id, { id, editedAt, createdAt });
const NOW = new Date(2026, 11, 28, 15, 0).getTime();
const TODAY = toDay(new Date(NOW));

test("proyek diurutkan dari yang terakhir diubah, yang tanpa waktu di belakang", () => {
  const list = [make("lama", null, 1), make("kemarin", 50), make("lama2", null, 2), make("baru", 90)];
  expect(byEdited(list).map(({ id }) => id)).toEqual(["baru", "kemarin", "lama2", "lama"]);
  expect(lastProject(list, "kemarin").id).toBe("baru");
  // Data lama semua: yang terakhir dibuka, lalu yang terbaru dibuat.
  expect(lastProject([list[0], list[2]], "lama").id).toBe("lama");
  expect(lastProject([list[0], list[2]], null).id).toBe("lama2");
});

test("lahan contoh tidak dianggap proyek terakhir, kecuali sudah diberi nama", () => {
  const sample = { ...sampleProject(), editedAt: 99 };
  expect(lastProject([sample], sample.id)).toBeNull();
  expect(lastProject([sample, make("a", 5)], sample.id).id).toBe("a");
  expect(lastProject([{ ...sample, name: "Kebun" }], null).name).toBe("Kebun");
});

test("waktu ubah hanya maju kalau isinya berubah", () => {
  const before = make("a", 10);
  expect(stamp({ ...before }, before, 99)).toBe(before);
  expect(stamp({ ...before, reuse: 1 }, before, 99)).toMatchObject({ reuse: 1, editedAt: 99 });
  expect(stamp(before, undefined, 99).editedAt).toBe(99);
});

test("waktu ubah ikut di cadangan, dan data lama tidak diberi waktu", () => {
  expect(checkProject(JSON.parse(JSON.stringify(make("a", 123)))).editedAt).toBe(123);
  const { editedAt, ...old } = make("a", 5);
  expect(editedAt).toBe(5);
  expect(checkProject(old).editedAt).toBeNull();
  for (const wrong of ["kemarin", -1, 9e15]) expect(checkProject({ ...old, editedAt: wrong })).toBeNull();
});

test("waktu ditulis dengan kata biasa di dua bahasa", () => {
  const say = (minutes, language = "id") => agoText(NOW - minutes * 60_000, NOW, textTools(language));
  expect([-5, 0, 1, 59, 60, 14 * 60, 16 * 60, 2 * 1440, 7 * 1440].map((minutes) => say(minutes))).toEqual(
    ["baru saja", "baru saja", "1 menit yang lalu", "59 menit yang lalu", "1 jam yang lalu", "14 jam yang lalu", "kemarin", "2 hari yang lalu", "7 hari yang lalu"]);
  expect(say(8 * 1440)).toBe("20 Des 2026");
  expect([1, 10, 16 * 60].map((minutes) => say(minutes, "en"))).toEqual(["1 minute ago", "10 minutes ago", "yesterday"]);
});

test("langkah sekarang adalah langkah pertama yang belum beres", () => {
  const step = (project) => currentStep(workSteps(project, [], TODAY));
  const sample = sampleProject();
  expect(step(make("a", 1))).toBe("lahan");
  expect(step({ ...sample, solutions: make("a", 1).solutions })).toBe("solusi");
  expect(step(sample)).toBe("paket");
  expect(step({ ...sample, plan: ["tank"] })).toBe("laporan");
  expect(step({ ...sample, plan: ["tank"], installed: { tank: 1 } })).toBe("pantau");
  expect(currentStep([{ id: "lahan", done: true }])).toBe("pantau");
});

test("ringkasan Pantau: rawan, perlu dicek, jadwal terdekat, selesai", () => {
  const site = (id, ...checks) => ({ id, kind: "pot", name: "", checks: checks.map(([ago, puddle = false]) => ({ date: addDays(TODAY, -ago), larvae: false, puddle })) });
  const line = (sites, waiting = [], language = "id") => { const found = watchSummary(sites, waiting, TODAY); return found && watchLine(found, textTools(language)); };
  expect(line([site("a", [1, true]), site("b"), site("c", [8])])).toEqual({ status: "risky", text: "1 rawan, 2 perlu dicek" });
  expect(line([site("a", [1, true])]).text).toBe("1 tempat rawan");
  expect(line([site("a"), site("b")], ["b"])).toEqual({ status: "due", text: "1 tempat perlu dicek" });
  expect(line([site("a", [2]), site("b", [4])])).toEqual({ status: "safe", text: "Cek berikutnya dalam 3 hari" });
  expect(line([site("a", [6])], [], "en").text).toBe("Next check tomorrow");
  expect(line([site("a", [21], [14], [7], [0])])).toEqual({ status: "done", text: "Semua pantauan selesai" });
  expect(line([site("a", [21], [14], [7], [0]), site("b", [5])]).text).toBe("Cek berikutnya lusa");
  expect([line([]), line([site("a")], ["a"])]).toEqual([null, null]);
});
