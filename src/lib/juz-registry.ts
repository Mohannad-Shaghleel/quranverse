import { surahs } from './surahs.ts';

export type JuzVerseReference = { surahId: number; ayah: number };
export type JuzEntry = {
  id: number;
  start: JuzVerseReference;
  end: JuzVerseReference;
  ranges: { surahId: number; fromAyah: number; toAyah: number }[];
};

// Navigation metadata only, not Quran text or approval of a visual interpretation.
// Attribution: Tanzil Project, Quran Metadata v1.0. See docs/JUZ_METADATA_SOURCE.md.
export const juzMetadataSource = {
  url: 'https://tanzil.net/res/text/metadata/quran-data.xml',
  documentation: 'https://tanzil.net/docs/Quran_Metadata',
  version: '1.0',
  retrievedAt: '2026-10-11T14:09:19.615Z',
  sha256: '8867c1d88191472adec9db694b3cd9f135b1a2ef580574d32cf888dcb22c5c7a',
  copyright: '(C) 2008-2009 Tanzil.info',
  license: 'cc-by (XML root; version unspecified)',
} as const;

// Exact Juz starts in the source XML; inclusive ends are derived from the next start.
const starts: readonly (readonly [number, number])[] = [
  [1, 1], [2, 142], [2, 253], [3, 93], [4, 24], [4, 148],
  [5, 82], [6, 111], [7, 88], [8, 41], [9, 93], [11, 6],
  [12, 53], [15, 1], [17, 1], [18, 75], [21, 1], [23, 1],
  [25, 21], [27, 56], [29, 46], [33, 31], [36, 28], [39, 32],
  [41, 47], [46, 1], [51, 31], [58, 1], [67, 1], [78, 1],
];

export const juzRegistry: JuzEntry[] = starts.map(([surahId, ayah], index) => {
  const next = starts[index + 1];
  const lastSurah = surahs[surahs.length - 1];
  const end: JuzVerseReference = next
    ? next[1] > 1
      ? { surahId: next[0], ayah: next[1] - 1 }
      : { surahId: next[0] - 1, ayah: surahs[next[0] - 2].verses }
    : { surahId: lastSurah.id, ayah: lastSurah.verses };
  return {
    id: index + 1, start: { surahId, ayah }, end,
    ranges: surahs.filter(surah => surah.id >= surahId && surah.id <= end.surahId)
      .map(surah => ({
        surahId: surah.id,
        fromAyah: surah.id === surahId ? ayah : 1,
        toAyah: surah.id === end.surahId ? end.ayah : surah.verses,
      })),
  };
});

export function juzForId(id: number): JuzEntry | undefined {
  return Number.isInteger(id) && id >= 1 && id <= juzRegistry.length ? juzRegistry[id - 1] : undefined;
}

export function juzsForSurah(id: number): JuzEntry[] {
  if (!Number.isInteger(id) || !surahs.some(surah => surah.id === id)) return [];
  return juzRegistry.filter(juz => juz.ranges.some(range => range.surahId === id));
}

export function surahBelongsToJuz(surahId: number, juzId: number): boolean {
  return Number.isInteger(surahId) && !!juzForId(juzId)?.ranges.some(range => range.surahId === surahId);
}
