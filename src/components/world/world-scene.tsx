"use client";
import {useI18n} from '@/components/i18n';

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentRef, type RefObject } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import {
  BoxGeometry, CylinderGeometry, InstancedMesh, Mesh,
  MeshStandardMaterial, Object3D, PlaneGeometry, QuadraticBezierCurve3, SphereGeometry,
  TorusGeometry, TubeGeometry, Vector3,
} from "three";
import type { WorldDestination } from "@/lib/world";
import type { ProjectedBuilding } from "@/lib/world-navigation";
import { bridgeControlPoint, bridgeEntranceYaw, buildingCorners, rotateLocalPoint } from "@/lib/world-geometry";

export type WorldCommand = {
  kind: "zoomIn" | "zoomOut" | "reset" | "left" | "right" | "up" | "down" | "focus";
  seq: number;
};

export type WorldSceneProps = {
  onEnterMosque?: () => void;
  destinations: WorldDestination[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  reducedMotion: boolean;
  command: WorldCommand;
  quality: "balanced" | "low";
  onReady: () => void;
  onError: (message: string) => void;
  onProjection?: (points: ProjectedBuilding[]) => void;
};

const HOME_POSITION = new Vector3(24, 25, 34);
const HOME_TARGET = new Vector3(0, 0, -1);
const HUB: [number, number, number] = [0, 0, 6];

/** One set of GPU resources per mounted world; no remote models or textures. */
function useResources(destinations: WorldDestination[]) {
  const resources = useMemo(() => ({
    geometries: {
      block: new BoxGeometry(1, 1, 1),
      ground: new PlaneGeometry(240, 240),
      octagon: new CylinderGeometry(1, 1, 1, 8),
      cylinder: new CylinderGeometry(1, 1, 1, 16),
      cone: new CylinderGeometry(0, 1, 1, 8),
      sphere: new SphereGeometry(1, 12, 8),
      ring: new TorusGeometry(1, 0.022, 5, 64),
      arch: new TorusGeometry(1.05, 0.13, 6, 24, Math.PI),
      dome: new SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    },
    materials: {
      gold: new MeshStandardMaterial({ color: "#c8aa68", roughness: 0.35, metalness: 0.65 }),
      dark: new MeshStandardMaterial({ color: "#102d33", roughness: 0.86 }),
      edge: new MeshStandardMaterial({ color: "#325051", roughness: 0.8 }),
      path: new MeshStandardMaterial({ color: "#b6b99c", roughness: 0.94 }),
      water: new MeshStandardMaterial({ color: "#092d37", metalness: 0.35, roughness: 0.3 }),
      ground: new MeshStandardMaterial({ color: "#081e27", metalness: 0.35, roughness: 0.6 }),
      light: new MeshStandardMaterial({ color: "#f2d9a5", emissive: "#cfab68", emissiveIntensity: 1.05 }),
      foliage: new MeshStandardMaterial({ color: "#3d6b60", roughness: 1 }),
      stone: destinations.map((destination) => new MeshStandardMaterial({ color: destination.theme.stone, roughness: 0.72 })),
      accent: destinations.map((destination) => new MeshStandardMaterial({ color: destination.theme.accent, metalness: 0.35, roughness: 0.5 })),
    },
  }), [destinations]);

  useEffect(() => () => {
    Object.values(resources.geometries).forEach((geometry) => geometry.dispose());
    Object.values(resources.materials).forEach((material) => {
      if (Array.isArray(material)) material.forEach((item) => item.dispose());
      else material.dispose();
    });
  }, [resources]);
  return resources;
}

type Resources = ReturnType<typeof useResources>;

function Lantern({ position, resources }: { position: [number, number, number]; resources: Resources }) {
  const { geometries: g, materials: m } = resources;
  return <group position={position}>
    <mesh geometry={g.octagon} material={m.dark} scale={[0.21, 0.22, 0.21]} position={[0, 0.11, 0]} />
    <mesh geometry={g.cylinder} material={m.gold} scale={[0.045, 0.9, 0.045]} position={[0, 0.6, 0]} />
    <mesh geometry={g.octagon} material={m.light} scale={[0.15, 0.29, 0.15]} position={[0, 1.12, 0]} />
    <mesh geometry={g.cone} material={m.gold} scale={[0.24, 0.17, 0.24]} position={[0, 1.35, 0]} />
  </group>;
}

/** Tiled walkways are instanced; their slim illuminated rails share material. */
function Bridge({ start, end, bend, resources }: {
  start: [number, number, number]; end: [number, number, number]; bend: number; resources: Resources;
}) {
  const tiles = useRef<InstancedMesh>(null);
  const curve = useMemo(() => new QuadraticBezierCurve3(
    new Vector3(...start),
    new Vector3(...bridgeControlPoint(start, end, bend)),
    new Vector3(...end),
  ), [start, end, bend]);
  const count = Math.ceil(curve.getLength() * 2.4);
  const rails = useMemo(() => [-0.56, 0.56].map((offset) => {
    const rail = curve.clone();
    [rail.v0, rail.v1, rail.v2].forEach((point) => { point.x += offset; point.y += 0.08; });
    return new TubeGeometry(rail, 40, 0.028, 4, false);
  }), [curve]);

  useLayoutEffect(() => {
    if (!tiles.current) return;
    const dummy = new Object3D();
    for (let index = 0; index < count; index++) {
      const t = index / (count - 1);
      dummy.position.copy(curve.getPoint(t));
      const tangent = curve.getTangent(t);
      dummy.rotation.set(0, Math.atan2(tangent.x, tangent.z), 0);
      dummy.scale.set(1.12, 0.15, 0.36);
      dummy.updateMatrix();
      tiles.current.setMatrixAt(index, dummy.matrix);
    }
    tiles.current.instanceMatrix.needsUpdate = true;
    tiles.current.computeBoundingSphere();
  }, [curve, count]);
  useEffect(() => () => rails.forEach((rail) => rail.dispose()), [rails]);
  return <group>
    <instancedMesh ref={tiles} args={[resources.geometries.block, resources.materials.path, count]} />
    {rails.map((rail, index) => <mesh key={index} geometry={rail} material={resources.materials.light} />)}
  </group>;
}

function Destination({ destination, index, selected, reducedMotion, resources, onSelect }: {
  destination: WorldDestination; index: number; selected: boolean; reducedMotion: boolean; resources: Resources; onSelect: (id: number) => void;
}) {
  const { geometries: g, materials: m } = resources;
  const [hovered, setHovered] = useState(false);
  const ring = useRef<Mesh>(null);
  const pulse = useRef(0);
  const invalidate = useThree(state => state.invalidate);
  useEffect(() => {
    pulse.current = selected && !reducedMotion ? 0.46 : 0;
    ring.current?.scale.setScalar(3.1);
    invalidate();
  }, [selected, reducedMotion, invalidate]);
  useFrame((_, delta) => {
    if (pulse.current <= 0 || !ring.current) return;
    pulse.current = Math.max(0, pulse.current - Math.min(delta, 0.05));
    ring.current.scale.setScalar(3.1 + Math.sin((1 - pulse.current / 0.46) * Math.PI) * 0.2);
    if (pulse.current > 0) invalidate();
  });
  const selectedMaterial = selected || hovered ? m.gold : m.accent[index];
  const entranceYaw = bridgeEntranceYaw(destination.position, HUB, index === 0 ? -2 : 2);
  const choose = (event: ThreeEvent<MouseEvent>) => { event.stopPropagation(); onSelect(destination.surahId); };
  return <group position={destination.position} onClick={choose}
    onPointerOver={(event) => { event.stopPropagation(); setHovered(true); }} onPointerOut={() => setHovered(false)}>
    <mesh geometry={g.cone} material={m.dark} rotation={[Math.PI, 0, 0]} scale={[3.8, 3.1, 3.8]} position={[0, -2.1, 0]} />
    <mesh geometry={g.octagon} material={m.edge} scale={[3.8, 0.48, 3.8]} position={[0, -0.65, 0]} />
    <mesh geometry={g.octagon} material={m.stone[index]} scale={[3.65, 0.25, 3.65]} position={[0, -0.28, 0]} />
    <mesh geometry={g.octagon} material={m.gold} scale={[3.7, 0.045, 3.7]} position={[0, -0.12, 0]} />
    <mesh geometry={g.octagon} material={m.dark} scale={[3.5, 0.1, 3.5]} position={[0, -0.04, 0]} />
    <mesh geometry={g.octagon} material={m.stone[index]} scale={[2.86, 0.07, 2.86]} position={[0, 0.02, 0]} />
    {/* Open pavilion: original abstract architecture, with no historical attribution. */}
    <group rotation={[0, entranceYaw, 0]}>
    <group position={[0, 0.15, -0.55]}>
      <mesh geometry={g.octagon} material={m.edge} scale={[1.95, 0.22, 1.95]} />
      {Array.from({ length: 8 }, (_, n) => {
        const angle = n * Math.PI / 4 + Math.PI / 8;
        return <group key={n} position={[Math.sin(angle) * 1.53, 0, Math.cos(angle) * 1.53]}>
          <mesh geometry={g.octagon} material={m.stone[index]} position={[0, 1.1, 0]} scale={[0.1, 2.15, 0.1]} />
          <mesh geometry={g.octagon} material={m.gold} position={[0, 2.18, 0]} scale={[0.18, 0.12, 0.18]} />
        </group>;
      })}
      <mesh geometry={g.octagon} material={m.stone[index]} scale={[1.95, 0.22, 1.95]} position={[0, 2.35, 0]} />
      {/* A dome, faceted spire and low lantern distinguish destinations without enlarging their collision envelope. */}
      <mesh geometry={index === 1 ? g.cone : index === 2 ? g.octagon : g.dome} material={selectedMaterial}
        scale={[1.72, index === 1 ? 1.8 : index === 2 ? 0.55 : 1.2, 1.72]} position={[0, index === 1 ? 3.38 : index === 2 ? 2.76 : 2.48, 0]} />
      {index === 2 && <mesh geometry={g.dome} material={selectedMaterial} scale={[1.24, 0.55, 1.24]} position={[0, 3.04, 0]} />}
      <mesh geometry={g.ring} material={m.gold} rotation={[-Math.PI / 2, 0, 0]} scale={1.78} position={[0, 2.5, 0]} />
      <mesh geometry={g.sphere} material={m.light} scale={0.12} position={[0, index === 1 ? 4.4 : 3.8, 0]} />
      <mesh geometry={g.octagon} material={m.dark} scale={[0.6, 0.4, 0.6]} position={[0, 0.32, 0]} />
      <mesh geometry={g.octagon} material={m.water} scale={[0.5, 0.03, 0.5]} position={[0, 0.54, 0]} />
    </group>
    <group position={[0, 0, 1.8]}>
      {[-1.05, 1.05].map((x) => <mesh key={x} geometry={g.octagon} material={m.stone[index]} position={[x, 0.85, 0]} scale={[0.16, 1.7, 0.16]} />)}
      <mesh geometry={g.arch} material={selectedMaterial} position={[0, 1.7, 0]} />
      <mesh geometry={g.block} material={m.gold} scale={[2.55, 0.08, 0.45]} position={[0, 0.08, 0]} />
    </group>
    </group>
    {[-2.75, 2.75].map((x) => <Lantern key={x} position={[x, 0.12, 0.5]} resources={resources} />)}
    {[-2.2, 2.2].map((x) => <group key={x} position={[x, 0.1, -1.2]}>
      <mesh geometry={g.octagon} material={m.gold} scale={[0.45, 0.17, 0.45]} />
      <mesh geometry={g.sphere} material={m.foliage} scale={[0.5, 0.75, 0.5]} position={[0, 0.5, 0]} />
    </group>)}
    <mesh ref={ring} geometry={g.ring} material={selected || hovered ? m.light : m.gold} scale={3.1} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.12, 0]} />
  </group>;
}

