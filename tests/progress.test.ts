import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyProgress, parseProgress, visitStation } from '../src/lib/learning-progress.ts';
const ids = ['intro', 'themes'];
test('optional progress round trips and deduplicates explicit visits', () => {
  const first = visitStation(emptyProgress('pilot'), 'intro', ids, 3);
  const twice = visitStation(first, 'intro', ids, 3);
  assert.deepEqual(twice.visited, ['intro']);
  assert.deepEqual(twice.visitedSurahs, [3]);
  assert.deepEqual(parseProgress(JSON.stringify(twice), 'pilot', ids), twice);
  assert.equal(visitStation(first, 'unknown', ids, 3), first);
});
test('storage validation rejects corruption, foreign IDs and future versions', () => {
  const p = visitStation(emptyProgress('pilot'), 'intro', ids, 3);
  for (const input of ['broken', 'null', '[]', JSON.stringify({ ...p, version: 99 }), JSON.stringify({ ...p, journeyId: 'other' }), JSON.stringify({ ...p, visited: ['<script>'] }), JSON.stringify({ ...p, currentStationId: 'other' }), JSON.stringify({ ...p, visitedSurahs: [115] }), 'x'.repeat(20_001)]) {
    assert.equal(parseProgress(input, 'pilot', ids), null);
  }
});
test('known version zero has a deterministic version one migration', () => {
  assert.deepEqual(parseProgress(JSON.stringify({ version: 0, journeyId: 'pilot', visitedStationIds: ['intro'], currentStationId: 'intro' }), 'pilot', ids), { version: 1, journeyId: 'pilot', visited: ['intro'], currentStationId: 'intro', visitedSurahs: [] });
});
