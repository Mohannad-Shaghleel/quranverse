import type { EducationalJourney, JourneyStation } from './discovery-types.ts';
import { juzForId, surahBelongsToJuz } from './juz-registry.ts';
import { surahs } from './surahs.ts';

export type JuzDistrictId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
export type JuzArchitecturalFamily = 'arcade' | 'dome' | 'garden' | 'terrace' | 'gallery';
export type JuzBuilding = {
  juzId: number; stationId: string; position: [number, number, number]; route: string;
  environment: 'juz'; districtId: JuzDistrictId; family: JuzArchitecturalFamily; variant: number;
};
/** Spatial grouping only: neither the architectural families nor their names interpret verses. */
export const juzDistricts: { id: JuzDistrictId; label: string; center: [number, number, number]; juzIds: number[]; family: JuzArchitecturalFamily }[] = [
  { id: 'A', label: 'حي الأروقة', center: [0, 0, 4], juzIds: [1, 2, 3, 4, 5], family: 'arcade' },
  { id: 'B', label: 'حي القباب', center: [-43, 0, -32], juzIds: [6, 7, 8, 9, 10], family: 'dome' },
  { id: 'C', label: 'حي الحدائق', center: [0, 0, -48], juzIds: [11, 12, 13, 14, 15], family: 'garden' },
  { id: 'D', label: 'حي المدرّجات', center: [43, 0, -32], juzIds: [16, 17, 18, 19, 20], family: 'terrace' },
  { id: 'E', label: 'حي المعارض الهندسية', center: [43, 0, 20], juzIds: [21, 22, 23, 24, 25], family: 'gallery' },
  { id: 'F', label: 'حي الأفنية', center: [-43, 0, 20], juzIds: [26, 27, 28, 29, 30], family: 'arcade' },
];
const districtOffsets: [number, number, number][] = [[0, 0, -4], [-9, 0, -6], [9, 0, -6], [-9, 0, 8], [9, 0, 8]];
/** All thirty entries have a shared, lazily loaded architectural interior; not thirty Surah worlds. */
export const implementedJuzBuildings: JuzBuilding[] = juzDistricts.flatMap(district => district.juzIds.map<JuzBuilding>((juzId, variant) => {
  const offset = districtOffsets[variant];
  return {
    juzId, stationId: `TEST_ONLY-juz-building-${juzId}`, route: `/world/juz/${juzId}`, environment: 'juz',
    position: juzId === 1 ? [0, 0, 0] : [district.center[0] + offset[0], 0, district.center[2] + offset[2]],
    districtId: district.id, family: district.family, variant,
  };
}));
const station = (id: string, journeyId: string, surahId: number, order: number, title: string, purpose: string, position: [number, number, number]): JourneyStation => ({ id, journeyId, surahId, order, title, purpose, position, contentStatus: 'pending', content: null, verseReferences: [], tafsirReferences: [], relatedTopicIds: [] });

export function mosqueJuzJourney(): EducationalJourney {
  const id = 'TEST_ONLY-mosque-juz-hub';
  return { id, surahId: 1, title: 'المسجد الرئيسي · رحلات الأجزاء', presentationStatus: 'prototype', description: 'ساحة فنية محلية تربط مباني الأجزاء بالفهرس المصحفي، دون تفسير أو تمثيل تاريخي.',
    // Existing realm adapter uses the first catalog Surah as an anchor, never Juz-as-Surah identity.
    stations: implementedJuzBuildings.map((building, index) => station(building.stationId, id, juzForId(building.juzId)!.start.surahId, index, `مبنى الجزء ${building.juzId.toLocaleString('ar')}`, 'اختر المبنى ثم ادخل لاستكشاف فهرس السور الموجودة في هذا الجزء. الدخول اختياري.', building.position)) };
}
export function juzJourney(juzId: number): EducationalJourney | undefined {
  const building = implementedJuzBuildings.find(item => item.juzId === juzId), juz = juzForId(juzId);
  if (!building || !juz) return undefined;
  const id = `TEST_ONLY-juz-interior-${juzId}`;
  return { id, surahId: juz.start.surahId, title: `داخل الجزء ${juzId.toLocaleString('ar')}`, description: 'قاعة فنية رمزية لفهرسة نطاقات السور. العوالم وجهات فنية مستقلة، لا تفسيرات لنطاق الآيات.', presentationStatus: 'prototype',
    stations: juz.ranges.map((range, index) => station(`TEST_ONLY-juz-${juzId}-surah-${range.surahId}`, id, range.surahId, index, surahs[range.surahId-1].name, `نطاق السورة داخل الجزء: الآيات ${range.fromAyah.toLocaleString('ar')}–${range.toAyah.toLocaleString('ar')}. بيانات فهرسة فقط.`, juzStationPosition(juzId, index, juz.ranges.length))) };
}
/** A bounded serpentine corridor retains Mushaf order even in the 37-Surah final Juz. */
export function juzStationPosition(juzId: number, index: number, count: number): [number, number, number] {
  if (juzId === 1) return [(index - (count - 1) / 2) * 16, 0, -3];
  const columns = Math.min(7, count), rows = Math.ceil(count / columns), row = Math.floor(index / columns);
  const column = row % 2 === 0 ? index % columns : columns - 1 - index % columns;
  return [(column - (columns - 1) / 2) * 8, 0, (row - (rows - 1) / 2) * 8 - 3];
}
export function validatedJuzContext(surahId: number, input?: string): number | undefined {
  if (!input || !/^(?:[1-9]|[12]\d|30)$/.test(input)) return undefined;
  const id = Number(input);
  return surahBelongsToJuz(surahId, id) ? id : undefined;
}
export function juzReturnRoute(juzId: number, surahId: number) { return `/world/juz/${juzId}?surah=${surahId}`; }