function CentralGarden({ resources, onEnter }: { resources: Resources; onEnter?: () => void }) {
  const { geometries: g, materials: m } = resources;
  return <group position={HUB} onClick={onEnter ? event => { event.stopPropagation(); onEnter(); } : undefined}>
    <mesh geometry={g.cone} material={m.dark} rotation={[Math.PI, 0, 0]} scale={[2.8, 2.5, 2.8]} position={[0, -1.8, 0]} />
    <mesh geometry={g.octagon} material={m.edge} scale={[2.85, 0.5, 2.85]} position={[0, -0.4, 0]} />
    <mesh geometry={g.octagon} material={m.gold} scale={[2.88, 0.05, 2.88]} position={[0, -0.11, 0]} />
    <mesh geometry={g.octagon} material={m.dark} scale={[2.75, 0.09, 2.75]} position={[0, -0.03, 0]} />
    {[0, Math.PI / 4].map((angle) => <mesh key={angle} geometry={g.block} material={m.gold} rotation={[0, angle, 0]} scale={[2.4, 0.06, 2.4]} position={[0, 0.05, 0]} />)}
    <mesh geometry={g.octagon} material={m.water} scale={[1.3, 0.08, 1.3]} position={[0, 0.12, 0]} />
    <mesh geometry={g.octagon} material={m.gold} scale={[0.45, 0.24, 0.45]} position={[0, 0.29, 0]} />
    <mesh geometry={g.octagon} material={m.edge} scale={[0.32, 1, 0.32]} position={[0, 0.9, 0]} />
    {[0, Math.PI / 2, Math.PI / 4].map((angle) => <mesh key={angle} geometry={g.ring} material={m.gold} rotation={[0, angle, Math.PI / 5]} position={[0, 1.55, 0]} scale={0.75} />)}
    <mesh geometry={g.sphere} material={m.light} position={[0, 1.55, 0]} scale={0.14} />
    {onEnter && <group>
      {[-1.8,1.8].flatMap(x => [-1.8,1.8].map(z => <mesh key={`${x}-${z}`} geometry={g.cylinder} material={m.path} position={[x,1.7,z]} scale={[.16,3.3,.16]} />))}
      <mesh geometry={g.octagon} material={m.edge} position={[0,3.4,0]} scale={[2.6,.2,2.6]} />
      <mesh geometry={g.dome} material={m.gold} position={[0,3.5,0]} scale={[2.5,1.7,2.5]} />
      <mesh geometry={g.arch} material={m.gold} position={[0,1.6,2]} scale={[1.3,1.3,1]} />
    </group>}
    <Lantern position={[-1.9, 0.1, 1.2]} resources={resources} />
    <Lantern position={[1.9, 0.1, 1.2]} resources={resources} />
  </group>;
}

