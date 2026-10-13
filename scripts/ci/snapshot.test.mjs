import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {verifyReleasedSnapshot} from '../../src/lib/released-snapshot.ts';
const bytes=fs.readFileSync('release-input/quran.json');
test('already released snapshot agrees with every immutable source verse',()=>assert.equal(verifyReleasedSnapshot(bytes,fs.readFileSync('release-input/tanzil-uthmani-v1.1.txt')).verses.length,6236));
test('changed, missing, reordered, extra approval or normalized content fails closed',()=>{
 for(const mutate of [v=>v.verses.pop(),v=>v.verses.reverse(),v=>v.verses[0].text_ar+=' ',v=>v.ownerDecision={status:'authorized'},v=>v.copyright='',v=>v.source.sha256='0'.repeat(64)]){
  const data=JSON.parse(bytes);mutate(data);assert.throws(()=>verifyReleasedSnapshot(Buffer.from(JSON.stringify(data))),/MISMATCH/);
 }
 assert.throws(()=>verifyReleasedSnapshot(Buffer.from('{}')),/MISMATCH/);
});
test('owner-only records are absent rather than synthesized',()=>{
 const data=JSON.parse(bytes);assert.equal('ownerDecision' in data,false);assert.equal('approval' in data,false);
 assert.equal(fs.existsSync('owner-quran-decision.json'),false);
});
