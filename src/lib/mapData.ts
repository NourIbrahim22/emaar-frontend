import { getAdminBoundaries, getAssets, getFacilities } from './api';

type Unit = { pcode: string; name: string; parentPcode?: string };
type Local = { features: { properties: Record<string, string> }[] };

export async function boundaryLists(local: Local[]) {
  // Keep local polygons and use the database hierarchy when available.
  const rows = await getAdminBoundaries().catch(error => { console.error(error); return []; });
  const units = local.map(({ features }, i) => {
    const level = 'adm' + (i + 1);
    const list = new Map<string, Unit>();
    for (const { properties: p } of features) {
      const pcode = p[level + '_pcode'];
      list.set(pcode, { pcode, name: p[level + '_name1'] || p[level + '_name'],
        parentPcode: p['adm' + i + '_pcode'] });
    }
    return list;
  });
  for (const { p_code: pcode, governorate_district: name, level, parent_pcode } of rows) {
    const match = units.find(level => level.has(pcode));
    const i = level ? level - 1 : match ? units.indexOf(match) : pcode.length === 8 ? 2 : pcode.length === 6 ? 1 : 0;
    units[i].set(pcode, { pcode, name, parentPcode: parent_pcode ?? match?.get(pcode)?.parentPcode ??
      (i ? pcode.slice(0, -2) : undefined) });
  }
  return units.map(level => [...level.values()]);
}

export const geoSources = [
  ['api-assets', getAssets],
  ['api-facilities', getFacilities],
] as const;
