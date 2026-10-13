import { pilotJourney } from './journey-catalog.ts';
import type { EducationalJourney } from './discovery-types.ts';
import { prototypeWorld } from './local-world-prototypes.ts';
import { surahs } from './surahs.ts';

export type SurahWorldEntry = {
  surahId: number; name: string; worldId: string; route: string;
  environment: 'learning-courtyard' | 'cave' | 'garden' | 'architecture' | 'landscape';
  portal: { id: string; position: [number, number, number]; label: string };
  availability: 'local-only'; reviewStatus: 'unreviewed'; publicationStatus: 'TEST_ONLY';
};
// Only working environments are registered. No 114 placeholder portals or content approval.
const positions: [number, number, number][] = [[-11, 0, 5], [-9, 0, -6], [0, 0, -11], [9, 0, -6], [11, 0, 5]];
export const surahWorldRegistry: SurahWorldEntry[] = [1, 2, 3, 18, 55].map((surahId, index) => {
  const prototype = prototypeWorld(surahId);
  const name = surahs[surahId - 1].name;
  return { surahId, name, worldId: prototype?.journey.id ?? pilotJourney.id,
    route: `/world/surah/${surahId}`, environment: prototype?.environment ?? 'learning-courtyard',
    portal: { id: `TEST_ONLY-mosque-portal-${surahId}`, position: positions[index % positions.length], label: `ادخل عالم ${name}` },
    availability: 'local-only', reviewStatus: 'unreviewed', publicationStatus: 'TEST_ONLY' };
});
export function availableLocalWorlds(enabled: boolean) { return enabled ? surahWorldRegistry : []; }
export function portalRoute(world: SurahWorldEntry, flat = false) {
  return `${world.route}?from=mosque${flat ? '&view=2d' : ''}`;
}
export function mosqueReturnRoute(surahId: number, flat = false) {
  return `/world/mosque?portal=${surahId}${flat ? '&view=2d' : ''}`;
}
export const MOSQUE_PORTALS_PER_PAGE = 5;
export function worldsForPortalPage(page = 0, registry = surahWorldRegistry) {
  const index = Number.isInteger(page) && page >= 0 ? page : 0;
  return registry.slice(index * MOSQUE_PORTALS_PER_PAGE, (index + 1) * MOSQUE_PORTALS_PER_PAGE);
}
export function buildMosqueJourney(page = 0): EducationalJourney { return {
  id: 'TEST_ONLY-mosque-hub', surahId: 1, title: 'المسجد الرئيسي · بوابات العوالم',
  description: 'TEST_ONLY · مسجد فني رمزي يجمع بوابات الاستكشاف. ليس إعادة بناء تاريخية ولا اعتمادًا دينيًا للعوالم.',
  presentationStatus: 'prototype',
  stations: worldsForPortalPage(page).map((world, order) => ({
    id: world.portal.id, journeyId: 'TEST_ONLY-mosque-hub', surahId: world.surahId, order,
    title: `بوابة ${world.name}`, purpose: 'اختر البوابة للتركيز عليها، ثم ادخل العالم اختياريًا أو افتح القراءة المستقلة.',
    position: world.portal.position, contentStatus: 'pending', content: null,
    verseReferences: [], tafsirReferences: [], relatedTopicIds: [],
  })),
}; }
export const mosqueJourney = buildMosqueJourney();
