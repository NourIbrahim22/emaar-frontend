export type DamageLevel = 'destroyed' | 'major' | 'minor' | 'safe';

export interface DamageRegion {
  id: string;
  name: string;
  district: string;
  governorate: string;
  governorateId: string;
  coordinates: [number, number];
  damageLevel: DamageLevel;
  damagePercent: number;
  population: number;
}

export interface MapLayers {
  damage: boolean;
  roads: boolean;
  risks: boolean;
}

export const damageRegions: DamageRegion[] = [
  { id: 'aleppo-jalloum', name: 'حي الجلوم', district: 'مركز حلب', governorate: 'حلب', governorateId: 'aleppo', coordinates: [37.143, 36.2], damageLevel: 'destroyed', damagePercent: 88, population: 18200 },
  { id: 'aleppo-sakhour', name: 'حي الصاخور', district: 'مركز حلب', governorate: 'حلب', governorateId: 'aleppo', coordinates: [37.18, 36.23], damageLevel: 'major', damagePercent: 64, population: 42700 },
  { id: 'aleppo-aziziyeh', name: 'حي العزيزية', district: 'مركز حلب', governorate: 'حلب', governorateId: 'aleppo', coordinates: [37.15, 36.2], damageLevel: 'safe', damagePercent: 12, population: 28600 },
  { id: 'damascus-qadam', name: 'حي القدم', district: 'مركز دمشق', governorate: 'دمشق', governorateId: 'damascus', coordinates: [36.31, 33.47], damageLevel: 'major', damagePercent: 72, population: 31500 },
  { id: 'damascus-old-city', name: 'دمشق القديمة', district: 'مركز دمشق', governorate: 'دمشق', governorateId: 'damascus', coordinates: [36.306, 33.512], damageLevel: 'minor', damagePercent: 34, population: 25100 },
  { id: 'homs-waer', name: 'حي الوعر', district: 'مركز حمص', governorate: 'حمص', governorateId: 'homs', coordinates: [36.68, 34.72], damageLevel: 'major', damagePercent: 59, population: 39800 },
  { id: 'homs-center', name: 'وسط حمص', district: 'مركز حمص', governorate: 'حمص', governorateId: 'homs', coordinates: [36.72, 34.73], damageLevel: 'minor', damagePercent: 31, population: 36400 },
  { id: 'idlib-center', name: 'مركز إدلب', district: 'مركز إدلب', governorate: 'إدلب', governorateId: 'idlib', coordinates: [36.63, 35.93], damageLevel: 'major', damagePercent: 67, population: 22300 },
  { id: 'latakia-center', name: 'مركز اللاذقية', district: 'مركز اللاذقية', governorate: 'اللاذقية', governorateId: 'latakia', coordinates: [35.78, 35.53], damageLevel: 'safe', damagePercent: 9, population: 48100 },
  { id: 'daraa-center', name: 'مركز درعا', district: 'مركز درعا', governorate: 'درعا', governorateId: 'daraa', coordinates: [36.1, 32.62], damageLevel: 'minor', damagePercent: 27, population: 19400 },
];