type InternalSceneProps = WorldSceneProps & { labelsRef: RefObject<HTMLDivElement | null> };

function CameraRig({ destinations, selectedId, command, reducedMotion, onReady, onError, onProjection, labelsRef, onEnterMosque }: InternalSceneProps) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const { camera, gl, invalidate, size } = useThree();
  const transition = useRef<{ position: Vector3; target: Vector3; fromPosition: Vector3; fromTarget: Vector3; elapsed: number; duration: number } | null>(null);
  const ready = useRef(false);
  const frameCount = useRef(0);
  const readyCallback = useRef(onReady);
  const errorCallback = useRef(onError);
  const projectionCallback = useRef(onProjection);
  const raf = useRef(0);
  readyCallback.current = onReady;
  errorCallback.current = onError;
  projectionCallback.current = onProjection;

  useEffect(() => {
    const canvas = gl.domElement;

    const lost = (event: Event) => {
      event.preventDefault();
      errorCallback.current("فُقد اتصال WebGL. يمكنك متابعة الاستكشاف بالعرض ثنائي الأبعاد.");
    };
    canvas.addEventListener("webglcontextlost", lost);
    return () => { canvas.removeEventListener("webglcontextlost", lost); cancelAnimationFrame(raf.current); };
  }, [gl]);

  useEffect(() => {
    const orbit = controls.current;
    if (!orbit || command.seq === 0) return;
    const position = camera.position.clone();
    const target = orbit.target.clone();
    const offset = position.clone().sub(target);
    switch (command.kind) {
      case "reset": position.copy(HOME_POSITION); target.copy(HOME_TARGET); break;
      case "focus": {
        const destination = destinations.find((item) => item.surahId === selectedId);
        if (!destination) return;
        target.set(destination.position[0], 1.3, destination.position[2]);
        // Preserve the visitor's orbit direction while moving between buildings.
        position.copy(target).add(offset.lengthSq() > 0 ? offset.normalize().multiplyScalar(17) : new Vector3(7, 8, 12));
        break;
      }
      case "zoomIn": position.copy(target).add(offset.multiplyScalar(Math.max(8 / offset.length(), 0.8))); break;
      case "zoomOut": position.copy(target).add(offset.multiplyScalar(Math.min(68 / offset.length(), 1.25))); break;
      default: {
        const right = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0).setY(0).normalize();
        const forward = new Vector3().crossVectors(new Vector3(0, 1, 0), right).normalize();
        const delta = command.kind === "left" ? right.multiplyScalar(-2) : command.kind === "right" ? right.multiplyScalar(2) : command.kind === "up" ? forward.multiplyScalar(-2) : forward.multiplyScalar(2);
        position.add(delta); target.add(delta);
      }
    }
    if (reducedMotion) {
      camera.position.copy(position); orbit.target.copy(target); orbit.update(); transition.current = null;
    } else transition.current = { position, target, fromPosition: camera.position.clone(), fromTarget: orbit.target.clone(), elapsed: 0,
      duration: Math.min(1.05, Math.max(0.35, 0.3 + camera.position.distanceTo(position) / 42)) };
    invalidate();
  }, [command, selectedId, camera, destinations, reducedMotion, invalidate]);

  useFrame((state, delta) => {
    const orbit = controls.current;
    if (transition.current && orbit) {
      const flight = transition.current;
      flight.elapsed += Math.min(delta, 0.05);
      const progress = Math.min(1, flight.elapsed / flight.duration);
      const eased = progress * progress * (3 - 2 * progress);
      camera.position.lerpVectors(flight.fromPosition, flight.position, eased);
      orbit.target.lerpVectors(flight.fromTarget, flight.target, eased);
      if (progress === 1) transition.current = null;
      else invalidate();
      orbit.update();
    }
    if (gl.getContext().isContextLost()) return;
    // Positive priority owns the render, allowing diagnostics after a real draw.
    // Demand mode still renders only when controls, resizing or selection changes.
    gl.render(state.scene, camera);
    const canvas = gl.domElement;
    frameCount.current += 1;
    canvas.dataset.frames = String(frameCount.current);
    canvas.dataset.cameraPosition = JSON.stringify(camera.position.toArray());
    canvas.dataset.cameraTarget = JSON.stringify(orbit?.target.toArray() ?? HOME_TARGET.toArray());
    canvas.dataset.cameraTransition = transition.current ? 'active' : 'idle';
    canvas.dataset.drawCalls = String(gl.info.render.calls);
    canvas.dataset.triangles = String(gl.info.render.triangles);
    if (onEnterMosque) {
      const point = new Vector3(0, 4.1, 6).project(camera);
      canvas.dataset.mosqueHitTarget = JSON.stringify({ x: (point.x + 1) * size.width / 2, y: (1 - point.y) * size.height / 2 });
    }
    canvas.dataset.hitTargets = JSON.stringify(destinations.map((destination) => {
      const point = new Vector3(destination.position[0], 0.1, destination.position[2] + 2.4).project(camera);
      return { surahId: destination.surahId, x: (point.x + 1) * size.width / 2, y: (1 - point.y) * size.height / 2 };
    }));
    const projections: ProjectedBuilding[] = destinations.map((destination, index) => {
      const yaw = bridgeEntranceYaw(destination.position, HUB, index === 0 ? -2 : 2);
      const center = new Vector3(...rotateLocalPoint([0, 1.9, -0.55], yaw, destination.position)).project(camera);
      const corners = buildingCorners(destination.position, yaw, index === 1).map(corner => {
        const point = new Vector3(...corner).project(camera);
        return { x: (point.x + 1) * size.width / 2, y: (1 - point.y) * size.height / 2 };
      });
      const label = labelsRef.current?.querySelector<HTMLDivElement>(`[data-world-label="${destination.surahId}"]`);
      const labelPoint = new Vector3(destination.position[0], 5.3, destination.position[2]).project(camera);
      const labelX = (labelPoint.x + 1) * size.width / 2, labelY = (1 - labelPoint.y) * size.height / 2;
      return { surahId: destination.surahId, x: (center.x + 1) * size.width / 2, y: (1 - center.y) * size.height / 2,
        bounds: { left: Math.min(...corners.map(point => point.x)), top: Math.min(...corners.map(point => point.y)),
          right: Math.max(...corners.map(point => point.x)), bottom: Math.max(...corners.map(point => point.y)) },
        labelBounds: label && labelPoint.z > -1 && labelPoint.z < 1 ? {
          left: labelX - label.offsetWidth / 2, right: labelX + label.offsetWidth / 2,
          top: labelY - label.offsetHeight, bottom: labelY,
        } : undefined };
    });
    canvas.dataset.buildingProjections = JSON.stringify(projections);
    canvas.dataset.entranceDirections = JSON.stringify(destinations.map((destination, index) => {
      const bend = index === 0 ? -2 : 2;
      const yaw = bridgeEntranceYaw(destination.position, HUB, bend);
      return { surahId: destination.surahId, yaw, normal: [Math.sin(yaw), 0, Math.cos(yaw)],
        origin: destination.position, control: bridgeControlPoint(destination.position, HUB, bend),
        entrance: rotateLocalPoint([0, 0.85, 1.8], yaw, destination.position) };
    }));
    projectionCallback.current?.(projections);
    // Labels stay in the ordinary React DOM tree, outside the R3F reconciler.
    // A single owner avoids deferred Html roots racing React route unmounts.
    destinations.forEach((destination) => {
      const label = labelsRef.current?.querySelector<HTMLDivElement>(`[data-world-label="${destination.surahId}"]`);
      if (!label) return;
      const point = new Vector3(destination.position[0], 5.3, destination.position[2]).project(camera);
      label.style.visibility = point.z > -1 && point.z < 1 ? 'visible' : 'hidden';
      label.style.left = `${(point.x + 1) * size.width / 2}px`;
      label.style.top = `${(1 - point.y) * size.height / 2}px`;
    });
    if (!ready.current && gl.info.render.calls > 0) {
      ready.current = true;
      canvas.dataset.webglReady = "true";
      raf.current = requestAnimationFrame(() => readyCallback.current());
    }
  }, 1);

  return <OrbitControls ref={controls} makeDefault target={HOME_TARGET} enableDamping={!reducedMotion} dampingFactor={0.12}
    minDistance={8} maxDistance={68} minPolarAngle={0.2} maxPolarAngle={Math.PI / 2.35}
    enablePan enableZoom rotateSpeed={0.55} panSpeed={0.7} zoomSpeed={0.7}
    onStart={() => { transition.current = null; }} onChange={() => invalidate()} />;
}

