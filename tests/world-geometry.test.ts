import test from 'node:test';
import assert from 'node:assert/strict';
import { bridgeControlPoint, bridgeEntranceYaw, buildingCorners, rotateLocalPoint } from '../src/lib/world-geometry.ts';
import { worldDestinations } from '../src/lib/world.ts';

test('each entrance faces its curved bridge departure rather than a fixed world axis', () => {
  const hub: [number, number, number] = [0, 0, 6];
  worldDestinations.forEach((destination, index) => {
    const bend = index === 0 ? -2 : 2;
    const yaw = bridgeEntranceYaw(destination.position, hub, bend);
    const control = bridgeControlPoint(destination.position, hub, bend);
    const tangent = [control[0] - destination.position[0], control[2] - destination.position[2]];
    const entrance = rotateLocalPoint([0, 0, 1], yaw, [0, 0, 0]);
    const dot = (entrance[0] * tangent[0] + entrance[2] * tangent[1]) / Math.hypot(...tangent);
    assert.ok(dot > 0.999999, `destination ${destination.surahId} entrance must face bridge`);
  });
});

test('entrance bearing handles cardinal axes, opposite direction and degenerate curve', () => {
  const origin: [number, number, number] = [0, 0, 0];
  assert.equal(bridgeEntranceYaw(origin, [0, 0, 2], 0), 0);
  assert.equal(bridgeEntranceYaw(origin, [2, 0, 0], 0), Math.PI / 2);
  assert.equal(bridgeEntranceYaw(origin, [-2, 0, 0], 0), -Math.PI / 2);
  assert.equal(Math.abs(bridgeEntranceYaw(origin, [0, 0, -2], 0)), Math.PI);
  assert.equal(bridgeEntranceYaw(origin, [2, 0, 0], -1), Math.PI / 2);
  assert.equal(bridgeEntranceYaw(origin, origin, 0), 0);
});

test('projected building bounds use eight transformed pavilion corners and include taller dome', () => {
  const origin: [number, number, number] = [10, 3, 2];
  const corners = buildingCorners(origin, Math.PI / 2, true);
  assert.equal(corners.length, 8);
  assert.equal(new Set(corners.map(point => point.join(','))).size, 8);
  assert.equal(Math.max(...corners.map(point => point[1])), 7.67);
  assert.equal(Math.min(...corners.map(point => point[0])), 7.5);
  assert.equal(Math.max(...corners.map(point => point[0])), 12.1);
  assert.ok(Math.max(...buildingCorners(origin, 0, false).map(point => point[1])) < 7.67);
});
