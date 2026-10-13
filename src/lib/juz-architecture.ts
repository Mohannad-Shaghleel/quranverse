import { implementedJuzBuildings, juzDistricts } from './juz-exploration.ts';
import { REALM_ENTRANCE, pavilionBoundary, type RealmNode, type RealmConnection, type RealmPoint } from './realm-geometry.ts';

/** Navigation geometry only. Every facade faces its actual district avenue. */
export function juzBuildingEntrance(juzId: number): { position: RealmPoint; yaw: number } | undefined {
  const building = implementedJuzBuildings.find(item => item.juzId === juzId);
  if (!building) return undefined;
  // The accepted first pavilion keeps its original eight-sided platform and south-facing portal.
  if (juzId === 1) return { yaw: 0, position: [0, .43, pavilionBoundary([0, 1])] };
  const district = juzDistricts.find(item => item.id === building.districtId)!;
  const yaw = Math.atan2(district.center[0] - building.position[0], district.center[2] - building.position[2]);
  const visualVariant = building.variant + (building.districtId === 'F' ? 5 : 0);
  const radius = (3.9 + visualVariant % 3 * .35) / 2;
  return { yaw, position: [building.position[0] + Math.sin(yaw) * radius, .43, building.position[2] + Math.cos(yaw) * radius] };
}
export function juzHubConnections(): RealmConnection[] {
  const links: RealmConnection[] = [];
  const link = (from: string, to: string, start: RealmPoint, end: RealmPoint) => {
    links.push({ id: `${from}:${to}`, from, to, start, end, control: [(start[0] + end[0]) / 2, .43, (start[2] + end[2]) / 2] });
  };
  juzDistricts.forEach(district => {
    const center: RealmPoint = [district.center[0], .43, district.center[2]];
    link('courtyard-entry', `district-${district.id}`, REALM_ENTRANCE, center);
    implementedJuzBuildings.filter(building => building.districtId === district.id).forEach(building => link(`district-${district.id}`, building.stationId, center, juzBuildingEntrance(building.juzId)!.position));
  });
  return links;
}

export function juzInteriorEntrance(stations: RealmNode[]): RealmPoint {
  return stations.length ? [stations[0].position[0] - 7.5, 0, stations[0].position[2]] : REALM_ENTRANCE;
}
/** Straight sequential corridors follow the serpentine station order. No closing shortcut crosses rooms. */
export function juzInteriorConnections(stations: RealmNode[]): RealmConnection[] {
  const nodes = [{ id: 'courtyard-entry', position: juzInteriorEntrance(stations) }, ...stations];
  return nodes.slice(0, -1).map((from, index) => {
    const to = nodes[index + 1], dx = to.position[0] - from.position[0], dz = to.position[2] - from.position[2], length = Math.hypot(dx, dz);
    const direction: [number, number] = [dx / length, dz / length];
    const departure = from.id === 'courtyard-entry' ? 0 : pavilionBoundary(direction), arrival = pavilionBoundary([-direction[0], -direction[1]]);
    const start: RealmPoint = [from.position[0] + direction[0] * departure, .43, from.position[2] + direction[1] * departure];
    const end: RealmPoint = [to.position[0] - direction[0] * arrival, .43, to.position[2] - direction[1] * arrival];
    return { id: `${from.id}:${to.id}`, from: from.id, to: to.id, start, end, control: [(start[0] + end[0]) / 2, .43, (start[2] + end[2]) / 2] };
  });
}