function WorldContents(props: InternalSceneProps) {
  const resources = useResources(props.destinations);
  const bridgeStarts = useMemo(() => props.destinations.map((destination) => [...destination.position] as [number, number, number]), [props.destinations]);
  return <>
    <color attach="background" args={["#0c282a"]} />
    <fog attach="fog" args={["#0c282a", 38, 100]} />
    <ambientLight intensity={0.48} color="#c3cfb7" />
    <hemisphereLight intensity={1.15} color="#e0e8d0" groundColor="#203b32" />
    <directionalLight intensity={3.1} position={[-18, 24, 8]} color="#ffedc8" />
    <directionalLight intensity={1.5} position={[16, 9, -15]} color="#8ec5bd" />
    <group dispose={null}>
      <mesh geometry={resources.geometries.ground} material={resources.materials.ground} rotation={[-Math.PI / 2, 0, 0]} position={[0, -4, 0]} />
      {[19, 26, 35].map((radius) => <mesh key={radius} geometry={resources.geometries.ring} material={resources.materials.edge}
        rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.9, 0]} scale={radius} />)}
      {props.destinations.map((destination, index) => <Bridge key={`bridge-${destination.surahId}`} start={bridgeStarts[index]} end={HUB} bend={index === 0 ? -2 : 2} resources={resources} />)}
      <CentralGarden resources={resources} onEnter={props.onEnterMosque} />
      {props.destinations.map((destination, index) => <Destination key={destination.surahId} destination={destination} index={index}
        selected={props.selectedId === destination.surahId} reducedMotion={props.reducedMotion} resources={resources} onSelect={props.onSelect} />)}
      {/* Distant abstract terrain creates a connected horizon without downloaded assets. */}
      {[-1, 1].flatMap((side) => Array.from({ length: props.quality === "low" ? 4 : 7 }, (_, index) =>
        <mesh key={`${side}-${index}`} geometry={resources.geometries.cone} material={resources.materials.dark}
          position={[side * (23 + index * 4), -3.5, -22 - index * 2]} scale={[4 + index % 3, 4 + index % 4, 5]} />))}
    </group>
    <CameraRig {...props} />
  </>;
}

