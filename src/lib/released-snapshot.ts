import {createHash} from 'node:crypto';
import {validReaderCorpus,type ReaderVerse} from './reader-corpus.ts';
import {quranFoundationSource,parseTanzil} from './quran-source-data.ts';
import {mushafPages} from './mushaf-pages.ts';
import {canonicalQuranTextHash,canonicalQuranCopyrightHash,canonicalMushafPageMapHash} from './canonical-quran-hash.ts';
// Generated only in the isolated CI tree after validating the existing local release.
import {releasedSnapshotIdentity} from './released-snapshot-identity.ts';

export const sha256=(value:string|Uint8Array)=>createHash('sha256').update(value).digest('hex');
export type ReleasedSnapshot={version:1;source:typeof quranFoundationSource;copyright:string;verses:ReaderVerse[];hash:string};
/** Revalidates ONE already released corpus. Does not create or accept new approvals. */
export function verifyReleasedSnapshot(bytes:Uint8Array,original?:Uint8Array):ReleasedSnapshot{
 if(sha256(bytes)!==releasedSnapshotIdentity.artifactSha256)throw Error('RELEASE_SNAPSHOT_HASH_MISMATCH');
 const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
 if(Object.keys(data).sort().join(',')!=='copyright,hash,source,verses,version'||data.version!==1||!validReaderCorpus(data.verses))throw Error('RELEASE_SNAPSHOT_INVALID');
 if(data.hash!==releasedSnapshotIdentity.corpusSha256||sha256(JSON.stringify(data.verses))!==data.hash||sha256(JSON.stringify(data.verses.map((v:ReaderVerse)=>[v.surah_number,v.ayah_number,v.text_ar])))!==canonicalQuranTextHash)throw Error('CANONICAL_TEXT_MISMATCH');
 if(data.source.sha256!==quranFoundationSource.sha256||data.source.version!=='1.1'||data.source.publication!=='published'||['name','officialUrl','licenseUrl','license','narration'].some(k=>data.source[k]!==quranFoundationSource[k as keyof typeof quranFoundationSource]))throw Error('SOURCE_IDENTITY_MISMATCH');
 if(typeof data.copyright!=='string'||sha256(data.copyright)!==canonicalQuranCopyrightHash||sha256(JSON.stringify(mushafPages))!==canonicalMushafPageMapHash||mushafPages.length!==604)throw Error('LICENSE_OR_PAGE_MAP_MISMATCH');
 if(original){const parsed=parseTanzil(original);if(parsed.copyright!==data.copyright||parsed.rows.some((v,i)=>v.surah!==data.verses[i].surah_number||v.ayah!==data.verses[i].ayah_number||v.text!==data.verses[i].text_ar||v.line!==data.verses[i].page_number))throw Error('IMMUTABLE_SOURCE_MISMATCH');}
 return data;
}
