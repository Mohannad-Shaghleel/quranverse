/** Procedural presentation geometry only; no historical or religious meaning. */
export type WorldPoint = [number, number, number];

export function bridgeControlPoint(start: WorldPoint, end: WorldPoint, bend: number): WorldPoint {
  return [(start[0] + end[0]) / 2 + bend, -0.12, (start[2] + end[2]) / 2];
}

/** The entrance's local +Z axis faces the actual quadratic bridge departure. */
export function bridgeEntranceYaw(start: WorldPoint, end: WorldPoint, bend: number): number {
  const control = bridgeControlPoint(start, end, bend);
  const x = control[0] - start[0], z = control[2] - start[2];
  if (Math.hypot(x, z) > 1e-10) return Math.atan2(x, z);
  return Math.atan2(end[0] - start[0], end[2] - start[2]);
}

export function rotateLocalPoint(point: WorldPoint, yaw: number, origin: WorldPoint): WorldPoint {
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  return [origin[0] + point[0] * cos + point[2] * sin, origin[1] + point[1], origin[2] - point[0] * sin + point[2] * cos];
}

/** Conservative box enclosing pavilion, finial and entrance, excluding island. */
export function buildingCorners(origin: WorldPoint, yaw: number, tallDome: boolean): WorldPoint[] {
  return [-1.95, 1.95].flatMap(x => [0, tallDome ? 4.67 : 4.07].flatMap(y => [-2.5, 2.1].map(z =>
    rotateLocalPoint([x, y, z], yaw, origin))));
}
