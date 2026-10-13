'use client';

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { type ThreeEvent } from '@react-three/fiber';
import { BoxGeometry, CylinderGeometry, InstancedMesh, MeshStandardMaterial, Object3D, SphereGeometry, TorusGeometry } from 'three';
import { implementedJuzBuildings, juzDistricts } from '@/lib/juz-exploration';
import type { JourneyStation, RealmSceneProps } from '@/lib/discovery-types';
import { REALM_ENTRANCE, stationDoors, stationColumns } from '@/lib/realm-geometry';
import { juzBuildingEntrance, juzInteriorConnections, juzInteriorEntrance } from '@/lib/juz-architecture';

type Point = [number, number, number];
type Shape = 'block' | 'column' | 'disk' | 'dome' | 'arch' | 'ring';
type Surface = 'stone' | 'dark' | 'gold' | 'water' | 'leaf' | 'sand';
type Piece = { shape: Shape; material: Surface; position: Point; scale: Point; rotation?: Point; stationId?: string };
type Family = 'arcade' | 'dome' | 'garden' | 'terrace' | 'gallery';

function useArchitectureResources() {
  const resources = useMemo(() => ({
    geometry: { block: new BoxGeometry(1, 1, 1), column: new CylinderGeometry(1, 1, 1, 8), disk: new CylinderGeometry(1, 1, 1, 8),
      dome: new SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), arch: new TorusGeometry(1, .09, 4, 18, Math.PI), ring: new TorusGeometry(1, .035, 4, 40) },
    material: { stone: new MeshStandardMaterial({ color: '#e1d8b9', roughness: .92 }), dark: new MeshStandardMaterial({ color: '#285b50', roughness: .9 }),
      gold: new MeshStandardMaterial({ color: '#cbb177', metalness: .4, roughness: .5 }), water: new MeshStandardMaterial({ color: '#4a959c', metalness: .3, roughness: .3 }),
      leaf: new MeshStandardMaterial({ color: '#567c54', roughness: 1 }), sand: new MeshStandardMaterial({ color: '#a99a77', roughness: 1 }) },
  }), []);
  useEffect(() => () => { Object.values(resources.geometry).forEach(value => value.dispose()); Object.values(resources.material).forEach(value => value.dispose()); }, [resources]);
  return resources;
}
type Resources = ReturnType<typeof useArchitectureResources>;

/** One draw per shared geometry/material batch, including picking by instance ID. */
function PieceBatch({ pieces, resources, onSelect }: { pieces: Piece[]; resources: Resources; onSelect?: (id: string) => void }) {
  const mesh = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!mesh.current) return;
    const object = new Object3D();
    pieces.forEach((piece, index) => {
      object.position.set(...piece.position); object.scale.set(...piece.scale); object.rotation.set(...(piece.rotation ?? [0, 0, 0])); object.updateMatrix();
      mesh.current!.setMatrixAt(index, object.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true; mesh.current.computeBoundingSphere();
  }, [pieces]);
  const choose = (event: ThreeEvent<MouseEvent>) => {
    const id = event.instanceId === undefined ? undefined : pieces[event.instanceId]?.stationId;
    if (id && onSelect) { event.stopPropagation(); onSelect(id); }
  };
  return <instancedMesh ref={mesh} args={[resources.geometry[pieces[0].shape], resources.material[pieces[0].material], pieces.length]} onClick={choose} />;
}
function Pieces({ pieces, resources, onSelect }: { pieces: Piece[]; resources: Resources; onSelect?: (id: string) => void }) {
  const batches = useMemo(() => {
    const grouped = new Map<string, Piece[]>();
    pieces.forEach(piece => { const key = `${piece.shape}:${piece.material}`, items = grouped.get(key) ?? []; items.push(piece); grouped.set(key, items); });
    return [...grouped.entries()];
  }, [pieces]);
  return <>{batches.map(([key, items]) => <PieceBatch key={key} pieces={items} resources={resources} onSelect={onSelect} />)}</>;
}
function path(pieces: Piece[], from: Point, to: Point, width = 2, material: Surface = 'stone') {
  const dx = to[0] - from[0], dz = to[2] - from[2];
  pieces.push({ shape: 'block', material, position: [(from[0] + to[0]) / 2, -.17, (from[2] + to[2]) / 2], scale: [width, .14, Math.hypot(dx, dz)], rotation: [0, Math.atan2(dx, dz), 0] });
}

