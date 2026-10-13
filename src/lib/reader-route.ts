import { mushafPageForVerse } from './mushaf-pages.ts';

export function readerLink(surah:number,ayah:number,localReview:boolean):string {
  const page=localReview?mushafPageForVerse(surah,ayah):undefined;
  return page?`/surah/${surah}?review=1&ayah=${ayah}&page=${page.id}`:`/surah/${surah}?ayah=${ayah}`;
}
