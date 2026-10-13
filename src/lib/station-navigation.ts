/** Journey order is editorial navigation metadata, independent of camera position. */
export function orderedStations<T extends { id: string; order: number }>(stations: readonly T[]): T[] {
  return [...stations].sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
}

export function stationNeighbor<T extends { id: string; order: number }>(stations: readonly T[], selectedId: string, direction: 'previous' | 'next'): T | null {
  const ordered = orderedStations(stations);
  const index = ordered.findIndex(station => station.id === selectedId);
  return index < 0 ? null : ordered[index + (direction === 'next' ? 1 : -1)] ?? null;
}
