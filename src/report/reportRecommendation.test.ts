import { describe, it, expect } from 'vitest';
import { buildProjectReport } from './projectReport';
import { reportPdfDefinition } from './reportPdf';
import { demoProject } from '../app/shared/productionBridge';
import { readFileSync } from 'node:fs';
import { snapshotPlan, planningFingerprint, evaluatePlan } from '../domain/planningEngine';
import type { ProjectV2 } from '../domain/projectV2';
import { planRecommendation } from '../domain/packageRecommendations';

function allChosen() {
  const p = demoProject(true);
  p.selectedPlan = { definition: snapshotPlan(p, p.components.filter(c => c.enabled).map(c => c.id), 'chosen', 'Paket yang saya pilih'), decisionNote: 'Biaya dan kapasitas sudah ditinjau.', reviewedInputFingerprint: planningFingerprint(p) };
  return p;
}

describe('recommendation page lists every point', () => {
  it('prints every priority, numbered, even beyond six', () => {
    const report = buildProjectReport(allChosen(), 'r50');
    const actions = report.recommendation!.actions;
    expect(actions.length).toBeGreaterThan(6);
    const pdf = JSON.stringify(reportPdfDefinition(report).content);
    for (const [index, item] of actions.entries()) {
      expect(pdf).toContain(JSON.stringify({ text: String(index + 1), color: '#496b7c' }));
      expect(pdf).toContain(JSON.stringify(item.detail).slice(1, -1));
    }
    for (const text of [...report.recommendation!.strengths, ...report.recommendation!.scenarioNotes]) expect(pdf).toContain(JSON.stringify(text).slice(1, -1));
  });
  it('keeps every missing-data item when the plan cannot be evaluated yet', () => {
    const p = (JSON.parse(readFileSync('evidence/uiux-candidate/fixtures/density-unknown.tirta.json', 'utf8')) as { project: ProjectV2 }).project;
    const plan = snapshotPlan(p, p.components.filter(c => c.enabled).map(c => c.id), 'chosen', 'Paket');
    const outcome = evaluatePlan(p, plan, 'r50');
    expect(outcome.ok).toBe(false);
    const issues = outcome.ok ? [] : outcome.issues;
    expect(issues.length).toBeGreaterThan(6);
    expect(planRecommendation(p, plan, 'r50').actions.map(a => a.detail)).toEqual(issues.map(i => i.message));
  });
});
