/** Presentation only. Neither this module nor its types grant publication approval. */
import {isPublicRelease} from './release-mode.ts';
export const reflectionThemes = ['paths', 'ripples', 'sky'] as const;
export type ReflectionTheme = typeof reflectionThemes[number];
export type ReflectionConfig = { theme: ReflectionTheme; emphasis: number };
export function validateReflectionConfig(value: unknown): value is ReflectionConfig {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return Object.keys(record).length === 2 && reflectionThemes.includes(record.theme as ReflectionTheme)
    && typeof record.emphasis === 'number' && Number.isFinite(record.emphasis)
    && record.emphasis >= 0 && record.emphasis <= 100;
}

/** Future storage contract, deliberately not wired to reading, SQLite or publishing. */
export type ReviewedVisualBinding = {
  surah: number; ayah: number; sourceId: string; provenanceRevision: string;
  visualRevision: string; config: ReflectionConfig; reviewDecisionId: string;
  status: 'draft' | 'reviewed' | 'withdrawn';
};
export type VisualReviewSnapshot = {
  surah: number; ayah: number; sourceId: string; provenanceRevision: string;
  visualRevision: string; config: ReflectionConfig; reviewDecisionId: string;
  sourceCurrentlyPublished: boolean; invalidated: boolean; humanDecision: 'approved' | 'rejected' | 'pending';
};
/** Pure mismatch check only: a matching object is not a genuine human approval record. */
export function visualReviewMatches(binding: ReviewedVisualBinding, review: VisualReviewSnapshot): boolean {
  return binding.status === 'reviewed' && review.sourceCurrentlyPublished && !review.invalidated && review.humanDecision === 'approved'
    && validateReflectionConfig(binding.config) && validateReflectionConfig(review.config)
    && Number.isInteger(binding.surah) && binding.surah >= 1 && binding.surah <= 114
    && Number.isInteger(binding.ayah) && binding.ayah >= 1
    && binding.surah === review.surah && binding.ayah === review.ayah
    && ['sourceId', 'provenanceRevision', 'visualRevision', 'reviewDecisionId'].every(key => {
      const field = key as 'sourceId' | 'provenanceRevision' | 'visualRevision' | 'reviewDecisionId';
      return !!binding[field]?.trim() && binding[field] === review[field];
    }) && binding.config.theme === review.config.theme && binding.config.emphasis === review.config.emphasis;
}

/** No NODE_ENV shortcut or NEXT_PUBLIC flag. Host check supplements, not replaces, loopback binding. */
export function localReflectionPreviewAllowed(flag: string | undefined, host: string | null, forwarded: boolean): boolean {
  return !isPublicRelease() && flag === 'visual-tadabbur' && !forwarded && !!host
    && /^(127\.0\.0\.1|localhost|\[::1\])(?::\d{1,5})?$/.test(host);
}
