"use client";
import {useI18n} from '@/components/i18n';
import { placeProjectedLabel } from '@/lib/projected-labels';

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentRef, type RefObject } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import {
  BoxGeometry, CylinderGeometry, InstancedMesh, Mesh, MeshStandardMaterial, Object3D,
  PlaneGeometry, QuadraticBezierCurve3, SphereGeometry, TorusGeometry, Vector3,
} from "three";
import type { JourneyStation, RealmSceneProps } from "@/lib/discovery-types";
import type { ProjectedBuilding } from "@/lib/world-navigation";
import { PrototypeScenery } from './prototype-scenery';
import { ArchitecturalPilot, JuzArtEnvironment } from './architectural-pilot';
import { JuzHubArchitecture, JuzInteriorArchitecture, JuzStationArchitecture } from './juz-architecture';
import { implementedJuzBuildings, juzDistricts } from '@/lib/juz-exploration';
import { JUZ_ART_ROLLOUT } from '@/lib/juz-art-environments';
import { juzHubConnections, juzInteriorConnections } from '@/lib/juz-architecture';
import { REALM_ENTRANCE, REALM_CAMERA_FLOOR, realmConnections, stationDoors, stationColumns, stationCorners, clampRealmCamera, realmFocusPosition, realmCameraRoute, realmCameraClearance, type RealmConnection, type RealmDoor, type RealmPoint } from "@/lib/realm-geometry";

const HOME_POSITION = new Vector3(25, 30, 37);
const HOME_TARGET = new Vector3(0, 0, -1);
const ENTRANCE = REALM_ENTRANCE;

/** Procedural symbolic architecture. No historical place or religious meaning is implied. */
function useRealmResources(environment?: RealmSceneProps['prototypeEnvironment']) {
  const resources = useMemo(() => ({
    geometries: {
      block: new BoxGeometry(1, 1, 1),
      octagon: new CylinderGeometry(1, 1, 1, 8),
      column: new CylinderGeometry(1, 1, 1, 10),
      cone: new CylinderGeometry(0, 1, 1, 8),
      ring: new TorusGeometry(1, 0.025, 5, 48),
      arch: new TorusGeometry(1, 0.1, 6, 24, Math.PI),
      dome: new SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      sphere: new SphereGeometry(1, 10, 6),
      ground: new PlaneGeometry(210, 210),
    },
    materials: {
      stone: new MeshStandardMaterial({ color: environment === 'cave' ? '#786449' : "#38695b", roughness: 0.92 }),
      pale: new MeshStandardMaterial({ color: environment === 'cave' ? '#d6bf93' : "#d0cfb8", roughness: 0.85 }),
      dark: new MeshStandardMaterial({ color: environment === 'cave' ? '#2d373b' : "#173942", roughness: 0.86 }),
      edge: new MeshStandardMaterial({ color: environment === 'cave' ? '#544e47' : "#284b51", roughness: 0.84 }),
      gold: new MeshStandardMaterial({ color: "#c6a361", roughness: 0.43, metalness: 0.6 }),
      glow: new MeshStandardMaterial({ color: "#f0dbac", emissive: "#cda76c", emissiveIntensity: 0.55 }),
      teal: new MeshStandardMaterial({ color: "#88cec2", roughness: 0.5, metalness: 0.3 }),
      water: new MeshStandardMaterial({ color: "#0b3c48", roughness: 0.26, metalness: 0.45 }),
      ground: new MeshStandardMaterial({ color: "#071c26", roughness: 0.65, metalness: 0.2 }),
      foliage: new MeshStandardMaterial({ color: "#466e55", roughness: 1 }),
      jade: new MeshStandardMaterial({ color: "#78b5a2", roughness: 0.55, metalness: 0.2 }),
      blue: new MeshStandardMaterial({ color: "#89b7d1", roughness: 0.55, metalness: 0.2 }),
      violet: new MeshStandardMaterial({ color: "#afa2ca", roughness: 0.55, metalness: 0.2 }),
      sand: new MeshStandardMaterial({ color: "#ceb88d", roughness: 0.65, metalness: 0.15 }),
      coral: new MeshStandardMaterial({ color: "#c89787", roughness: 0.6, metalness: 0.15 }),
    },
  }), [environment]);
  useEffect(() => () => {
    Object.values(resources.geometries).forEach((geometry) => geometry.dispose());
    Object.values(resources.materials).forEach((material) => material.dispose());
  }, [resources]);
  return resources;
}
type Resources = ReturnType<typeof useRealmResources>;

