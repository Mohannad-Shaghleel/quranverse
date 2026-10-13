import { createHash } from 'node:crypto';
import { surahs } from './surahs.ts';

/** Source identity only. This does not grant human approval or publication. */
export const quranFoundationSource = {
  name: 'Tanzil Project', version: '1.1', releaseDate: '2021-02-12', narration: 'Hafs', encoding: 'UTF-8',
  retrievedAt: '2026-10-11T18:01:22.874Z',
  officialUrl: 'https://tanzil.net/download/',
  artifactUrl: 'https://tanzil.net/pub/download/index.php?quranType=uthmani&outType=txt-2&marks=true&sajdah=true&tatweel=true&agree=true',
  licenseUrl: 'https://tanzil.net/docs/Text_License',
  license: 'CC BY 3.0 + Tanzil verbatim / no-change terms',
  file: 'tanzil-uthmani-v1.1.txt',
  sha256: '6933e133dd56db778c801bf738848454e43648105a151e8d84d86a7cae39ec5f',
  options: { marks: true, sajdah: true, tatweel: true, rub: false, sequentialTanween: false },
  publication: 'pending-human-review', locator: 'source-line-not-printed-page',
} as const;
export type SourceVerse = { surah: number; ayah: number; text: string; line: number; sha256: string };
export const contentHash = (bytes: string | Uint8Array) => createHash('sha256').update(bytes).digest('hex');

/** Never trim/normalize text. Only the explicitly documented txt-2 framing is parsed. */
export function parseTanzil(bytes: Uint8Array, expectedHash = quranFoundationSource.sha256 as string,
  catalog: readonly { id: number; verses: number }[] = surahs) {
  if (contentHash(bytes) !== expectedHash) throw new Error('Pinned source SHA-256 mismatch');
  const source = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  if (!Buffer.from(source, 'utf8').equals(Buffer.from(bytes))) throw new Error('UTF-8 round-trip mismatch');
  const rows: SourceVerse[] = [], expected = catalog.flatMap(s => Array.from({length:s.verses},(_,i)=>[s.id,i+1]));
  let footerStarted = false;
  const lines = source.split('\n');
  for (let index=0;index<lines.length;index++) {
    const line=lines[index];
    if (line === '' || line.startsWith('#')) { if (rows.length) footerStarted=true; continue; }
    if (footerStarted) throw new Error('Unexpected source record after footer');
    const match=/^([1-9]\d*)\|([1-9]\d*)\|(.+)$/.exec(line), pair=expected[rows.length];
    if (!match || !pair || Number(match[1])!==pair[0] || Number(match[2])!==pair[1]) throw new Error('Missing, duplicate, extra or unordered verse key');
    const text=match[3];
    if (/[\u0000-\u001f\u007f\ufffd]/u.test(text) || !/[\u0600-\u06ff]/u.test(text)) throw new Error('Invalid canonical Unicode field');
    rows.push({surah:pair[0],ayah:pair[1],text,line:index+1,sha256:contentHash(text)});
  }
  if (rows.length!==expected.length) throw new Error('Incomplete verse coverage');
  const copyright=lines.filter(l=>l.startsWith('#')).join('\n');
  if (!copyright.includes('Uthmani, Version 1.1') || !copyright.includes('Creative Commons Attribution 3.0') || !copyright.includes('CHANGING IT IS NOT ALLOWED')) throw new Error('Missing pinned edition/license notice');
  const roundTrip=rows.map(r=>`${r.surah}|${r.ayah}|${r.text}`).join('\n');
  if (roundTrip!==lines.filter(l=>/^\d+\|/.test(l)).join('\n')) throw new Error('Canonical field round-trip mismatch');
  return {rows,copyright,stats:{surahs:catalog.length,ayahs:rows.length,missing:0,duplicates:0,roundTrip:true,diacriticCodepoints:[...new Set(rows.flatMap(r=>[...r.text].filter(c=>/[\u064b-\u065f\u0670\u06d6-\u06ed]/u.test(c))))].map(c=>c.codePointAt(0)!)}};
}
