import test from 'node:test';
import assert from 'node:assert/strict';
import { juzRegistry, juzForId, juzsForSurah, surahBelongsToJuz, juzMetadataSource } from '../src/lib/juz-registry.ts';
import { surahs } from '../src/lib/surahs.ts';

test('all30 starts match the verified Tanzil index and retain exact provenance', () => {
  const expected = ['1:1', '2:142', '2:253', '3:93', '4:24', '4:148', '5:82', '6:111', '7:88', '8:41', '9:93', '11:6', '12:53', '15:1', '17:1', '18:75', '21:1', '23:1', '25:21', '27:56', '29:46', '33:31', '36:28', '39:32', '41:47', '46:1', '51:31', '58:1', '67:1', '78:1'];
  assert.deepEqual(juzRegistry.map(juz => `${juz.start.surahId}:${juz.start.ayah}`), expected);
  assert.deepEqual(juzRegistry.map(juz => juz.id), Array.from({ length: 30 }, (_, i) => i + 1));
  assert.equal(juzMetadataSource.sha256, '8867c1d88191472adec9db694b3cd9f135b1a2ef580574d32cf888dcb22c5c7a');
  assert.equal(juzMetadataSource.license, 'cc-by (XML root; version unspecified)');
});

test('inclusive ranges cover all6236 catalog references exactly once without gaps', () => {
  const expected = surahs.flatMap(surah => Array.from({ length: surah.verses }, (_, i) => `${surah.id}:${i + 1}`));
  const actual: string[] = [];
  for (const juz of juzRegistry) {
    const first = juz.ranges[0];
    const last = juz.ranges[juz.ranges.length - 1];
    assert.deepEqual(juz.start, { surahId: first.surahId, ayah: first.fromAyah });
    assert.deepEqual(juz.end, { surahId: last.surahId, ayah: last.toAyah });
    for (const range of juz.ranges) {
      assert.ok(Number.isInteger(range.fromAyah) && Number.isInteger(range.toAyah));
      assert.ok(range.fromAyah >= 1 && range.fromAyah <= range.toAyah);
      assert.ok(range.toAyah <= surahs[range.surahId - 1].verses);
      actual.push(...Array.from({ length: range.toAyah - range.fromAyah + 1 }, (_, i) => `${range.surahId}:${range.fromAyah + i}`));
    }
  }
  assert.equal(expected.length, 6236);
  assert.equal(new Set(actual).size, 6236);
  assert.deepEqual(actual, expected);
});

test('known Surahs span multiple Juz with exact partial-Surah slices', () => {
  assert.deepEqual(juzsForSurah(2).map(juz => juz.id), [1, 2, 3]);
  assert.deepEqual(juzsForSurah(3).map(juz => juz.id), [3, 4]);
  assert.deepEqual(juzsForSurah(18).map(juz => juz.id), [15, 16]);
  assert.deepEqual(juzsForSurah(55).map(juz => juz.id), [27]);
  assert.deepEqual(juzsForSurah(2).flatMap(juz => juz.ranges.filter(range => range.surahId === 2)), [
    { surahId: 2, fromAyah: 1, toAyah: 141 },
    { surahId: 2, fromAyah: 142, toAyah: 252 },
    { surahId: 2, fromAyah: 253, toAyah: 286 },
  ]);
  assert.deepEqual(juzForId(1)?.ranges, [{ surahId: 1, fromAyah: 1, toAyah: 7 }, { surahId: 2, fromAyah: 1, toAyah: 141 }]);
  assert.deepEqual(juzForId(30)?.end, { surahId: 114, ayah: 6 });
});

test('lookups are symmetric for every Juz and all114 Surahs', () => {
  for (const surah of surahs) {
    const memberships = juzsForSurah(surah.id);
    assert.ok(memberships.length >= 1);
    assert.equal(memberships.reduce((n, juz) => {
      const range = juz.ranges.find(value => value.surahId === surah.id)!;
      return n + range.toAyah - range.fromAyah + 1;
    }, 0), surah.verses);
    for (const juz of juzRegistry) {
      assert.equal(surahBelongsToJuz(surah.id, juz.id), memberships.includes(juz));
      assert.equal(juzForId(juz.id), juz);
    }
  }
});

test('invalid IDs never fall back to another Juz or Surah', () => {
  for (const id of [0, -1, 31, NaN, Infinity, 1.1, '1', null, undefined]) {
    assert.equal(juzForId(id as number), undefined);
    assert.equal(surahBelongsToJuz(1, id as number), false);
  }
  for (const id of [0, -1, 115, NaN, Infinity, 1.1, '1', null, undefined]) {
    assert.deepEqual(juzsForSurah(id as number), []);
    assert.equal(surahBelongsToJuz(id as number, 1), false);
  }
  assert.equal(surahBelongsToJuz(3, 1), false);
});