/** Repeated columns and path details use a single draw per batch. */
function Instances({ geometry, material, transforms }: {
  geometry: BoxGeometry | CylinderGeometry | SphereGeometry;
  material: MeshStandardMaterial;
  transforms: { position: [number, number, number]; scale: [number, number, number]; rotation?: number }[];
}) {
  const mesh = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!mesh.current) return;
    const dummy = new Object3D();
    transforms.forEach((item, index) => {
      dummy.position.set(...item.position);
      dummy.scale.set(...item.scale);
      dummy.rotation.set(0, item.rotation ?? 0, 0);
      dummy.updateMatrix();
      mesh.current!.setMatrixAt(index, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, [transforms]);
  return <instancedMesh ref={mesh} args={[geometry, material, transforms.length]} />;
}

function Walkway({ connection, resources }: { connection: RealmConnection; resources: Resources }) {
  const curve = useMemo(() => new QuadraticBezierCurve3(new Vector3(...connection.start), new Vector3(...connection.control), new Vector3(...connection.end)), [connection]);
  const transforms = useMemo(() => {
    const count = Math.max(2, Math.ceil(curve.getLength() * 2));
    return Array.from({ length: count }, (_, index) => {
      const t = index / (count - 1), point = curve.getPoint(t), tangent = curve.getTangent(t);
      return { position: point.toArray() as RealmPoint, scale: [1.5, 0.055, 0.55] as RealmPoint, rotation: Math.atan2(tangent.x, tangent.z) };
    });
  }, [curve]);
  return <Instances geometry={resources.geometries.block} material={resources.materials.pale} transforms={transforms} />;
}

function StationPavilion({ station, selected, reducedMotion, resources, doors, onSelect, monumental = false }: {
  monumental?: boolean; station: JourneyStation; selected: boolean; reducedMotion: boolean; resources: Resources; doors: RealmDoor[]; onSelect: (id: string) => void;
}) {
  const { geometries: g, materials: m } = resources;
  const [hovered, setHovered] = useState(false);
  const ring = useRef<Mesh>(null);
  const pulse = useRef(0);
  const invalidate = useThree(state => state.invalidate);
  useEffect(() => {
    pulse.current = selected && !reducedMotion ? 0.46 : 0;
    ring.current?.scale.setScalar(2.2);
    invalidate();
  }, [selected, reducedMotion, invalidate]);
  useFrame((_, delta) => {
    if (pulse.current <= 0 || !ring.current) return;
    pulse.current = Math.max(0, pulse.current - delta);
    ring.current.scale.setScalar(2.2 + Math.sin((1 - pulse.current / 0.46) * Math.PI) * 0.16);
    if (pulse.current > 0) invalidate();
  });
  const active = selected || hovered;
  const accent = [m.jade, m.blue, m.violet, m.sand, m.coral][station.order % 5];
  const columns = useMemo(() => stationColumns(doors).map(position => ({ position, scale: [0.105, 2.25, 0.105] as RealmPoint })), [doors]);
  const capitals = useMemo(() => columns.map(column => ({ position: [column.position[0], 2.7, column.position[2]] as RealmPoint, scale: [0.21, 0.14, 0.21] as RealmPoint })), [columns]);
  const choose = (event: ThreeEvent<MouseEvent>) => { event.stopPropagation(); onSelect(station.id); };
  return <group position={station.position} onClick={choose}
    onPointerOver={(event) => { event.stopPropagation(); setHovered(true); }} onPointerOut={() => setHovered(false)}>
    <mesh geometry={g.octagon} material={m.edge} position={[0, 0.18, 0]} scale={[2.8, 0.3, 2.8]} />
    <mesh geometry={g.octagon} material={m.stone} position={[0, 0.36, 0]} scale={[2.65, 0.07, 2.65]} />
    <mesh geometry={g.octagon} material={m.dark} position={[0, 0.41, 0]} scale={[2.45, 0.05, 2.45]} />
    <mesh ref={ring} geometry={g.ring} material={active ? m.glow : accent} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.46, 0]} scale={2.2} />
    <Instances geometry={g.column} material={m.pale} transforms={columns} />
    <Instances geometry={g.octagon} material={m.gold} transforms={capitals} />
    <mesh geometry={g.octagon} material={m.stone} position={[0, 2.72, 0]} scale={[1.85, 0.22, 1.85]} />
    <mesh geometry={g.octagon} material={m.gold} position={[0, 2.87, 0]} scale={[1.89, 0.05, 1.89]} />
    {monumental ? <>
      <mesh geometry={g.block} material={m.pale} position={[0,3.05,0]} scale={[4.3,.28,4.3]} />
      <mesh geometry={g.block} material={m.gold} position={[0,3.22,0]} scale={[4.4,.06,4.4]} />
      <mesh geometry={g.dome} material={active?m.gold:accent} position={[0,3.25,0]} scale={[1.1,.8,1.1]} />
      {[-1,1].flatMap(x=>[-1,1].map(z=><group key={`${x}-${z}`} position={[x*1.9,0,z*1.9]}><mesh geometry={g.column} material={m.pale} position={[0,2.8,0]} scale={[.18,1.8,.18]}/><mesh geometry={g.dome} material={m.gold} position={[0,3.7,0]} scale={[.3,.35,.3]}/></group>))}
    </> : <>
    <mesh geometry={station.order === 4 ? g.octagon : station.order % 3 === 1 ? g.cone : g.dome} material={active ? m.gold : accent} position={[0, station.order === 4 ? 3.13 : 2.92, 0]}
      scale={[1.65, station.order === 4 ? 0.42 : station.order % 3 === 1 ? 1.55 : station.order % 3 === 2 ? 1.1 : 0.7, 1.65]} />
    {station.order === 4 && <mesh geometry={g.cone} material={active ? m.gold : accent} position={[0, 3.62, 0]} scale={[1.3, 0.55, 1.3]} />}
    {station.order % 3 === 2 && <mesh geometry={g.ring} material={accent} position={[0, 3.35, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={1.25} />}
    </>}
    <mesh geometry={g.sphere} material={active ? m.glow : accent} position={[0, 4.16, 0]} scale={0.085} />
    {/* Each real bridge gets its own outward-facing open portal; the centre stays unobstructed. */}
    {doors.map(door => <group key={door.connectionId} position={door.position} rotation={[0, door.yaw, 0]}>
      <mesh geometry={g.arch} material={active ? m.glow : accent} position={[0, 1.65, 0]} scale={[0.92, 0.85, 0.75]} />
      {[-0.92, 0.92].map(x => <mesh key={x} geometry={g.column} material={accent} position={[x, 1.02, 0]} scale={[0.075, 1.25, 0.075]} />)}
    </group>)}

  </group>;
}

function Courtyard({ resources, quality }: { resources: Resources; quality: RealmSceneProps['quality'] }) {
  const { geometries: g, materials: m } = resources;
  const lanterns = useMemo(() => Array.from({ length: quality === 'low' ? 12 : 20 }, (_, index) => {
    const angle = index * Math.PI * 2 / (quality === 'low' ? 12 : 20);
    return { position: [Math.sin(angle) * 18, 0.8, Math.cos(angle) * 16 - 1] as [number, number, number], scale: [0.09, 1.2, 0.09] as [number, number, number] };
  }), [quality]);
  const lights = useMemo(() => lanterns.map((item) => ({
    position: [item.position[0], 1.5, item.position[2]] as [number, number, number], scale: [0.16, 0.2, 0.16] as [number, number, number],
  })), [lanterns]);
  const plants = useMemo(() => [-1, 1].flatMap((side) => [0, 1, 2, 3].map((index) => ({
    position: [side * (5.5 + index * 0.8), 0.72, 5 + index * 1.8] as [number, number, number], scale: [0.45, 0.6, 0.45] as [number, number, number],
  }))), []);
  return <group>
    <mesh geometry={g.ground} material={m.ground} rotation={[-Math.PI / 2, 0, 0]} position={[0, -4, 0]} />
    <mesh geometry={g.octagon} material={m.dark} position={[0, -1.35, -1]} scale={[20, 2, 18]} />
    <mesh geometry={g.octagon} material={m.edge} position={[0, -0.3, -1]} scale={[20.3, 0.35, 18.3]} />
    <mesh geometry={g.octagon} material={m.gold} position={[0, -0.1, -1]} scale={[20.35, 0.035, 18.35]} />
    <mesh geometry={g.octagon} material={m.dark} position={[0, 0, -1]} scale={[20, 0.15, 18]} />
    <mesh geometry={g.octagon} material={m.stone} position={[0, 0.1, -1]} scale={[19.6, 0.08, 17.6]} />
    {/* A shared reflecting garden anchors the whole realm. */}
    <mesh geometry={g.octagon} material={m.gold} position={[0, 0.19, 1.2]} scale={[4.1, 0.12, 4.1]} />
    <mesh geometry={g.octagon} material={m.dark} position={[0, 0.28, 1.2]} scale={[3.9, 0.09, 3.9]} />
    <mesh geometry={g.octagon} material={m.water} position={[0, 0.34, 1.2]} scale={[3.6, 0.025, 3.6]} />
    {[0, Math.PI / 4].map((rotation) => <mesh key={rotation} geometry={g.block} material={m.gold} position={[0, 0.39, 1.2]} rotation={[0, rotation, 0]} scale={[1.7, 0.04, 1.7]} />)}
    <mesh geometry={g.octagon} material={m.dark} position={[0, 0.57, 1.2]} scale={[0.7, 0.35, 0.7]} />
    <mesh geometry={g.ring} material={m.gold} position={[0, 1.65, 1.2]} rotation={[0, 0, Math.PI / 8]} scale={0.72} />
    <mesh geometry={g.ring} material={m.teal} position={[0, 1.65, 1.2]} rotation={[0, Math.PI / 2, -Math.PI / 8]} scale={0.72} />
    <mesh geometry={g.sphere} material={m.glow} position={[0, 1.65, 1.2]} scale={0.16} />
    <Instances geometry={g.column} material={m.gold} transforms={lanterns} />
    <Instances geometry={g.octagon} material={m.glow} transforms={lights} />
    <Instances geometry={g.sphere} material={m.foliage} transforms={plants} />
    <group position={ENTRANCE}>
      {[-2.25, 2.25].map((x) => <group key={x}>
        <mesh geometry={g.octagon} material={m.dark} position={[x, 0.5, 0]} scale={[0.6, 0.75, 0.6]} />
        <mesh geometry={g.octagon} material={m.pale} position={[x, 2.4, 0]} scale={[0.25, 3.6, 0.25]} />
        <mesh geometry={g.octagon} material={m.gold} position={[x, 4.2, 0]} scale={[0.42, 0.2, 0.42]} />
      </group>)}
      <mesh geometry={g.arch} material={m.gold} position={[0, 4.2, 0]} scale={[2.25, 1.7, 1.2]} />
      <mesh geometry={g.block} material={m.dark} position={[0, 0.2, 0]} scale={[6.2, 0.18, 2]} />
      <mesh geometry={g.block} material={m.gold} position={[0, 0.31, 0]} scale={[5.8, 0.035, 1.7]} />
    </group>
    {[24, 31].map((radius) => <mesh key={radius} geometry={g.ring} material={m.edge} position={[0, -3.8, -1]} rotation={[-Math.PI / 2, 0, 0]} scale={radius} />)}
  </group>;
}

type InternalProps = RealmSceneProps & { labelsRef: RefObject<HTMLDivElement | null> };

function CameraRig({ stations, selectedId, command, reducedMotion, onReady, onError, onProjection, labelsRef, juzArchitecture,localeCamera }: InternalProps) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const { camera, gl, invalidate, size } = useThree();
  const transition = useRef<{ points: Vector3[]; phase: number; fromPosition: Vector3; fromTarget: Vector3; target: Vector3; elapsed: number; durations: number[] } | null>(null);
  const hub = juzArchitecture?.kind === 'hub';
  const homePosition = useMemo(() => hub ? new Vector3(86, 110, 105) : juzArchitecture?.kind === 'interior' && stations.length > 10 ? new Vector3(43, 59, 64) : HOME_POSITION, [hub, juzArchitecture?.kind, stations.length]);
  const newJuz = juzArchitecture?.kind === 'interior' && juzArchitecture.juzId !== 1;
  const connections = useMemo(() => hub ? juzHubConnections() : newJuz ? juzInteriorConnections(stations) : realmConnections(stations), [hub, newJuz, stations]);
  const clampCamera = (point: RealmPoint): RealmPoint => hub ? [Math.max(-115, Math.min(115, point[0])), Math.max(REALM_CAMERA_FLOOR, Math.min(135, point[1])), Math.max(-115, Math.min(115, point[2]))] : clampRealmCamera(point);
  const targetLimit = hub ? 75 : 30;
  const doors = useMemo(() => stations.map(station => ({ stationId: station.id, doors: stationDoors(station, connections) })), [stations, connections]);
  const minimumClearance = useRef(Infinity);
  const ready = useRef(false);
  const frameCount = useRef(0);
  const callback = useRef({ onReady, onError, onProjection });
  const raf = useRef(0);
  callback.current = { onReady, onError, onProjection };
  useEffect(() => {
    const canvas = gl.domElement;

    const lost = (event: Event) => { event.preventDefault(); callback.current.onError(); };
    canvas.addEventListener('webglcontextlost', lost);
    return () => { canvas.removeEventListener('webglcontextlost', lost); cancelAnimationFrame(raf.current); };
  }, [gl]);
  useEffect(() => {
    const orbit = controls.current;
    if (!orbit || command.seq === 0) return;
    const position = camera.position.clone();
    const target = orbit.target.clone();
    const offset = position.clone().sub(target);
    switch (command.kind) {
      case 'reset': position.copy(homePosition); target.copy(HOME_TARGET); break;
      case 'district': {
        if (!hub) break;
        const building = implementedJuzBuildings.find(item => item.stationId === selectedId);
        const district = juzDistricts.find(item => item.id === building?.districtId);
        if (!district) return;
        const bearing = position.clone().sub(target).normalize();
        target.set(district.center[0], 1.3, district.center[2]);
        position.copy(target).add(bearing.multiplyScalar(43));
        break;
      }
      case 'focus': {
        const station = stations.find((item) => item.id === selectedId);
        if (!station) return;
        const nextTarget: RealmPoint = [station.position[0], 1.3, station.position[2]];
        if (hub) {
          const bearing = position.clone().sub(target).normalize();
          position.set(...nextTarget).add(bearing.multiplyScalar(17));
        } else position.set(...realmFocusPosition(position.toArray(), target.toArray(), nextTarget));
        target.set(...nextTarget);
        break;
      }
      case 'zoomIn': position.copy(target).add(offset.multiplyScalar(Math.max(7 / offset.length(), 0.8))); break;
      case 'zoomOut': position.copy(target).add(offset.multiplyScalar(Math.min((hub ? 180 : newJuz ? 100 : 70) / offset.length(), 1.25))); break;
      default: {
        const right = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0).setY(0).normalize();
        const forward = new Vector3().crossVectors(new Vector3(0, 1, 0), right).normalize();
        const delta = command.kind === 'left' ? right.multiplyScalar(-2) : command.kind === 'right' ? right.multiplyScalar(2) : command.kind === 'up' ? forward.multiplyScalar(-2) : forward.multiplyScalar(2);
        position.add(delta); target.add(delta);
      }
    }
    position.set(...clampCamera(position.toArray()));
    target.set(Math.max(-targetLimit, Math.min(targetLimit, target.x)), Math.max(0.5, Math.min(2.2, target.y)), Math.max(-targetLimit, Math.min(targetLimit, target.z)));
    if (reducedMotion) {
      camera.position.copy(position); orbit.target.copy(target); orbit.update(); transition.current = null;
    } else {
      const travelHeight = Math.max(camera.position.y, position.y, 9.1);
      const points = (hub ? [[camera.position.x, travelHeight, camera.position.z], [position.x, travelHeight, position.z], position.toArray()] : realmCameraRoute(camera.position.toArray(), position.toArray())).map(point => new Vector3(...point));
      const distances = points.map((point, index) => point.distanceTo(index === 0 ? camera.position : points[index - 1]));
      // Every new command starts at the actual current pose and replaces the old flight.
      // Retain the existing lift/travel/approach route instead of cutting across architecture.
      transition.current = { points, phase: 0, fromPosition: camera.position.clone(), fromTarget: orbit.target.clone(), target, elapsed: 0,
        durations: distances.map(distance => Math.min(0.72, Math.max(0.16, distance / 35))) };
    }
    invalidate();
  }, [camera, command, invalidate, reducedMotion, selectedId, stations]);

  useFrame((state, delta) => {
    const orbit = controls.current;
    if (transition.current && orbit) {
      const flight = transition.current;
      flight.elapsed += Math.min(delta, 0.05);
      const progress = Math.min(1, flight.elapsed / flight.durations[flight.phase]);
      const eased = progress * progress * (3 - 2 * progress);
      camera.position.lerpVectors(flight.fromPosition, flight.points[flight.phase], eased);
      // Lift first, travel above all roofs, then approach the station from the current bearing.
      orbit.target.lerpVectors(flight.fromTarget, flight.phase === 0 ? flight.fromTarget : flight.target, eased);
      if (progress === 1) {
        camera.position.copy(flight.points[flight.phase]);
        if (flight.phase === 2) { orbit.target.copy(flight.target); transition.current = null; }
        else { flight.phase += 1; flight.elapsed = 0; flight.fromPosition.copy(camera.position); flight.fromTarget.copy(orbit.target); }
      }
      if (transition.current) invalidate();
      orbit.update();
    }
    // OrbitControls also changes the actual camera via pointer, wheel and touch input.
    // Clamp before the real draw so no interaction can render from inside architecture.
    const safe = clampCamera(camera.position.toArray());
    camera.position.set(...safe);
    if (orbit) {
      orbit.target.set(Math.max(-targetLimit, Math.min(targetLimit, orbit.target.x)), Math.max(0.5, Math.min(2.2, orbit.target.y)), Math.max(-targetLimit, Math.min(targetLimit, orbit.target.z)));
      camera.lookAt(orbit.target);
    }
    camera.updateMatrixWorld();
    if (gl.getContext().isContextLost()) return;
    gl.render(state.scene, camera);
    const canvas = gl.domElement;
    frameCount.current += 1;
    canvas.dataset.frames = String(frameCount.current);
    canvas.dataset.cameraPosition = JSON.stringify(camera.position.toArray());
    canvas.dataset.cameraTarget = JSON.stringify(orbit?.target.toArray() ?? HOME_TARGET.toArray());
    canvas.dataset.cameraTransition = transition.current ? 'active' : 'idle';
    canvas.dataset.commandSeq = String(command.seq);
    canvas.dataset.drawCalls = String(gl.info.render.calls);
    canvas.dataset.triangles = String(gl.info.render.triangles);
    const clearance = realmCameraClearance(camera.position.toArray(), stations, connections);
    minimumClearance.current = Math.min(minimumClearance.current, clearance);
    canvas.dataset.cameraClearance = JSON.stringify({ current: clearance, minimum: minimumClearance.current, floor: REALM_CAMERA_FLOOR });
    canvas.dataset.entranceConnections = JSON.stringify(doors);
    canvas.dataset.bridgeConnections = JSON.stringify(connections);
    canvas.dataset.hitTargets = JSON.stringify(stations.map((station) => {
      const point = new Vector3(station.position[0], 0.5, station.position[2] + 1.2).project(camera);
      return { stationId: station.id, x: (point.x + 1) * size.width / 2, y: (1 - point.y) * size.height / 2 };
    }));
    const surface = canvas.getBoundingClientRect();
    // Treat the compact HUD as occupied space, including after an orbit or resize.
    const occupied = [...(canvas.closest('.realm-viewport')?.querySelectorAll('.realm-toolbar,.exploration-hint') ?? [])].map(element => {
      const rect = element.getBoundingClientRect();
      return { left: rect.left - surface.left, top: rect.top - surface.top, width: rect.width, height: rect.height };
    });
    const labelBounds = new Map<string, ProjectedBuilding['bounds']>();
    // Keep the focused label near its building and clear of the viewport controls.
    [...stations].sort((a, b) => Number(b.id === selectedId) - Number(a.id === selectedId)).forEach((station) => {
      // The normal React tree owns these elements across route/mode unmounts.
      const label = labelsRef.current?.querySelector<HTMLDivElement>(`[data-realm-label="${station.id}"]`);
      if (!label) return;
      const point = new Vector3(station.position[0], 4.4, station.position[2]).project(camera);
      const selectedDistrict = hub ? implementedJuzBuildings.find(building => building.stationId === selectedId)?.districtId : undefined;
      const sameDistrict = !hub || implementedJuzBuildings.find(building => building.stationId === station.id)?.districtId === selectedDistrict;
      const nearby = !newJuz || stations.length <= 8 || Math.abs(station.order - (stations.find(item => item.id === selectedId)?.order ?? 0)) <= 2;
      label.style.visibility = sameDistrict && nearby && point.z > -1 && point.z < 1 && (!(hub || newJuz) || Math.abs(point.x) < 1.1 && Math.abs(point.y) < 1.1) ? 'visible' : 'hidden';
      const width = label.offsetWidth, height = label.offsetHeight;
      const originalTop = (1 - point.y) * size.height / 2;
      const rect = placeProjectedLabel({ x: (point.x + 1) * size.width / 2, y: originalTop }, width, height, size, occupied);
      label.style.left = `${rect.left + width / 2}px`;
      label.style.top = `${rect.top + height}px`;
      label.style.setProperty('--label-offset', '0px');
      if (label.style.visibility === 'visible') occupied.push(rect);
      if (label.style.visibility === 'visible') {
        const rect = label.getBoundingClientRect(), surface = canvas.getBoundingClientRect();
        labelBounds.set(station.id, { left: rect.left - surface.left, top: rect.top - surface.top, right: rect.right - surface.left, bottom: rect.bottom - surface.top });
      }
    });
    const projections: ProjectedBuilding[] = stations.map(station => {
      const points = stationCorners(station.position).map(corner => new Vector3(...corner).project(camera));
      const anchor = new Vector3(station.position[0], 1.5, station.position[2]).project(camera);
      return { surahId: station.order + 1, x: (anchor.x + 1) * size.width / 2, y: (1 - anchor.y) * size.height / 2,
        bounds: { left: Math.min(...points.map(point => (point.x + 1) * size.width / 2)), right: Math.max(...points.map(point => (point.x + 1) * size.width / 2)),
          top: Math.min(...points.map(point => (1 - point.y) * size.height / 2)), bottom: Math.max(...points.map(point => (1 - point.y) * size.height / 2)) },
        labelBounds: labelBounds.get(station.id) };
    });
    canvas.dataset.stationProjections = JSON.stringify(projections);
    callback.current.onProjection?.(projections);
    if (!ready.current && gl.info.render.calls > 0) {
      ready.current = true; canvas.dataset.webglReady = 'true';
      raf.current = requestAnimationFrame(() => callback.current.onReady());
    }
  }, 1);
  return <OrbitControls ref={controls} makeDefault target={localeCamera?.target??HOME_TARGET} enableDamping={false} dampingFactor={0.12}
    minDistance={7} maxDistance={hub ? 180 : newJuz ? 100 : 70} minPolarAngle={0.2} maxPolarAngle={Math.PI / 3.1}
    rotateSpeed={0.5} panSpeed={0.7} zoomSpeed={0.7} enablePan enableZoom
    onStart={() => { transition.current = null; }} onChange={() => invalidate()} />;
}

