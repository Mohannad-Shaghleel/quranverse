/** Original procedural presentation geometry; paths encode navigation only. */
export type RealmPoint = [number, number, number];
export type RealmNode = { id: string; position: RealmPoint };
export type RealmConnection = { id: string; from: string; to: string; start: RealmPoint; control: RealmPoint; end: RealmPoint };
export type RealmDoor = { connectionId: string; position: RealmPoint; yaw: number };
export const REALM_ENTRANCE: RealmPoint = [0, 0, 12];
export const PAVILION_RADIUS = 2.8;
// The courtyard entrance arch is taller than the station roofs (6.0 units).
export const REALM_ARCHITECTURE_TOP = 6.1;
export const REALM_CAMERA_FLOOR = REALM_ARCHITECTURE_TOP + 0.7;

function unit(x: number, z: number): [number, number] {
  const length = Math.hypot(x, z);
  return length < 1e-10 ? [0, 1] : [x / length, z / length];
}
/** Radial intersection with the actual eight-sided platform, vertices on local +Z. */
export function pavilionBoundary(direction: [number, number]): number {
  const angle = Math.atan2(direction[0], direction[1]);
  const sector = Math.PI / 4;
  const nearestNormal = Math.round((angle - Math.PI / 8) / sector) * sector + Math.PI / 8;
  return PAVILION_RADIUS * Math.cos(Math.PI / 8) / Math.cos(angle - nearestNormal);
}
export function realmConnections(stations: RealmNode[]): RealmConnection[] {
  if (!stations.length) return [];
  const nodes = [{ id: 'courtyard-entry', position: REALM_ENTRANCE }, ...stations, { id: 'courtyard-entry', position: REALM_ENTRANCE }];
  return nodes.slice(0, -1).map((from, index) => {
    const to = nodes[index + 1];
    const control: RealmPoint = [(from.position[0] + to.position[0]) * 0.43, 0.43, (from.position[2] + to.position[2]) * 0.43];
    const departure = unit(control[0] - from.position[0], control[2] - from.position[2]);
    const arrival = unit(control[0] - to.position[0], control[2] - to.position[2]);
    const a = from.id === 'courtyard-entry' ? 0 : pavilionBoundary(departure);
    const b = to.id === 'courtyard-entry' ? 0 : pavilionBoundary(arrival);
    return { id: `${from.id}:${to.id}`, from: from.id, to: to.id,
      start: [from.position[0] + departure[0] * a, 0.43, from.position[2] + departure[1] * a],
      control, end: [to.position[0] + arrival[0] * b, 0.43, to.position[2] + arrival[1] * b] };
  });
}
export function stationDoors(station: RealmNode, connections: RealmConnection[]): RealmDoor[] {
  return connections.filter(link => link.from === station.id || link.to === station.id).map(link => {
    const endpoint = link.from === station.id ? link.start : link.end;
    const outward = unit(link.control[0] - endpoint[0], link.control[2] - endpoint[2]);
    return { connectionId: link.id, position: [endpoint[0] - station.position[0], 0, endpoint[2] - station.position[2]], yaw: Math.atan2(outward[0], outward[1]) };
  });
}
/** Keep supports outside every 1.9-unit-wide radial entrance passage. */
export function stationColumns(doors: RealmDoor[]): RealmPoint[] {
  return Array.from({ length: 8 }, (_, index): RealmPoint => {
    const angle = index * Math.PI / 4;
    return [Math.sin(angle) * 1.65, 1.55, Math.cos(angle) * 1.65];
  }).filter(point => doors.every(door => {
    const dx = Math.sin(door.yaw), dz = Math.cos(door.yaw);
    return point[0] * dx + point[2] * dz < 0 || Math.abs(point[0] * dz - point[2] * dx) > 0.95;
  }));
}
export function stationCorners(origin: RealmPoint): RealmPoint[] {
  return [-3.05, 3.05].flatMap(x => [0, 4.35].flatMap(y => [-3.05, 3.05].map(z => [origin[0] + x, origin[1] + y, origin[2] + z] as RealmPoint)));
}
/** Camera is always above the tallest architecture, including during orbit/pan/zoom. */
export function clampRealmCamera(position: RealmPoint): RealmPoint {
  return [Math.max(-65, Math.min(65, position[0])), Math.max(REALM_CAMERA_FLOOR, Math.min(75, position[1])), Math.max(-65, Math.min(65, position[2]))];
}
export function realmFocusPosition(position: RealmPoint, target: RealmPoint, nextTarget: RealmPoint): RealmPoint {
  const x = position[0] - target[0], y = Math.max(0.08, position[1] - target[1]), z = position[2] - target[2];
  const length = Math.hypot(x, y, z);
  const distance = Math.max(13, (REALM_CAMERA_FLOOR - nextTarget[1]) * length / y);
  return clampRealmCamera([nextTarget[0] + x / length * distance, nextTarget[1] + y / length * distance, nextTarget[2] + z / length * distance]);
}
/** Explicit lift, horizontal travel, descend; straight-line shortcuts are never used. */
export function realmCameraRoute(from: RealmPoint, destination: RealmPoint): RealmPoint[] {
  const start = clampRealmCamera(from), end = clampRealmCamera(destination);
  const travelHeight = Math.max(start[1], end[1], REALM_ARCHITECTURE_TOP + 3);
  return [[start[0], travelHeight, start[2]], [end[0], travelHeight, end[2]], end];
}
/** Distance to conservative boxes enclosing real rendered geometry, not a synthetic pass flag. */
export function realmCameraClearance(position: RealmPoint, stations: RealmNode[], connections: RealmConnection[]): number {
  const boxes = [ { min: [-3.2, 0, 10.9], max: [3.2, REALM_ARCHITECTURE_TOP, 13.1] },
    ...stations.map(station => ({ min: [station.position[0] - 3.05, 0, station.position[2] - 3.05], max: [station.position[0] + 3.05, 4.35, station.position[2] + 3.05] })),
    ...connections.map(link => ({ min: [Math.min(link.start[0], link.control[0], link.end[0]) - 0.85, 0.37, Math.min(link.start[2], link.control[2], link.end[2]) - 0.85], max: [Math.max(link.start[0], link.control[0], link.end[0]) + 0.85, 0.55, Math.max(link.start[2], link.control[2], link.end[2]) + 0.85] })) ];
  return Math.min(...boxes.map(box => Math.hypot(...position.map((value, axis) => Math.max(box.min[axis] - value, 0, value - box.max[axis])))));
}
