import fs from 'node:fs';
import assert from 'node:assert/strict';
import {verifyReleasedSnapshot,sha256} from '../../src/lib/released-snapshot.ts';
import {mushafPages,mushafPageForVerse} from '../../src/lib/mushaf-pages.ts';
const bytes=fs.readFileSync('release-input/quran.json');
const data=verifyReleasedSnapshot(bytes,fs.readFileSync('release-input/tanzil-uthmani-v1.1.txt'));
let count=0;
for(const p of mushafPages)for(const r of p.ranges)for(let a=r.fromAyah;a<=r.toAyah;a++){assert.equal(mushafPageForVerse(r.surahId,a)?.id,p.id);count++;}
assert.equal(count,6236);assert.equal(new Set(data.verses.map(v=>v.surah_number)).size,114);
assert.equal(fs.readFileSync('LICENSES/TANZIL_NOTICE.txt','utf8'),data.copyright);
const result={verses:6236,surahs:114,pages:604,exactUnicode:true,sourceCorrespondence:true,artifactSha256:sha256(bytes),scholarlyApproval:false,newPublicationDecision:false};
fs.mkdirSync('artifacts/ci',{recursive:true});fs.writeFileSync('artifacts/ci/corpus.json',JSON.stringify(result,null,2));
console.log(JSON.stringify(result));
