'use client';

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { BufferGeometry, CylinderGeometry, DodecahedronGeometry, DoubleSide, IcosahedronGeometry, InstancedMesh, Material, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, TorusGeometry } from 'three';
import { ExpansionScenery } from './expansion-scenery';
import type { PrototypeEnvironment } from '@/lib/local-world-prototypes';

type Transform = { position: [number, number, number]; scale: [number, number, number]; rotation?: number };
function SceneryBatch({ geometry, material, items }: { geometry: BufferGeometry; material: Material; items: Transform[] }) {
  const mesh = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const object = new Object3D();
    items.forEach((item, index) => {
      object.position.set(...item.position); object.scale.set(...item.scale); object.rotation.set(0, item.rotation ?? 0, 0); object.updateMatrix();
      mesh.current!.setMatrixAt(index, object.matrix);
    });
    mesh.current!.instanceMatrix.needsUpdate = true;
    mesh.current!.computeBoundingSphere();
  }, [items]);
  return <instancedMesh ref={mesh} args={[geometry, material, items.length]} />;
}

/** Original procedural TEST_ONLY dioramas. Heights stay below the existing camera floor.
 * No models, textures, particles, postprocessing, animation loops or religious imagery.
 */
function ClassicScenery({ environment, quality }: { environment: PrototypeEnvironment; quality: 'low' | 'balanced' }) {
  const cave = environment === 'cave';
  const resources = useMemo(() => ({
    geometry: {
      ground: new PlaneGeometry(210, 210), rock: new DodecahedronGeometry(1, 0),
      disk: new CylinderGeometry(1, 1, 1, 48), trunk: new CylinderGeometry(.65, 1, 1, 7),
      leaves: new IcosahedronGeometry(1, 1), rim: new TorusGeometry(1, .025, 4, 64),
      beam: new CylinderGeometry(.08, 1.8, 5.8, 12, 1, true),
    },
    material: {
      soil: new MeshStandardMaterial({ color: cave ? '#826748' : '#577950', roughness: 1 }),
      floor: new MeshStandardMaterial({ color: cave ? '#343e42' : '#304c3f', roughness: 1 }),
      rock: new MeshStandardMaterial({ color: '#a58c6a', roughness: .98, flatShading: true }),
      distant: new MeshStandardMaterial({ color: cave ? '#53616a' : '#46634f', roughness: 1, flatShading: true }),
      recess: new MeshStandardMaterial({ color: '#252c32', roughness: 1 }),
      trunk: new MeshStandardMaterial({ color: '#6e5740', roughness: 1 }),
      leaves: new MeshStandardMaterial({ color: '#74945b', roughness: 1, flatShading: true }),
      deepLeaves: new MeshStandardMaterial({ color: '#355f48', roughness: 1, flatShading: true }),
      water: new MeshStandardMaterial({ color: '#468f97', roughness: .23, metalness: .35 }),
      gold: new MeshStandardMaterial({ color: '#dcc18c', roughness: .65 }),
      beam: new MeshBasicMaterial({ color: '#ffe2a0', transparent: true, opacity: .055, depthWrite: false, side: DoubleSide }),
    },
  }), [cave]);
  useEffect(() => () => {
    Object.values(resources.geometry).forEach(value => value.dispose());
    Object.values(resources.material).forEach(value => value.dispose());
  }, [resources]);
  const rocks = useMemo<Transform[]>(() => Array.from({ length: quality === 'low' ? 14 : 22 }, (_, i) => {
    const angle = -1.75 + i / ((quality === 'low' ? 14 : 22) - 1) * 3.5;
    return { position: [Math.sin(angle) * 22, 1.8 + i % 3 * .3, -Math.cos(angle) * 19 - 3], scale: [3.3 + i % 2, 2.2 + i % 3 * .35, 3.4], rotation: i * .7 };
  }), [quality]);
  const distant = useMemo<Transform[]>(() => Array.from({ length: 9 }, (_, i) => ({
    position: [-36 + i * 9, .2, -31 - i % 2 * 7], scale: [7, 3.2 + i % 3 * .5, 6], rotation: i * .4,
  })), []);
  const trunks = useMemo<Transform[]>(() => [-1, 1].flatMap(side => Array.from({ length: quality === 'low' ? 4 : 7 }, (_, i) => ({
    position: [side * (17 + i % 2 * 2), 1.1, 11 - i * 4.2], scale: [.22, 2.2, .22], rotation: i,
  }))), [quality]);
  const crowns = useMemo<Transform[]>(() => trunks.map((item, i) => ({
    position: [item.position[0], 3.2 + i % 2 * .35, item.position[2]], scale: [1.8, 1.45 + i % 3 * .2, 1.65], rotation: i * .6,
  })), [trunks]);
  const bushes = useMemo<Transform[]>(() => Array.from({ length: 16 }, (_, i) => {
    const a = i * Math.PI * 2 / 16;
    return { position: [Math.sin(a) * 7, .65, Math.cos(a) * 5 + 1], scale: [.7, .65, .65], rotation: a };
  }), []);
  const { geometry: g, material: m } = resources;
  return <group dispose={null}>
    <mesh geometry={g.ground} material={m.floor} rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.2, 0]} />
    <mesh geometry={g.disk} material={m.distant} position={[0, -1.4, -1]} scale={[24, 2.2, 22]} />
    <mesh geometry={g.disk} material={m.soil} position={[0, -.22, -1]} scale={[23.7, .18, 21.7]} />
    <SceneryBatch geometry={g.rock} material={m.distant} items={distant} />
    {cave ? <>
      <SceneryBatch geometry={g.rock} material={m.rock} items={rocks} />
      <mesh geometry={g.leaves} material={m.recess} position={[0, 2.4, -11]} scale={[5.7, 2.5, .7]} />
      {[-6.3, 6.3].map(x => <mesh key={x} geometry={g.rock} material={m.rock} position={[x, 2.4, -12]} scale={[3, 2.8, 3.5]} rotation={[0, x, .12]} />)}
      {[-3.4, 0, 3.4].map(x => <mesh key={x} geometry={g.rock} material={m.rock} position={[x, 4.9, -12]} scale={[3.1, 1, 3]} rotation={[0, x * .2, 0]} />)}
      {quality !== 'low' && <>
        <mesh geometry={g.beam} material={m.beam} position={[-5, 2.9, -8]} rotation={[.35, 0, -.55]} />
        <mesh geometry={g.beam} material={m.beam} position={[-2, 2.9, -6]} rotation={[.35, 0, -.55]} scale={[.6, 1, .6]} />
      </>}
      <mesh geometry={g.disk} material={m.gold} position={[3, -.1, -2]} scale={[5, .015, 3.5]} />
    </> : <>
      <SceneryBatch geometry={g.trunk} material={m.trunk} items={trunks} />
      <SceneryBatch geometry={g.leaves} material={m.leaves} items={crowns} />
      <SceneryBatch geometry={g.leaves} material={m.deepLeaves} items={bushes} />
      <mesh geometry={g.disk} material={m.gold} position={[0, .02, 1]} scale={[5.7, .16, 4.2]} />
      <mesh geometry={g.disk} material={m.water} position={[0, .12, 1]} scale={[5.45, .035, 3.95]} />
      {[.7, .9].map(scale => <mesh key={scale} geometry={g.rim} material={m.gold} position={[0, .15, 1]} rotation={[-Math.PI / 2, 0, 0]} scale={[5.45 * scale, 3.95 * scale, 1]} />)}
      <mesh geometry={g.rock} material={m.rock} position={[1.4, .55, .8]} scale={[1.2, .7, .9]} />
      <mesh geometry={g.leaves} material={m.deepLeaves} position={[1.5, 1.2, .9]} scale={[.75, .5, .6]} />
    </>}
  </group>;
}

export function PrototypeScenery(props: { environment: PrototypeEnvironment; quality: 'low' | 'balanced' }) {
  return props.environment === 'cave' || props.environment === 'garden' ? <ClassicScenery {...props} /> : <ExpansionScenery {...props} />;
}