export default function WorldScene(props: WorldSceneProps) {
  const {t,tr,n,dir}=useI18n();
  const labelsRef = useRef<HTMLDivElement>(null);
  return <div className="world-canvas-surface" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 76 }}><Canvas frameloop="demand" camera={{ position: HOME_POSITION.toArray(), fov: 43, near: 0.1, far: 160 }}
    dpr={props.quality === "low" ? [1, 1] : [1, 1.5]} gl={{ antialias: props.quality !== "low", alpha: false, powerPreference: "low-power" }}
    style={{ width: "100%", height: "100%", touchAction: "none" }}>
    <WorldContents {...props} labelsRef={labelsRef} />
  </Canvas><div ref={labelsRef} style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
    {props.destinations.map(destination => <div key={destination.surahId} dir={dir} data-world-label={destination.surahId} style={{
      position: 'absolute', visibility: 'hidden', transform: 'translate(-50%, -100%)',
      pointerEvents: 'none', whiteSpace: 'nowrap', padding: '6px 13px', borderRadius: 10,
      color: '#f5e5bd', background: 'rgba(6, 26, 32, .88)', border: `1px solid ${props.selectedId === destination.surahId ? '#e4c580' : '#806b41'}`,
      fontFamily: 'var(--font-ui)', textAlign: 'center', boxShadow: '0 8px 30px #0005',
    }}><span style={{ fontSize: 9, color: '#afbfbb', display: 'block' }}>{t('وجهة')} {n(destination.surahId)}</span><strong style={{ fontSize: 14, fontWeight: 500 }}>{tr(destination.displayName)}</strong></div>)}
  </div></div>;
}
