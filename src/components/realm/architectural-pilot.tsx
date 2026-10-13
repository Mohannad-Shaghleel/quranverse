'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { BoxGeometry, CylinderGeometry, ExtrudeGeometry, IcosahedronGeometry, InstancedMesh, LatheGeometry, MeshStandardMaterial, Object3D, Path, Shape, TorusGeometry, Vector2 } from 'three';
import type { JourneyStation, RealmSceneProps } from '@/lib/discovery-types';
import { architecturalPilotPieces, pilotStationPieces, type PilotPiece, type PilotSite } from '@/lib/architectural-pilot';
import { stationColumns, type RealmDoor } from '@/lib/realm-geometry';
import { juzArtEnvironment } from '@/lib/juz-art-environments';

function pointedArch() {
  const shape = new Shape();
  shape.moveTo(-1,0);shape.lineTo(-1,1);
  shape.quadraticCurveTo(-1,1.65,0,2.1);shape.quadraticCurveTo(1,1.65,1,1);shape.lineTo(1,0);shape.closePath();
  const hole = new Path();
  hole.moveTo(-.76,.025);hole.lineTo(.76,.025);hole.lineTo(.76,.95);
  hole.quadraticCurveTo(.76,1.45,0,1.82);hole.quadraticCurveTo(-.76,1.45,-.76,.95);hole.closePath();
  shape.holes.push(hole);
  const geometry = new ExtrudeGeometry(shape,{depth:.32,bevelEnabled:false,curveSegments:8});
  geometry.translate(0,0,-.16);
  return geometry;
}

