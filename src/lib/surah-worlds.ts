import { pilotJourney } from './journey-catalog.ts';
import { surahs } from './surahs.ts';

/** Register only an implemented presentation, never 114 placeholder journeys. */
export const implementedWorlds = [pilotJourney] as const;
export function surahWorld(surahId: number) {
  const surah = surahs.find(item => item.id === surahId);
  if (!surah) return null;
  const journey = implementedWorlds.find(item => item.surahId === surahId && item.stations.length > 0);
  return { surahId, name: surah.name, status: journey ? 'prototype' as const : 'development' as const,
    journeyId: journey?.id ?? null, stationCount: journey?.stations.length ?? 0,
    href: journey ? `/world/surah/${surahId}` : null, label: `استكشف عالم ${surah.name}` };
}

/** A deployed world also needs matching persisted journey data. */
export function availableSurahWorld(surahId: number, journeys: { id: string }[] = []) {
  const world = surahWorld(surahId);
  return world?.journeyId && journeys.some(item => item.id === world.journeyId) ? world : null;
}
