// Offline preview for the five seed projects in emaar-backend 87682921.
// Criteria, constraints and boosts are snapshots from service.run_project.
import demo from './expertDemo.json' with { type: 'json' };

export const { criteria, profiles, methods, projects } = demo;
type Project = typeof projects[number];
// Compensated summation matches Python 3.12 at score rounding boundaries.
export function sum(values: number[]) {
  let total = 0, correction = 0;
  for (const n of values) {
    const next = total + n;
    correction += Math.abs(total) >= Math.abs(n) ? (total - next) + n : (n - next) + total;
    total = next;
  }
  return total + correction;
}
const round = (n: number) => Number(n.toFixed(2));
export const pairs = criteria.flatMap((_, i) => criteria.slice(i + 1).map((_, j) => [i, i + j + 1]));

export function checkAHP(answers: number[]) {
  const matrix = criteria.map(() => criteria.map(() => 1));
  pairs.forEach(([i, j], k) => {
    matrix[i][j] = answers[k];
    matrix[j][i] = 1 / answers[k];
  });
  // Power iteration for the positive principal eigenvector.
  let vector = criteria.map(() => 1 / criteria.length);
  let lambda = 0;
  for (let step = 0; step < 100; step++) {
    const next = matrix.map(row => sum(row.map((v, i) => v * vector[i])));
    lambda = sum(next);
    vector = next.map(v => v / lambda);
  }
  return { weights: vector.map(v => round(v * 100)), cr: Math.max(0, (lambda - 6) / 5 / 1.24) };
}

export function preview(project: Project, weights: number[], budget: number) {
  const rows = project.assets.map(asset => {
    const parts = asset.criteria.map((v, i) => v * weights[i] / 100);
    const base = round(sum(parts));
    const score = parts.length ? round(base + (asset.boost_total ?? 0)) : null;
    const tier = score === null ? null : asset.urgent_floor || score >= 75 ? 0 : score >= 55 ? 1 : score >= 35 ? 2 : 3;
    const ready = asset.status === 'ready' && tier === 0;
    const status = asset.status === 'ready' && !ready ? 'غير جاهز' : asset.status_ar;
    return { ...asset, parts, base, score, tier, statusLabel: status, ready, rankChange: 0 };
  }).sort((a, b) => (b.score ?? -Infinity) - (a.score ?? -Infinity));

  const ranked = rows.filter(a => a.score !== null);
  weights.forEach((weight, i) => {
    for (const factor of [0.8, 1.2]) {
      const varied = weights.with(i, weight * factor);
      const total = sum(varied);
      const score = (a: typeof ranked[number]) =>
        sum(a.criteria.map((v, j) => v * varied[j] / total)) + (a.boost_total ?? 0);
      ranked.toSorted((a, b) => score(b) - score(a)).forEach((a, rank) => {
        a.rankChange = Math.max(a.rankChange, Math.abs(ranked.indexOf(a) - rank));
      });
    }
  });
  const candidates = rows.filter(a => a.score !== null && a.cost_likely_usd != null && a.status !== 'remote_only'
    && !a.dependencies.some(d => d.asset_id === 'DEMINING'));
  type Selection = typeof candidates;
  const cost = (items: Selection) => sum(items.map(a => a.cost_likely_usd!));
  const points = (items: Selection) => sum(items.map(a => a.score ?? 0));
  const includes = (items: Selection, id: string) => items.some(a => a.asset_id === id);
  const greedy: Selection = [];
  for (const a of candidates) {
    if (greedy.includes(a)) continue;
    const bundle: Selection = [];
    const visiting = new Set<string>();
    function collect(id: string): boolean {
      if (includes(greedy, id) || includes(bundle, id)) return true;
      const item = candidates.find(row => row.asset_id === id);
      if (!item || visiting.has(id)) return false;
      visiting.add(id);
      if (!item.dependencies.every(d => collect(d.asset_id))) return false;
      bundle.push(item);
      return true;
    }
    if (collect(a.asset_id) && cost([...greedy, ...bundle]) <= budget) greedy.push(...bundle);
  }

  // Seed data has at most five assets. Enumerate subsets only for this demo.
  let optimal: Selection = [];
  let knapsack: Selection = [];
  let best = [0, 0, 0, 0];
  for (let mask = 1; mask < 2 ** candidates.length; mask++) {
    const subset = candidates.filter((_, i) => mask & (1 << i));
    if (cost(subset) > budget) continue;
    const units = sum(subset.map(a => Math.ceil(a.cost_likely_usd! / 10000)));
    if (units <= Math.floor(budget / 10000) && points(subset) > points(knapsack)) knapsack = subset;
    if (subset.some(a => a.dependencies.some(d => !includes(subset, d.asset_id)))) continue;
    const totals = best.map((_, i) => points(subset.filter(a => a.tier === i)));
    const first = totals.findIndex((v, i) => v !== best[i]);
    if (first >= 0 && totals[first] > best[first]) {
      best = totals;
      optimal = subset;
    }
  }
  const plans = { optimal, greedy, knapsack };
  const comparison = methods.map(method => {
    const selected = plans[method.code as keyof typeof plans];
    return { ...method, selected, spent: cost(selected), points: round(points(selected)) };
  });
  return { rows, comparison };
}