/** Five open, genuinely different architectural silhouettes. Variants change scale and roof rhythm.
 * Components are original symbolic architecture, not a historical or Quranic reconstruction.
 */
function buildingPieces(origin: Point, family: Family, variant: number, stationId: string, detailed: boolean, yaw: number): Piece[] {
  const pieces: Piece[] = [], width = 4.4 + variant * .24, depth = 3.9 + (variant % 3) * .35, height = 2.4 + variant * .15;
  const add = (shape: Shape, material: Surface, position: Point, scale: Point, rotation: Point = [0, 0, 0]) => {
    const [x, y, z] = position;
    pieces.push({ shape, material, position: [origin[0] + x * Math.cos(yaw) + z * Math.sin(yaw), origin[1] + y, origin[2] - x * Math.sin(yaw) + z * Math.cos(yaw)], scale, rotation: [rotation[0], rotation[1] + yaw, rotation[2]], stationId });
  };
  add('block', 'sand', [0, .04, 0], [width + 1, .35, depth + 1]);
  add('block', 'dark', [0, .24, 0], [width, .12, depth]);
  if (family === 'arcade') {
    // A courtyard enclosed by two open arcades rather than a solid box.
    [-1, 1].forEach(side => {
      add('block', 'stone', [side * width / 2, height, 0], [.55, .3, depth]);
      (detailed ? [-1, 0, 1] : [-1, 1]).forEach(index => add('column', 'stone', [side * width / 2, height / 2, index * depth * .37], [.13, height, .13]));
      if (detailed) [-.2, .2].forEach(z => add('arch', 'gold', [side * width / 2, 1.6, z * depth], [.85, .7, .8], [0, Math.PI / 2, 0]));
    });
    add('block', 'gold', [0, .32, -.4], [1.3, .04, depth - .6]);
    if (variant >= 5) {
      // The final district uses taller paired courts with transverse roof ribbons, not district A copies.
      [-1, 1].forEach(side => {
        add('block', 'dark', [0, height + .45, side * depth * .28], [width + .3, .24, .7]);
        if (detailed) add('arch', 'gold', [0, height * .64, side * depth * .28], [width * .38, 1.1, .8]);
      });
    }
  } else if (family === 'dome') {
    [-1, 1].forEach(x => [-1, 1].forEach(z => add('column', 'stone', [x * width * .4, height / 2, z * depth * .4], [.16, height, .16])));
    add('block', 'stone', [0, height, 0], [width, .3, depth]);
    add('dome', 'gold', [0, height + .16, 0], [width * .41, .9 + variant * .08, depth * .41]);
    if (detailed) [-1, 1].forEach(side => add('dome', 'dark', [side * width * .38, height + .15, 0], [.4, .45, .4]));
  } else if (family === 'garden') {
    add('disk', 'water', [0, .34, .2], [width * .37, .06, depth * .34]);
    [-1, 1].forEach(side => {
      add('column', 'stone', [side * width * .4, height / 2, -.7], [.16, height, .16]);
      add('block', 'leaf', [side * width * .4, .65, depth * .35], [.7, .7, .7]);
    });
    add('block', 'stone', [0, height, -.7], [width, .28, depth * .65]);
    add('dome', 'dark', [0, height + .15, -.7], [1.05, .55, 1.1]);
    if (detailed) add('ring', 'gold', [0, .39, .2], [width * .3, depth * .28, 1], [-Math.PI / 2, 0, 0]);
  } else if (family === 'terrace') {
    // Broad stairs climb away from the clear front entrance.
    [0, 1, 2].forEach(level => add('block', level === 1 ? 'stone' : 'dark', [0, .5 + level * .65, -level * .6], [width - level * 1.1, .8, depth - level * .7]));
    add('arch', 'gold', [0, 2.8, -.8], [1.1, .85, .8]);
    if (detailed) [-1, 1].forEach(side => add('column', 'stone', [side * 1.1, 2.1, -.8], [.12, 1.4, .12]));
  } else {
    [-1, 1].forEach(side => {
      add('block', 'stone', [side * width * .43, height / 2, 0], [.35, height, depth]);
      add('block', 'gold', [side * width * .43, height, 0], [.5, .16, depth + .15]);
    });
    (detailed ? [-1, 0, 1] : [-1, 1]).forEach(z => add('arch', 'gold', [0, height * .8, z * depth * .33], [width * .39, 1.2, .8]));
    add('block', 'stone', [0, height + .4, -depth * .33], [width, .24, .7]);
  }
  // All portals face the actual avenue, with a clear open threshold.
  add('arch', 'gold', [0, 1.45, depth / 2], [.8, .7, .75]);
  [-.8, .8].forEach(x => add('column', 'gold', [x, .8, depth / 2], [.07, 1.3, .07]));
  return pieces;
}

