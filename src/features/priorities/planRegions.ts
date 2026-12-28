import { useQuery } from '@tanstack/react-query';
import { getAdminBoundaries, request, type Assessment } from '../../lib/api';

type Asset = Pick<Assessment, 'damage_level'> & { p_code: string };

// The assessment list includes approved assets too, without downloading map polygons.
async function loadRegions(signal: AbortSignal) {
  const [boundaries, assets] = await Promise.all([
    getAdminBoundaries(),
    request<Asset[]>('/api/assessments/damage-assessments/', { signal }),
  ]);
  const counts = new Map<string, { total: number; missing: number }>();
  for (const asset of assets) {
    const count = counts.get(asset.p_code) ?? { total: 0, missing: 0 };
    count.total++;
    if (!asset.damage_level?.trim()) count.missing++;
    counts.set(asset.p_code, count);
  }
  return boundaries.flatMap(({ id, p_code, governorate_district }) => {
    const count = counts.get(id);
    return count ? [{ id, label: governorate_district + ' · ' + p_code, ...count }] : [];
  }).sort((a, b) => a.label.localeCompare(b.label, 'ar'));
}

export function usePlanRegions(userId: string) {
  return useQuery({
    queryKey: ['priority-regions', userId],
    queryFn: ({ signal }) => loadRegions(signal),
    enabled: Boolean(userId),
    gcTime: 0,
    retry: 1,
  });
}

export const planLabels = {
  draft: 'مسودة',
  pending_analysis: 'بانتظار تحليل الأضرار',
  revision_requested: 'مطلوب تعديل',
  final_approved: 'معتمد نهائياً',
  in_progress: 'in_progress',
  completed: 'completed',
};

export type PlanStatus = keyof typeof planLabels;
