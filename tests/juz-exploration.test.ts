import { test } from 'node:test';
import assert from 'node:assert/strict';
import { implementedJuzBuildings, juzDistricts, mosqueJuzJourney, juzJourney, validatedJuzContext } from '../src/lib/juz-exploration.ts';
import { juzForId } from '../src/lib/juz-registry.ts';
import { surahs } from '../src/lib/surahs.ts';
import { surahWorldRegistry } from '../src/lib/surah-world-registry.ts';

test('six spatial districts expose thirty unique architectural destinations using existing realm infrastructure', () => {
  assert.equal(implementedJuzBuildings.length, 30);
  assert.equal(mosqueJuzJourney().stations.length, 30);
  assert.deepEqual(juzDistricts.map(district => district.id), ['A','B','C','D','E','F']);
  assert.equal(new Set(implementedJuzBuildings.map(building => building.stationId)).size, 30);
  assert.equal(new Set(implementedJuzBuildings.map(building => building.position.join(','))).size, 30);
  assert.equal(new Set(implementedJuzBuildings.map(building => building.family)).size, 5);
  for (const district of juzDistricts) {
    const buildings = implementedJuzBuildings.filter(building => building.districtId === district.id);
    assert.equal(buildings.length, 5);
    assert.deepEqual(buildings.map(building => building.juzId), district.juzIds);
    assert.deepEqual(buildings.map(building => building.variant), [0,1,2,3,4]);
    for (const building of buildings) {
      assert.equal(building.route, `/world/juz/${building.juzId}`);
      assert.equal(building.environment, 'juz');
      assert.ok(building.position.every(coordinate => Math.abs(coordinate) < 60));
      assert.ok(Math.hypot(building.position[0] - district.center[0], building.position[2] - district.center[2]) <= 13);
    }
  }
});
test('accepted first Juz station identity and position remain unchanged; existing Surah worlds stay five', () => {
  assert.deepEqual(implementedJuzBuildings[0].position, [0,0,0]);
  const journey = juzJourney(1)!;
  assert.deepEqual(journey.stations.map(s => s.surahId), [1,2]);
  assert.deepEqual(journey.stations.map(s => s.id), ['TEST_ONLY-juz-1-surah-1','TEST_ONLY-juz-1-surah-2']);
  assert.deepEqual(journey.stations.map(s => s.position), [[-8,0,-3],[8,0,-3]]);
  assert.ok(journey.stations.every(s => !s.content && !s.verseReferences.length && s.contentStatus === 'pending'));
  assert.deepEqual(surahWorldRegistry.map(world => world.surahId), [1,2,3,18,55]);
});
for (const [from,to] of [[2,6],[7,12],[13,18],[19,24],[25,30]]) {
  test(`architectural batch ${from}–${to} has exact registered ranges and bounded non-overlapping Mushaf-order stations`, () => {
    for (let juzId=from;juzId<=to;juzId++) {
      const juz=juzForId(juzId)!,journey=juzJourney(juzId)!;
      assert.ok(journey);
      assert.equal(journey.presentationStatus,'prototype');
      assert.equal(journey.stations.length,juz.ranges.length);
      assert.deepEqual(journey.stations.map(s => s.surahId),juz.ranges.map(range=>range.surahId));
      for (const [index,station] of journey.stations.entries()) {
        const range=juz.ranges[index];
        assert.equal(station.title,surahs[range.surahId-1].name);
        assert.equal(station.order,index);
        assert.equal(station.id,`TEST_ONLY-juz-${juzId}-surah-${range.surahId}`);
        assert.equal(station.journeyId,journey.id);
        assert.equal(station.purpose,`نطاق السورة داخل الجزء: الآيات ${range.fromAyah.toLocaleString('ar')}–${range.toAyah.toLocaleString('ar')}. بيانات فهرسة فقط.`);
        assert.equal(station.contentStatus,'pending');
        assert.equal(station.content,null);
        assert.deepEqual(station.verseReferences,[]);
        assert.deepEqual(station.tafsirReferences,[]);
        assert.ok(station.position.every(value=>Math.abs(value)<=30));
        if(index>0) assert.equal(Math.hypot(station.position[0]-journey.stations[index-1].position[0],station.position[2]-journey.stations[index-1].position[2]),8);
      }
      assert.equal(new Set(journey.stations.map(s=>s.position.join(','))).size,journey.stations.length);
    }
  });
}
test('unknown Juz identifiers cannot manufacture a presentation journey', () => {
  for (const id of [0,31,1.5,NaN,Infinity,-1]) assert.equal(juzJourney(id),undefined);
});
test('return context validates real Juz membership and rejects arbitrary or malformed parameters', () => {
  assert.equal(validatedJuzContext(2, '1'),1);
  assert.equal(validatedJuzContext(2, '3'),3);
  assert.equal(validatedJuzContext(18, '16'),16);
  for (const input of ['01','31','0','1.5','https://evil.test','1&redirect=evil',undefined]) assert.equal(validatedJuzContext(2,input),undefined);
  assert.equal(validatedJuzContext(3,'1'),undefined);
});