function RealmContents(props: InternalProps) {
  const resources = useRealmResources(props.prototypeEnvironment);
  const hub = props.juzArchitecture?.kind === 'hub';
  const expandedInterior = props.juzArchitecture?.kind === 'interior' && props.juzArchitecture.juzId !== 1;
  const artInterior = expandedInterior && props.juzArchitecture?.kind === 'interior' && props.juzArchitecture.juzId <= JUZ_ART_ROLLOUT;
  const pilot = hub || (props.juzArchitecture?.kind === 'interior' && props.juzArchitecture.juzId === 1);
  const background = props.prototypeEnvironment === 'cave' ? '#243238' : props.prototypeEnvironment === 'garden' ? '#29483e' : '#0d292b';
  const links = useMemo(() => expandedInterior ? juzInteriorConnections(props.stations) : realmConnections(hub ? props.stations.filter(station => station.id === implementedJuzBuildings[0].stationId) : props.stations), [hub, expandedInterior, props.stations]);
  const entrances = useMemo(() => new Map(props.stations.map(station => [station.id, stationDoors(station, links)])), [props.stations, links]);
  // Floor mosaic: one instanced draw for all five stations, with no new GPU resources.
  const inlays = useMemo(() => props.stations.flatMap(station => Array.from({ length: 8 }, (_, index) => {
    const angle = index * Math.PI / 4;
    return { position: [station.position[0] + Math.sin(angle) * 1.95, station.position[1] + 0.445, station.position[2] + Math.cos(angle) * 1.95] as RealmPoint,
      scale: [0.12, 0.015, 0.12] as RealmPoint, rotation: Math.PI / 4 };
  })), [props.stations]);
  return <>
    <color attach="background" args={[background]} />
    <fog attach="fog" args={[background, hub ? 150 : 55, hub ? 340 : 140]} />
    <ambientLight intensity={0.5} color="#c4cfbb" />
    <hemisphereLight intensity={1.15} color="#d7e1cf" groundColor="#153e32" />
    <directionalLight position={props.prototypeEnvironment === 'cave' ? [-17, 20, 3] : [-21, 23, 12]} intensity={props.prototypeEnvironment === 'cave' ? 3.8 : 3.2} color="#fff0ce" />
    <directionalLight position={[18, 9, -20]} intensity={1.4} color="#95c5c4" />
    <group dispose={null}>
      {pilot ? <ArchitecturalPilot site={hub ? 'mosque' : 'juz-1'} quality={props.quality} stations={hub ? props.stations.filter(station=>station.id===implementedJuzBuildings[0].stationId) : props.stations} entrances={entrances} selectedId={props.selectedId} onSelect={props.onSelect}/> : artInterior && props.juzArchitecture?.kind === 'interior' ? <JuzArtEnvironment juzId={props.juzArchitecture.juzId} stations={props.stations} quality={props.quality} entrances={entrances} selectedId={props.selectedId} onSelect={props.onSelect}/> : expandedInterior && props.juzArchitecture?.kind === 'interior' ? <JuzInteriorArchitecture juzId={props.juzArchitecture.juzId} stations={props.stations} quality={props.quality} /> : props.prototypeEnvironment ? <PrototypeScenery environment={props.prototypeEnvironment} quality={props.quality} /> : <Courtyard resources={resources} quality={props.quality} />}
      {hub && <JuzHubArchitecture selectedId={props.selectedId} quality={props.quality} onSelect={props.onSelect} />}
      {expandedInterior && !artInterior && <JuzStationArchitecture stations={props.stations} selectedId={props.selectedId} onSelect={props.onSelect} />}
      <Instances geometry={resources.geometries.block} material={resources.materials.gold} transforms={inlays} />
      {links.map(link => <Walkway key={link.id} connection={link} resources={resources} />)}
      {!pilot && !artInterior && props.stations.filter(station => !expandedInterior || station.id === props.selectedId).map((station) => <StationPavilion monumental={props.prototypeEnvironment === 'mosque'} key={station.id} station={station} doors={entrances.get(station.id) ?? []} selected={station.id === props.selectedId} reducedMotion={props.reducedMotion} resources={resources} onSelect={props.onSelect} />)}
    </group>
    <CameraRig {...props} />
  </>;
}

