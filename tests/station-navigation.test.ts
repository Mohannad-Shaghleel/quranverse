import test from 'node:test';
import assert from 'node:assert/strict';
import { orderedStations, stationNeighbor } from '../src/lib/station-navigation.ts';
import { navigationPlacement, intersects, type ProjectedBuilding } from '../src/lib/world-navigation.ts';

test('station navigation follows explicit journey order without mutating source or depending on positions', () => {
  const stations = [{ id: 'last', order: 7, x: -200 }, { id: 'first', order: 0, x: 900 }, { id: 'middle', order: 3, x: 40 }];
  assert.deepEqual(orderedStations(stations).map(station => station.id), ['first', 'middle', 'last']);
  assert.deepEqual(stations.map(station => station.id), ['last', 'first', 'middle']);
  assert.equal(stationNeighbor(stations, 'middle', 'previous')?.id, 'first');
  assert.equal(stationNeighbor(stations.map(station => ({ ...station, x: -station.x })), 'middle', 'next')?.id, 'last');
  assert.equal(stationNeighbor(stations, 'first', 'previous'), null);
  assert.equal(stationNeighbor(stations, 'last', 'next'), null);
  assert.equal(stationNeighbor(stations, 'missing', 'next'), null);
});

test('station arrows clear actual marker bounds and use the reserved dock on a narrow viewport', () => {
  const marker: ProjectedBuilding = { surahId: 4, x: 450, y: 250, bounds: { left: 390, right: 510, top: 200, bottom: 300 } };
  const placement = navigationPlacement([marker], 4, 900, 600);
  assert.equal(placement.docked, false);
  for (const position of [placement.left, placement.right]) assert.equal(intersects({ left: position.x, top: position.y, right: position.x + 44, bottom: position.y + 44 }, marker.bounds, 8), false);
  const phone = navigationPlacement([{ ...marker, x: 180, bounds: { left: 35, right: 310, top: 100, bottom: 300 } }], 4, 360, 430);
  assert.equal(phone.docked, true);
  for (const position of [phone.left, phone.right]) {
    assert.ok(position.y >= 430 - 76 && position.y + 44 <= 430);
    assert.ok(position.x >= 0 && position.x + 44 <= 360);
  }
});
