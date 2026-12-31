import test from 'node:test';
import assert from 'node:assert/strict';
import { projects, profiles, preview, pairs, checkAHP } from '../src/features/priorities/expertPreviewModel.ts';

test('default totals from the five seed projects in 87682921', () => {
  const expected = [[3413568, 347.84], [1134000, 141.25], [1429200, 125.77], [1722000, 213.07], [75000, 40.75]];
  projects.forEach((project, i) => {
    const profile = profiles.find(p => p.code === project.default_profile);
    const result = preview(project, profile.weights, project.default_budget);
    for (const plan of result.comparison) assert.deepEqual([plan.spent, plan.points], expected[i]);
  });
});

test('a hospital cannot be selected without its required road', () => {
  const project = structuredClone(projects[0]);
  project.assets.find(a => a.asset_id === 'A02').criteria = [];
  const result = preview(project, profiles[0].weights, project.default_budget);
  for (const plan of result.comparison.filter(p => p.code !== 'knapsack')) {
    assert.ok(!plan.selected.some(a => a.asset_id === 'A01'));
  }
});

test('AHP consistency and principal weights agree with the service', () => {
  assert.ok(checkAHP(pairs.map(() => 1)).cr < 0.1);
  const inconsistent = checkAHP(pairs.map(() => 9));
  assert.deepEqual(inconsistent.weights, [52.57, 25.27, 12.15, 5.84, 2.81, 1.35]);
  assert.equal(inconsistent.cr.toFixed(3), '0.503');
});
