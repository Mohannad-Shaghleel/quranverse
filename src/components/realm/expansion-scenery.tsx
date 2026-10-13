'use client';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { BoxGeometry, CylinderGeometry, DodecahedronGeometry, InstancedMesh, MeshStandardMaterial, Object3D, PlaneGeometry, SphereGeometry, TorusGeometry } from 'three';
import type { PrototypeEnvironment } from '@/lib/local-world-prototypes';
type Transform = { position: [number, number, number]; scale: [number, number, number]; rotation?: number };
function Batch({ geometry, material, items }: { geometry: BoxGeometry | CylinderGeometry | DodecahedronGeometry | TorusGeometry; material: MeshStandardMaterial; items: Transform[] }) {
  const mesh = useRef<InstancedMesh>(null);
  useLayoutEffect(() => { const o = new Object3D(); items.forEach((t,i) => {o.position.set(...t.position);o.scale.set(...t.scale);o.rotation.set(0,t.rotation??0,0);o.updateMatrix();mesh.current!.setMatrixAt(i,o.matrix);});mesh.current!.instanceMatrix.needsUpdate=true;mesh.current!.computeBoundingSphere(); },[items]);
  return <instancedMesh ref={mesh} args={[geometry,material,items.length]} />;
}
/** Symbolic open-roof architecture and original terrain. No religious depictions or continuous animation. */
export function ExpansionScenery({ environment, quality }: { environment: PrototypeEnvironment; quality: 'low'|'balanced' }) {
  const landscape=environment==='landscape',mosque=environment==='mosque',juz=environment==='juz',rectangular=mosque||juz;
  const r=useMemo(()=>({
    g:{ ground:new PlaneGeometry(210,210),disk:new CylinderGeometry(1,1,1,48),block:new BoxGeometry(1,1,1),arch:new TorusGeometry(1,.1,6,24,Math.PI),rock:new DodecahedronGeometry(1,0),dome:new SphereGeometry(1,20,10,0,Math.PI*2,0,Math.PI/2)},
    m:{ floor:new MeshStandardMaterial({color:landscape?'#426b63':'#304542',roughness:1}),stone:new MeshStandardMaterial({color:landscape?'#7c9860':'#e1d8b9',roughness:.9}),gold:new MeshStandardMaterial({color:'#cbb177',roughness:.5,metalness:.35}),dark:new MeshStandardMaterial({color:landscape?'#385d52':'#2a6256',roughness:1}),water:new MeshStandardMaterial({color:'#498f9b',roughness:.35,metalness:.3})}
  }),[landscape]);
  useEffect(()=>()=>{Object.values(r.g).forEach(g=>g.dispose());Object.values(r.m).forEach(m=>m.dispose());},[r]);
  const columns=useMemo<Transform[]>(()=>[-1,1].flatMap(side=>Array.from({length:quality==='low'?5:7},(_,i)=>({position:[side*20,2.5,-15+i*(quality==='low'?7:4.7)],scale:[.5,5,.5]}))),[quality]);
  const hills=useMemo<Transform[]>(()=>Array.from({length:quality==='low'?18:30},(_,i)=>{const a=i/ (quality==='low'?18:30)*Math.PI*2;return{position:[Math.sin(a)*(28+i%3*5),-.2,Math.cos(a)*(25+i%4*3)],scale:[5+i%4,2+i%3,5+i%2],rotation:i*.6};}),[quality]);
  const ridges=useMemo<Transform[]>(()=>Array.from({length:9},(_,i)=>({position:[-48+i*12,0,-46-i%2*5],scale:[10,4+i%3*.7,8],rotation:i*.4})),[]);
  const lowRocks=useMemo<Transform[]>(()=>Array.from({length:10},(_,i)=>({position:[17+i%3*2,.3,11-i*2.4],scale:[1+i%2,.6,1.5],rotation:i})),[]);
  const {g,m}=r;
  return <group dispose={null}>
    <mesh geometry={g.ground} material={m.floor} rotation={[-Math.PI/2,0,0]} position={[0,-3.2,0]} />
    <mesh geometry={rectangular?g.block:g.disk} material={m.dark} position={[0,-1.4,-1]} scale={rectangular?[47,2.2,43]:[landscape?29:24,2.2,landscape?27:22]} />
    <mesh geometry={rectangular?g.block:g.disk} material={m.stone} position={[0,-.22,-1]} scale={rectangular?[46.5,.18,42.5]:[landscape?28.7:23.7,.18,landscape?26.7:21.7]} />
    {landscape ? <>
      <Batch geometry={g.rock} material={m.stone} items={hills} /><Batch geometry={g.rock} material={m.dark} items={ridges} />
      <Batch geometry={g.rock} material={m.dark} items={lowRocks} />
      <mesh geometry={g.disk} material={m.water} position={[4,-.09,1]} scale={[5,.05,8]} rotation={[0,-.4,0]} />
      {[-1,1].map(side=><mesh key={side} geometry={g.rock} material={m.dark} position={[side*20,1.1,-14]} scale={[3,1.3,5]} />)}
    </> : <>
      <Batch geometry={g.block} material={m.stone} items={columns} />
      {[-1,1].map(side=><group key={side}>
        <mesh geometry={g.block} material={m.gold} position={[side*20,5.15,-1]} scale={[.8,.3,31]} />
        {[0,1,2,3].map(i=><mesh key={i} geometry={g.arch} material={m.gold} position={[side*20,3,-11.5+i*7]} rotation={[0,Math.PI/2,0]} scale={[3.2,1.8,1]} />)}
      </group>)}
      <mesh geometry={g.block} material={m.stone} position={[0,1.4,-19]} scale={[34,2.8,.6]} />
      <mesh geometry={g.block} material={m.gold} position={[0,2.85,-19]} scale={[34,.15,.8]} />
      {mosque ? <>
        <mesh geometry={g.block} material={m.dark} position={[0,3.1,-17]} scale={[16,.45,8]} />
        <mesh geometry={g.dome} material={m.gold} position={[0,3.35,-17]} scale={[6.6,2.6,4]} />
        {[-6,0,6].map(x=><group key={x}><mesh geometry={g.arch} material={m.gold} position={[x,2.3,-13]} scale={[2.1,1.5,1]}/>{[-2.1,2.1].map(dx=><mesh key={dx} geometry={g.block} material={m.stone} position={[x+dx,1.1,-13]} scale={[.25,2.2,.35]}/>)}</group>)}
        {[-17,17].map(x=><group key={x}><mesh geometry={g.disk} material={m.stone} position={[x,2.4,-18]} scale={[.75,4.8,.75]} /><mesh geometry={g.dome} material={m.gold} position={[x,4.8,-18]} scale={[.9,.9,.9]} /></group>)}
      </> : <>
        <mesh geometry={g.arch} material={m.stone} position={[0,2.3,-16]} scale={[6,2.7,1.5]} />
        <mesh geometry={g.disk} material={m.gold} position={[0,-.05,0]} scale={[6,.04,6]} />
        <mesh geometry={g.disk} material={m.stone} position={[0,.01,0]} scale={[5.7,.04,5.7]} />
        {[0,Math.PI/4].map(angle=><mesh key={angle} geometry={g.block} material={m.gold} position={[0,.06,0]} scale={[5,.04,5]} rotation={[0,angle,0]} />)}
      </>}
    </>}
  </group>;
}
