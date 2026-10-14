import {surahs} from './surahs.ts';
export type QuranencEntry={surah:number;ayah:number;text:string;footnotes:string|null};
export const quranencMuyassarHash='a5b94cb773eed70b8c2f69b5682d91cde95d3e17f94f194adc9724d820683e0e';
export function validMuyassarReference(s:number,a:number){return Number.isInteger(s)&&Number.isInteger(a)&&s>=1&&s<=114&&a>=1&&a<=surahs[s-1].verses;}
export function externalMuyassarLink(s:number,a:number){if(!validMuyassarReference(s,a))throw Error('INVALID_TAFSIR_REFERENCE');return `https://quranenc.com/ar/browse/arabic_moyassar/${s}/${a}`;}
export function isQuranencEntry(v:unknown):v is QuranencEntry{
 if(!v||typeof v!=='object')return false;const r=v as QuranencEntry;
 return Object.keys(v).sort().join(',')==='ayah,footnotes,surah,text'&&validMuyassarReference(r.surah,r.ayah)&&typeof r.text==='string'&&!!r.text.trim()&&!r.text.includes('\ufffd')&&!/<[^>]*>/.test(r.text)&&(r.footnotes===null||typeof r.footnotes==='string'&&!/<[^>]*>/.test(r.footnotes));
}
export function quranencLocalAllowed(flag:string|undefined,publicRelease:boolean,h:Headers){
 const host=h.get('host'),local=(v:string|null)=>v===null||['127.0.0.1','::1','::ffff:127.0.0.1'].includes(v);
 return !publicRelease&&flag==='local-review'&&!!host&&/^(127\.0\.0\.1|localhost|\[::1\])(?::\d{1,5})?$/.test(host)&&!h.has('forwarded')&&(!h.has('x-forwarded-host')||h.get('x-forwarded-host')===host)&&local(h.get('x-forwarded-for'))&&local(h.get('x-real-ip'))&&[null,'none','same-origin'].includes(h.get('sec-fetch-site'));
}