export default function RealmScene(props: RealmSceneProps) {
 const {t,tr,n,dir}=useI18n();
  const labelsRef = useRef<HTMLDivElement>(null);
  const hub = props.juzArchitecture?.kind === 'hub';
  const initialPosition: RealmPoint = hub ? [86, 110, 105] : props.juzArchitecture?.kind === 'interior' && props.stations.length > 10 ? [43, 59, 64] : HOME_POSITION.toArray();
  return <div role="group" aria-label={t('بيئة رحلة الاستكشاف ثلاثية الأبعاد')} className="realm-canvas-surface" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 76 }}>
    <Canvas frameloop="demand" camera={{ position: props.localeCamera?.position??initialPosition, fov: 43, near: 0.1, far: hub ? 360 : props.juzArchitecture?.kind === 'interior' && props.juzArchitecture.juzId !== 1 ? 200 : 170 }}
      dpr={props.quality === 'low' ? [1, 1] : [1, 1.5]} gl={{ antialias: props.quality !== 'low', alpha: false, powerPreference: 'low-power' }}
      style={{ width: '100%', height: '100%', touchAction: 'none' }}>
      <RealmContents {...props} labelsRef={labelsRef} />
    </Canvas>
    <div ref={labelsRef} style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
      {props.stations.filter(station => station.id === props.selectedId).map((station) => <div key={station.id} dir={dir} data-realm-label={station.id} style={{
        position: 'absolute', visibility: 'hidden', transform: 'translate(-50%, -100%)', pointerEvents: 'none',
        maxWidth: 135, width: 'max-content', textAlign: 'center', padding: '6px 10px', borderRadius: 9,
        color: '#f3dfaf', background: 'rgba(6, 25, 33, .9)', border: `1px solid ${station.id === props.selectedId ? '#e3c37c' : '#647e76'}`,
        fontFamily: 'var(--font-ui), sans-serif', boxShadow: '0 8px 26px #0005',
      }}><span style={{ fontSize: 11, color: '#b4c6c1', display: 'block' }}>{t('محطة')} {n(station.order + 1)}</span>
        <strong style={{ fontSize: 14, fontWeight: 500, lineHeight: 1.65 }}>{tr(station.title).split(' — ')[0]}</strong>
      </div>)}
    </div>
  </div>;
}