/** Shared batches own and dispose all geometry/material resources. No loaders, remote assets or RAF. */
function usePilotResources(low: boolean) {
  const resources = useMemo(()=>({
    geometry:{block:new BoxGeometry(1,1,1),column:new CylinderGeometry(1,1,1,low?8:12),disk:new CylinderGeometry(1,1,1,low?16:32),
      dome:new LatheGeometry([[1,0],[1.02,.12],[.94,.34],[.77,.6],[.48,.84],[.16,.97],[0,1]].map(([x,y])=>new Vector2(x,y)),low?16:32),
      arch:pointedArch(),leaf:new IcosahedronGeometry(1,low?0:1),ring:new TorusGeometry(1,.025,4,48)},
    material:{ivory:new MeshStandardMaterial({color:'#e7dec5',roughness:.95}),sand:new MeshStandardMaterial({color:'#bca37b',roughness:.95}),
      emerald:new MeshStandardMaterial({color:'#23564d',roughness:.72}),gold:new MeshStandardMaterial({color:'#bf9a52',roughness:.48,metalness:.35}),
      water:new MeshStandardMaterial({color:'#558a8b',roughness:.32,metalness:.3}),leaf:new MeshStandardMaterial({color:'#63816a',roughness:1,flatShading:true}),
      trunk:new MeshStandardMaterial({color:'#76664b',roughness:1}),shade:new MeshStandardMaterial({color:'#a7a18b',roughness:1})}
  }),[low]);
  useEffect(()=>()=>{Object.values(resources.geometry).forEach(g=>g.dispose());Object.values(resources.material).forEach(m=>m.dispose());},[resources]);
  return resources;
}
type Resources=ReturnType<typeof usePilotResources>;
function Batch({pieces,resources,onSelect}:{pieces:PilotPiece[];resources:Resources;onSelect?:(id:string)=>void}) {
  const ref=useRef<InstancedMesh>(null);
  useLayoutEffect(()=>{
    const object=new Object3D();
    pieces.forEach((p,i)=>{object.position.set(...p.position);object.scale.set(...p.scale);object.rotation.set(0,p.yaw,0);object.updateMatrix();ref.current!.setMatrixAt(i,object.matrix);});
    ref.current!.instanceMatrix.needsUpdate=true;ref.current!.computeBoundingSphere();
  },[pieces]);
  const choose=(e:ThreeEvent<MouseEvent>)=>{const id=e.instanceId===undefined?undefined:pieces[e.instanceId]?.stationId;if(id&&onSelect){e.stopPropagation();onSelect(id);}};
  return <instancedMesh ref={ref} args={[resources.geometry[pieces[0].shape],resources.material[pieces[0].surface],pieces.length]} onClick={choose} />;
}
function Pieces({pieces,resources,onSelect}:{pieces:PilotPiece[];resources:Resources;onSelect?:(id:string)=>void}) {
  const batches=useMemo(()=>{
    const grouped=new Map<string,PilotPiece[]>();
    pieces.forEach(p=>{const key=`${p.shape}:${p.surface}`,batch=grouped.get(key)??[];batch.push(p);grouped.set(key,batch);});
    return [...grouped.entries()];
  },[pieces]);
  return <>{batches.map(([key,items])=><Batch key={key} pieces={items} resources={resources} onSelect={onSelect}/>)}</>;
}
export function ArchitecturalPilot({site,quality,stations,entrances,selectedId,onSelect}:{site:PilotSite;entrances:Map<string,RealmDoor[]>} & Pick<RealmSceneProps,'quality'|'stations'|'selectedId'|'onSelect'>) {
  const resources=usePilotResources(quality==='low');
  const pieces=useMemo(()=>architecturalPilotPieces(site,quality==='low'),[site,quality]);
  return <group dispose={null}><Pieces pieces={pieces} resources={resources}/>
    {stations.map(station=><PilotStation key={station.id} station={station} resources={resources} doors={entrances.get(station.id)??[]} selected={station.id===selectedId} onSelect={onSelect}/>)}
  </group>;
}
function PilotStation({station,doors,selected,resources,onSelect}:{station:JourneyStation;doors:RealmDoor[];selected:boolean;resources:Resources;onSelect:(id:string)=>void}) {
  const [hovered,setHovered]=useState(false);
  const pieces=useMemo(()=>pilotStationPieces(station.position,station.id,doors,stationColumns(doors)).map(p=>p.shape==='dome'&&(selected||hovered)?{...p,surface:'gold' as const}:p),[station,doors,selected,hovered]);
  return <group dispose={null} onPointerOver={e=>{e.stopPropagation();setHovered(true);}} onPointerOut={()=>setHovered(false)}>
    <Pieces pieces={pieces} resources={resources} onSelect={onSelect}/>
    <mesh geometry={resources.geometry.ring} material={resources.material[selected||hovered?'gold':'ivory']} position={[station.position[0],.48,station.position[2]]} rotation={[-Math.PI/2,0,0]} scale={2.3}/>
  </group>;
}

/** Additional interiors reuse the pilot's exact resources; all stations share batches.
 * The approved ArchitecturalPilot and PilotStation rendering paths above are unchanged.
 */
export function JuzArtEnvironment({juzId,quality,stations,entrances,selectedId,onSelect}:{juzId:number;entrances:Map<string,RealmDoor[]>} & Pick<RealmSceneProps,'quality'|'stations'|'selectedId'|'onSelect'>) {
  // Dense grids are viewed from the existing wider camera; 16-sector silhouettes
  // remain clear while bounding the aggregate cost of dozens of pavilions.
  const resources=usePilotResources(quality==='low'||stations.length>10);
  const pieces=useMemo(()=>[
    ...juzArtEnvironment(juzId,stations,quality==='low'),
    ...stations.flatMap(station=>{
      const doors=entrances.get(station.id)??[];
      return pilotStationPieces(station.position,station.id,doors,stationColumns(doors)).map(p=>
        p.shape==='dome'&&station.id===selectedId?{...p,surface:'gold' as const}:p);
    }),
  ],[juzId,stations,quality,entrances,selectedId]);
  const selected=stations.find(s=>s.id===selectedId);
  return <group dispose={null}><Pieces pieces={pieces} resources={resources} onSelect={onSelect}/>
    {selected&&<mesh geometry={resources.geometry.ring} material={resources.material.gold} position={[selected.position[0],.48,selected.position[2]]} rotation={[-Math.PI/2,0,0]} scale={2.3}/>}
  </group>;
}
