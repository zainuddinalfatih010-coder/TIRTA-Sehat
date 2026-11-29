import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ScenarioChart } from "./ScientificCharts";

const scenarios = [{ id: "r50", name: "Hujan 50 mm", depth: 50 }, { id: "r100", name: "Hujan 100 mm", depth: 100 }];
const baseline = { id: "baseline", name: "Tanpa intervensi", values: [5.45, 10.9] };
const render = (series: { id: string; name: string; values: (number | null)[] }[], overlay = true) =>
  renderToStaticMarkup(createElement(ScenarioChart, { scenarios, baseline, series, overlay }));

describe("scenario chart when only one rain has package results", () => {
  it("compares packages as bars on that rain instead of a line with a lone dot", () => {
    const html = render([{ id: "garden", name: "Rain garden", values: [0, null] }]);
    expect(html).toContain("single-scenario-chart");
    expect(html).toContain("Hasil pada hujan 50 mm");
    expect(html).toContain("Tanpa intervensi");
    expect(html).toContain("Rain garden");
    expect(html).toContain("5,45 m³");
    expect(html).toContain("0 m³");
    expect(html).not.toContain("Saat hujan bertambah");
  });

  it("names the rain that was not evaluated and does not invent its numbers", () => {
    const html = render([{ id: "garden", name: "Rain garden", values: [0, null] }]);
    expect(html).toContain("100 mm belum dinilai.");
    expect(html).toContain("Kapasitas skenario lain tidak disalin atau diasumsikan.");
    expect(html).not.toContain("10,9");
  });

  it("keeps the line chart when packages have results on several rains", () => {
    const html = render([{ id: "garden", name: "Rain garden", values: [0, 1.2] }]);
    expect(html).not.toContain("single-scenario-chart");
    expect(html).toContain("Saat hujan bertambah");
  });

  it("uses the bar view for a project with a single rain scenario too", () => {
    const html = renderToStaticMarkup(createElement(ScenarioChart, { scenarios: [scenarios[0]!], baseline: { ...baseline, values: [5.45] }, series: [{ id: "tank", name: "Tangki", values: [1.8] }], overlay: true }));
    expect(html).toContain("Hasil pada hujan 50 mm");
    expect(html).not.toContain("belum dinilai");
  });
});
