import test from 'node:test';
import assert from 'node:assert/strict';
import {readerLink} from '../src/lib/reader-route.ts';
test('local reading links select the exact Mushaf opening page',()=>{
  for(const [surah,page] of [[1,1],[2,2],[3,50],[18,293],[55,531]])assert.equal(readerLink(surah,1,true),`/surah/${surah}?review=1&ayah=1&page=${page}`);
});
test('verse-specific reading links preserve the verse and correct page',()=>{
  assert.equal(readerLink(2,255,true),'/surah/2?review=1&ayah=255&page=42');
  assert.equal(readerLink(3,190,true),'/surah/3?review=1&ayah=190&page=75');
});
test('without local authorization links never add review mode',()=>{
  for(let surah=1;surah<=114;surah++)assert.equal(readerLink(surah,1,false),`/surah/${surah}?ayah=1`);
  assert.equal(readerLink(3,190,false),'/surah/3?ayah=190');
});
