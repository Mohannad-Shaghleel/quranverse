import {surahs} from './surahs.ts';
export type ReaderVerse={id:number;surah_number:number;ayah_number:number;text_ar:string;source_id:number;page_number:number};
const keys=surahs.flatMap(s=>Array.from({length:s.verses},(_,i)=>[s.id,i+1]));
export function validReaderCorpus(value:unknown):value is ReaderVerse[]{
 return Array.isArray(value)&&value.length===6236&&value.every((v,i)=>v&&typeof v==='object'&&Number.isSafeInteger(v.id)&&v.id>0&&v.surah_number===keys[i][0]&&v.ayah_number===keys[i][1]&&typeof v.text_ar==='string'&&v.text_ar.length>0&&!/\p{Surrogate}/u.test(v.text_ar)&&Number.isSafeInteger(v.source_id)&&v.source_id>0&&Number.isSafeInteger(v.page_number)&&v.page_number>0)&&new Set(value.map(v=>v.id)).size===6236;
}
export async function verifyReaderResponse(value:unknown,expectedHash:string){
 const result=value as {verses?:unknown;hash?:unknown};
 if(!result||result.hash!==expectedHash||!validReaderCorpus(result.verses))throw Error('CORPUS_INTEGRITY_FAILED');
 const bytes=new TextEncoder().encode(JSON.stringify(result.verses));
 const digest=await crypto.subtle.digest('SHA-256',bytes);
 if(Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')!==expectedHash)throw Error('CORPUS_INTEGRITY_FAILED');
 return result.verses;
}
