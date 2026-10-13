import { surahs } from './surahs.ts';

/** Navigation metadata only: positions and colors do not encode religious meaning. */
export type WorldDestination = {
  surahId: number;
  displayName: string;
  position: [number, number, number];
  theme: { name: string; stone: string; accent: string };
  href: string;
  interaction: { label: string; description: string };
  relationships: { targetId: number; kind: 'mushaf-order' }[];
};

const palette: WorldDestination['theme'][] = [
  { name: 'emerald', stone: '#123b36', accent: '#e8c77b' },
  { name: 'sapphire', stone: '#15334d', accent: '#83d5e6' },
  { name: 'amethyst', stone: '#352e50', accent: '#c8afeb' },
];

function positionFor(id: number): WorldDestination['position'] {
  // Stable positions keep expansion from moving existing destinations.
  if (id === 1) return [-10, 0, 2];
  if (id === 2) return [0, 0, -9];
  if (id === 3) return [10, 0, 2];
  const offset = id - 4;
  return [(offset % 8) * 14 - 49, 0, Math.floor(offset / 8) * 14 + 18];
}

/**
 * Builds any subset of the 114 catalog entries in mushaf order.
 * Adjacency is literal catalog order, never an inferred thematic connection.
 * This is a registry factory, not a request to render all entries at once.
 */
export function buildWorldDestinations(ids: number[]): WorldDestination[] {
  const selected = new Set(ids);
  if (selected.size !== ids.length) throw new RangeError('Duplicate surah IDs are not allowed');
  for (const id of ids) {
    if (!Number.isInteger(id) || !surahs.some(surah => surah.id === id)) {
      throw new RangeError(`Unknown surah ID: ${id}`);
    }
  }
  return surahs.filter(surah => selected.has(surah.id)).map(surah => ({
    surahId: surah.id,
    displayName: surah.name,
    position: positionFor(surah.id),
    theme: { ...palette[(surah.id - 1) % palette.length] },
    href: `/surah/${surah.id}`,
    interaction: {
      label: `استكشف سورة ${surah.name}`,
      description: 'وجهة للفهرسة والتنقل. نص الآيات والتفسير قيد الاستيراد والتحقق.',
    },
    relationships: [surah.id - 1, surah.id + 1]
      .filter(targetId => selected.has(targetId))
      .map(targetId => ({ targetId, kind: 'mushaf-order' as const })),
  }));
}

export const worldDestinations: WorldDestination[] = buildWorldDestinations([1, 2, 3]);
