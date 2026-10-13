import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {verifyReleasedSnapshot,type ReleasedSnapshot} from '../src/lib/released-snapshot.ts';
export const readerHash=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
/** Private preview/import access is intentionally absent from this isolated CI source tree. */
export function localReaderCorpus():ReleasedSnapshot{throw Error('PRIVATE_PREVIEW_NOT_PACKAGED');}
export function publishedReaderCorpus(folder=resolve('release-content')){
 const file=resolve(folder,'quran.json');if(!existsSync(file))return null;
 const data=verifyReleasedSnapshot(readFileSync(/*turbopackIgnore:true*/file));
 // Truthful provenance of the existing release, not a fabricated scholarly approval.
 return {...data,approval:{origin:'owner_source_release' as const}};
}