export function JuzHubArchitecture({ selectedId, quality, onSelect }: Pick<RealmSceneProps, 'selectedId' | 'quality' | 'onSelect'>) {
  const resources = useArchitectureResources();
  const selected = implementedJuzBuildings.find(building => building.stationId === selectedId) ?? implementedJuzBuildings[0];
  const pieces = useMemo(() => {
    const items: Piece[] = [];
    // Continuous ground connects the districts to the existing mosque, with wide radial avenues.
    juzDistricts.forEach(district => {
      const center = district.center as Point;
      const plaza: Surface = district.id === 'C' ? 'leaf' : district.id === 'F' ? 'stone' : district.id === 'B' || district.id === 'E' ? 'dark' : 'sand';
      if (district.id !== 'A') {
        items.push({ shape: 'block', material: 'dark', position: [center[0], -.9, center[2]], scale: [32, 1, 28] });
        items.push({ shape: 'block', material: 'stone', position: [center[0], -.35, center[2]], scale: [31.6, .15, 27.6] });
        items.push({ shape: 'block', material: plaza, position: [center[0], -.23, center[2]], scale: [31, .08, 27] });
      }
      if (district.id !== 'A') {
        items.push({ shape: district.id === 'E' ? 'block' : 'disk', material: district.id === 'C' ? 'water' : 'gold', position: [center[0], -.15, center[2]], scale: [3.1, .035, 3.1], rotation: [0, district.id === 'E' ? Math.PI / 4 : 0, 0] });
        if (district.id === 'D' || district.id === 'F') [-1, 1].forEach(side => items.push({ shape: 'block', material: 'gold', position: [center[0] + side * 13.6, -.15, center[2]], scale: [.13, .035, 24] }));
      }
      path(items, REALM_ENTRANCE, center, 3.6);
      implementedJuzBuildings.filter(building => building.districtId === district.id).forEach(building => {
        if (building.juzId === 1) { path(items, center, juzBuildingEntrance(1)!.position); return; }
        const position = building.position as Point;
        const entrance = juzBuildingEntrance(building.juzId)!;
        const yaw = entrance.yaw;
        // Stop each path at its doorway, instead of running through the building centre.
        path(items, center, entrance.position, 1.7);
        items.push(...buildingPieces(position, building.family, building.variant + (building.districtId === 'F' ? 5 : 0), building.stationId, building.districtId === selected.districtId && quality !== 'low', yaw));
      });
    });
    return items;
  }, [selected.districtId, quality]);
  return <group dispose={null}><Pieces pieces={pieces} resources={resources} onSelect={onSelect} />
    {selected.juzId !== 1 && <mesh geometry={resources.geometry.ring} material={resources.material.gold} position={[selected.position[0], .45, selected.position[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={3.5} />}
  </group>;
}

export function JuzInteriorArchitecture({ juzId, stations, quality }: { juzId: number; stations: JourneyStation[]; quality: RealmSceneProps['quality'] }) {
  const resources = useArchitectureResources();
  const pieces = useMemo(() => {
    const items: Piece[] = [];
    const family = implementedJuzBuildings.find(building => building.juzId === juzId)!.family;
    const entry = juzInteriorEntrance(stations);
    const extentX = Math.max(16, Math.abs(entry[0]) + 3, ...stations.map(station => Math.abs(station.position[0]) + 5));
    const extentZ = Math.max(17, ...stations.map(station => Math.abs(station.position[2]) + 5));
    items.push({ shape: 'block', material: family === 'garden' ? 'leaf' : 'dark', position: [0, -.5, 0], scale: [extentX * 2 + 5, .7, extentZ * 2 + 5] });
    items.push({ shape: 'block', material: 'stone', position: [0, -.1, 0], scale: [extentX * 2, .12, extentZ * 2] });
    // Open roofs and wide central sightlines keep the existing guided camera collision-safe.
    [-1, 1].forEach(side => {
      const count = quality === 'low' ? 4 : 7;
      for (let i = 0; i < count; i++) {
        const z = -extentZ + 2 + i * (extentZ * 2 - 4) / (count - 1);
        items.push({ shape: 'column', material: 'dark', position: [side * (extentX - 1), 2, z], scale: [.26, 4, .26] });
        if (family === 'arcade' || family === 'gallery') items.push({ shape: 'arch', material: 'gold', position: [side * (extentX - 1), 3.6, z], scale: [1.8, 1.1, 1], rotation: [0, Math.PI / 2, 0] });
        if (family === 'garden') items.push({ shape: 'dome', material: 'leaf', position: [side * (extentX - 1), 3.4, z], scale: [1.3, 1.4, 1.3] });
      }
      items.push({ shape: 'block', material: 'gold', position: [side * (extentX - 1), 4.1, 0], scale: [.35, .2, extentZ * 2] });
    });
    if (family === 'dome') [-1, 1].forEach(side => items.push({ shape: 'dome', material: 'gold', position: [side * (extentX - 3), 3.9, -extentZ + 4], scale: [2.4, 1.5, 2.4] }));
    if (family === 'garden') [-1, 1].forEach(side => items.push({ shape: 'block', material: 'water', position: [side * (extentX - 3), .01, 0], scale: [1.7, .06, extentZ * 1.5] }));
    if (family === 'terrace') [0, 1, 2].forEach(level => items.push({ shape: 'block', material: level === 1 ? 'sand' : 'dark', position: [0, .3 + level * .6, -extentZ + 1 - level * .55], scale: [extentX * 1.4 - level * 3, .8, 2.2] }));
    items.push({ shape: 'arch', material: 'gold', position: [entry[0], 3.1, entry[2]], scale: [2.3, 1.5, 1], rotation: [0, Math.PI / 2, 0] });
    [-2.3, 2.3].forEach(z => items.push({ shape: 'column', material: 'dark', position: [entry[0], 1.7, entry[2] + z], scale: [.2, 3.4, .2] }));
    return items;
  }, [juzId, stations, quality]);
  return <group dispose={null}><Pieces pieces={pieces} resources={resources} /></group>;
}

/** At most one detailed station is rendered. Others share batched roofs, columns and aligned portals. */
export function JuzStationArchitecture({ stations, selectedId, onSelect }: Pick<RealmSceneProps, 'stations' | 'selectedId' | 'onSelect'>) {
  const resources = useArchitectureResources();
  const pieces = useMemo(() => {
    const items: Piece[] = [], links = juzInteriorConnections(stations);
    stations.filter(station => station.id !== selectedId).forEach(station => {
      const [x, , z] = station.position, stationId = station.id;
      items.push({ shape: 'disk', material: 'dark', position: [x, .25, z], scale: [2.8, .3, 2.8], stationId });
      items.push({ shape: 'disk', material: 'gold', position: [x, .42, z], scale: [2.65, .05, 2.65], stationId });
      items.push({ shape: station.order % 2 ? 'disk' : 'dome', material: station.order % 3 ? 'stone' : 'sand', position: [x, 2.8, z], scale: [1.65, station.order % 2 ? .25 : .7, 1.65], stationId });
      // Columns stay outside real incoming/outgoing doorway directions.
      const doors = stationDoors(station, links);
      stationColumns(doors).forEach(column => items.push({ shape: 'column', material: 'stone', position: [x + column[0], 1.5, z + column[2]], scale: [.1, 2.4, .1], stationId }));
      doors.forEach(door => {
        items.push({ shape: 'arch', material: 'gold', position: [x + door.position[0], 1.65, z + door.position[2]], scale: [.92, .85, .75], rotation: [0, door.yaw, 0], stationId });
      });
    });
    return items;
  }, [stations, selectedId]);
  return <group dispose={null}><Pieces pieces={pieces} resources={resources} onSelect={onSelect} /></group>;
}
