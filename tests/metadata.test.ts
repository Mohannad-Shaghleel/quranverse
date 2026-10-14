import test from 'node:test';
import assert from 'node:assert/strict';
import { surahs } from '../src/lib/surahs.ts';
import { normalizeSearch, arNumber } from '../src/lib/format.ts';
test('114 unique surahs follow mushaf order with 6236 verse references',()=>{
  assert.equal(surahs.length,114);assert.deepEqual(surahs.map(s=>s.id),Array.from({length:114},(_,i)=>i+1));
  assert.equal(surahs.reduce((sum,s)=>sum+s.verses,0),6236); assert.equal(surahs[0].name,'الفاتحة');assert.equal(surahs[113].name,'الناس');
  assert.ok(surahs.every(s=>s.name&&s.verses>=3&&s.verses<=286&&['meccan','medinan'].includes(s.revelation)));
});
test('Arabic search normalizes diacritics and alef variants',()=>{assert.equal(normalizeSearch('إِبْرَاهِيم'),'ابراهيم');assert.equal(arNumber(114),'١١٤');});
