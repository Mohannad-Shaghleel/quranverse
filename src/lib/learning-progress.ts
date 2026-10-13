export const PROGRESS_KEY = 'quranverse.learning.v1';
export type LearningProgress = { version: 1; journeyId: string; visited: string[]; currentStationId: string | null; visitedSurahs: number[] };
export function emptyProgress(journeyId: string): LearningProgress {
  return { version: 1, journeyId, visited: [], currentStationId: null, visitedSurahs: [] };
}
/** Unknown versions and invalid identifiers fail closed; v0 was a local prototype. */
export function parseProgress(raw: string | null, journeyId: string, stationIds: string[]): LearningProgress | null {
  if (!raw || raw.length > 20_000) return null;
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
    const p = data as Record<string, unknown>;
    if (p.version !== 1 && p.version !== 0 || p.journeyId !== journeyId) return null;
    const visited = p.version === 0 ? p.visitedStationIds : p.visited;
    if (!Array.isArray(visited) || visited.length > stationIds.length || visited.some(id => typeof id !== 'string' || !stationIds.includes(id))) return null;
    if (p.currentStationId !== null && (typeof p.currentStationId !== 'string' || !stationIds.includes(p.currentStationId))) return null;
    const destinations = p.version === 0 ? [] : p.visitedSurahs;
    if (!Array.isArray(destinations) || destinations.length > 114 || destinations.some(id => !Number.isInteger(id) || id < 1 || id > 114)) return null;
    return { version: 1, journeyId, visited: [...new Set(visited)] as string[], currentStationId: p.currentStationId as string | null, visitedSurahs: [...new Set(destinations)] as number[] };
  } catch { return null; }
}
export function visitStation(progress: LearningProgress, id: string, stationIds: string[], surahId: number): LearningProgress {
  if (!stationIds.includes(id) || !Number.isInteger(surahId) || surahId < 1 || surahId > 114) return progress;
  return { ...progress, currentStationId: id, visited: [...new Set([...progress.visited, id])], visitedSurahs: [...new Set([...progress.visitedSurahs, surahId])] };
}
