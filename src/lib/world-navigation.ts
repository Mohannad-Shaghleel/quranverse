/** Screen-space navigation is presentation metadata, never a religious relation. */
export type ScreenRect = { left: number; top: number; right: number; bottom: number };
export type ProjectedBuilding = { surahId: number; x: number; y: number; bounds: ScreenRect; labelBounds?: ScreenRect };
function clearOfBuildings(rect: ScreenRect, points: ProjectedBuilding[]) {
  return points.every(point => !intersects(rect, point.bounds, 8) && (!point.labelBounds || !intersects(rect, point.labelBounds, 8)));
}
export function visualNeighbor(points: ProjectedBuilding[], selectedId: number, direction: 'left' | 'right'): number | null {
  const ordered = points.filter(point => Number.isFinite(point.x) && Number.isFinite(point.y)).toSorted((a, b) => a.x - b.x || a.y - b.y || a.surahId - b.surahId);
  const index = ordered.findIndex(point => point.surahId === selectedId);
  return index < 0 ? null : ordered[index + (direction === 'left' ? -1 : 1)]?.surahId ?? null;
}
export function intersects(a: ScreenRect, b: ScreenRect, gap = 0): boolean {
  return a.left < b.right + gap && a.right > b.left - gap && a.top < b.bottom + gap && a.bottom > b.top - gap;
}
export function navigationPlacement(points: ProjectedBuilding[], selectedId: number, width: number, height: number) {
  const selected = points.find(point => point.surahId === selectedId);
  const buttonSize = 44, surfaceHeight = height - 76;
  const dock = { left: { x: 14, y: height - 60 }, right: { x: Math.max(14, width - 58), y: height - 60 }, docked: true };
  if (!selected || width < 150 || height < 180) return dock;
  const free = (x: number, y: number) => x >= 12 && x + buttonSize <= width - 12 && y >= 115 && y + buttonSize <= surfaceHeight - 64
    && clearOfBuildings({ left: x, top: y, right: x + buttonSize, bottom: y + buttonSize }, points);
  const y = selected.y - buttonSize / 2;
  const left = { x: selected.bounds.left - 56, y }, right = { x: selected.bounds.right + 12, y };
  if (free(left.x, left.y) && free(right.x, right.y)) return { left, right, docked: false };
  return dock;
}

export function realmEntryPlacement(points: ProjectedBuilding[], selectedId: number, width: number, height: number) {
  const selected = points.find(point => point.surahId === selectedId);
  const entryWidth = Math.min(240, Math.max(100, width - 140));
  const dock = { x: (width - entryWidth) / 2, y: height - 60, width: entryWidth, docked: true };
  if (!selected) return dock;
  const x = selected.x - entryWidth / 2, y = selected.bounds.bottom + 12;
  const rect = { left: x, top: y, right: x + entryWidth, bottom: y + 44 };
  if (x >= 12 && rect.right <= width - 12 && y >= 115 && rect.bottom <= height - 140
      && clearOfBuildings(rect, points)) return { x, y, width: entryWidth, docked: false };
  return dock;
}
