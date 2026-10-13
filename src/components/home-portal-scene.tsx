'use client';
import {useEffect,useMemo,useRef,type RefObject} from 'react';
import {Canvas,useFrame,useThree} from '@react-three/fiber';
import {BoxGeometry,BufferAttribute,BufferGeometry,Color,CylinderGeometry,ExtrudeGeometry,Group,MathUtils,MeshBasicMaterial,MeshStandardMaterial,Path,PointLight,Points,PointsMaterial,Shape,SphereGeometry,TorusGeometry,Vector3} from 'three';

type Props={pointer:RefObject<{x:number;y:number}>;active:boolean;reduced:boolean;paused:boolean;low:boolean;mobile:boolean;open:boolean;onActivate:()=>void;onReady:()=>void;onFailure:()=>void};
function gatewayGeometry(){
  const shape=new Shape();shape.moveTo(-2.65,0);shape.lineTo(-2.65,2.9);shape.absarc(0,2.9,2.65,Math.PI,0,true);shape.lineTo(2.65,0);shape.closePath();
  const hole=new Path();hole.moveTo(-2.05,0);hole.lineTo(2.05,0);hole.lineTo(2.05,2.9);hole.absarc(0,2.9,2.05,0,Math.PI,false);hole.closePath();shape.holes.push(hole);
  return new ExtrudeGeometry(shape,{depth:.55,bevelEnabled:true,bevelSize:.055,bevelThickness:.055,bevelSegments:1,curveSegments:24,steps:1});
}
function Contents(props:Props){
  const {camera,gl,invalidate}=useThree(),left=useRef<Group>(null),right=useRef<Group>(null),dust=useRef<Points>(null),light=useRef<PointLight>(null);
  const phase=useRef(0),openness=useRef(0),frame=useRef(0),timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  const callbacks=useRef(props);callbacks.current=props;
  const resources=useMemo(()=>{
    const positions=new Float32Array(48*3);for(let i=0;i<48;i++){positions[i*3]=Math.sin(i*2.399)*5;positions[i*3+1]=.6+(i%17)*.3;positions[i*3+2]=-i*.42;}
    const particles=new BufferGeometry();particles.setAttribute('position',new BufferAttribute(positions,3));
    return {geometry:{arch:gatewayGeometry(),box:new BoxGeometry(1,1,1),column:new CylinderGeometry(1,1,1,12),orb:new SphereGeometry(1,12,8),trim:new TorusGeometry(2.1,.025,6,48,Math.PI),particles},material:{stone:new MeshStandardMaterial({color:'#c9bf9e',roughness:.62,metalness:.12}),dark:new MeshStandardMaterial({color:'#073e35',roughness:.38,metalness:.35}),gold:new MeshStandardMaterial({color:'#d6ad61',roughness:.35,metalness:.65}),floor:new MeshStandardMaterial({color:'#07342e',roughness:.26,metalness:.42}),light:new MeshBasicMaterial({color:'#ffe3a0'}),dust:new PointsMaterial({color:'#efdba0',size:.035,transparent:true,opacity:.48,depthWrite:false})}};
  },[]);
  const desired=useMemo(()=>new Vector3(),[]),target=useMemo(()=>new Vector3(),[]),warm=useMemo(()=>new Color('#ffe3a0'),[]);
  useEffect(()=>()=>{Object.values(resources.geometry).forEach(value=>value.dispose());Object.values(resources.material).forEach(value=>value.dispose());},[resources]);
  useEffect(()=>{const canvas=gl.domElement;const lost=(event:Event)=>{event.preventDefault();callbacks.current.onFailure();};canvas.addEventListener('webglcontextlost',lost);callbacks.current.onReady();return()=>canvas.removeEventListener('webglcontextlost',lost);},[gl]);
  useEffect(()=>{if(timer.current)clearTimeout(timer.current);if(props.active)invalidate();return()=>{if(timer.current)clearTimeout(timer.current);};},[props.active,props.reduced,props.paused,props.open,props.low,props.mobile,invalidate]);
  useFrame((_,delta)=>{
    if(timer.current)clearTimeout(timer.current);timer.current=undefined;
    if(!props.active)return;
    const dt=Math.min(delta,.08),goal=props.open?1:0;
    if(!props.paused&&!props.reduced)phase.current+=dt;
    openness.current=props.reduced?goal:MathUtils.damp(openness.current,goal,5,dt);
    const value=openness.current;
    if(left.current)left.current.rotation.y=-value*1.18;if(right.current)right.current.rotation.y=value*1.18;
    const px=props.reduced?0:props.pointer.current.x,py=props.reduced?0:props.pointer.current.y;
    const breathing=props.paused||props.reduced?0:Math.sin(phase.current*.55)*.22;
    desired.set((props.mobile?4.6:5)+px*.65,4.5-py*.26+breathing,14-value*1.5);
    if(props.reduced)camera.position.copy(desired);else camera.position.lerp(desired,1-Math.exp(-4*dt));camera.lookAt(0,2.15,-4);
    if(dust.current)dust.current.rotation.y=props.reduced?0:Math.sin(phase.current*.15)*.08;
    resources.material.light.color.copy(warm).multiplyScalar(1+(props.reduced?0:Math.sin(phase.current*.8)*.12));
    if(light.current)light.current.intensity=22*(1+(props.reduced?0:Math.sin(phase.current*.7)*.25));
    const canvas=gl.domElement;canvas.dataset.frames=String(++frame.current);canvas.dataset.phase=phase.current.toFixed(4);canvas.dataset.openAmount=value.toFixed(4);canvas.dataset.cameraPosition=JSON.stringify(camera.position.toArray());canvas.dataset.drawCalls=String(gl.info.render.calls);canvas.dataset.triangles=String(gl.info.render.triangles);canvas.dataset.quality=props.low?'low':'balanced';canvas.dataset.webglReady='true';
    target.set((props.mobile?0:-4.4)+.5,1.6,.8).project(camera);canvas.dataset.portalTarget=JSON.stringify({x:(target.x+1)/2,y:(1-target.y)/2});
    const moving=Math.abs(value-goal)>.001||camera.position.distanceTo(desired)>.001;
    if(!props.reduced&&(!props.paused||moving))timer.current=setTimeout(()=>invalidate(),props.low?50:33);
  });
  const {geometry:g,material:m}=resources,offset=props.mobile?0:-4.4;
  const block=(key:string,position:[number,number,number],scale:[number,number,number],material:MeshStandardMaterial=m.stone,rotation=0)=><mesh key={key} geometry={g.box} material={material} position={position} scale={scale} rotation={[0,rotation,0]}/>;
  return <>
    <color attach="background" args={['#062d28']}/><fog attach="fog" args={['#062d28',19,42]}/>
    <ambientLight intensity={.65} color="#b5c9b4"/><hemisphereLight intensity={1.5} color="#e6efdb" groundColor="#123f38"/>
    <directionalLight position={[-7,12,7]} color="#ffe3ac" intensity={3.3}/><pointLight ref={light} position={[offset,4,-10]} color="#efb960" intensity={22} distance={24}/>
    {block('floor',[0,-.18,-8],[70,.3,65],m.floor)}
    <group position={[offset,0,0]} dispose={null}>
      {block('path',[0,-.005,-10],[4,.035,29],m.dark)}
      {[-1,1].map(side=>block(`line${side}`,[side*1.92,.02,-10],[.035,.025,29],m.gold))}
      {Array.from({length:props.low?4:6},(_,i)=><group key={i} position={[0,0,-i*3.7]}>
        <mesh geometry={g.arch} material={i%2?m.dark:m.stone}/><mesh geometry={g.trim} material={m.gold} position={[0,2.9,.59]}/>
        {[-1,1].map(side=><group key={side}>{block(`trim${side}`,[side*2.1,1.45,.59],[.045,2.9,.045],m.gold)}{block(`foot${side}`,[side*2.42,.12,.28],[.8,.24,1.1],m.stone)}{block(`capital${side}`,[side*2.42,2.75,.28],[.8,.18,.8],m.gold)}</group>)}
      </group>)}
      <group onClick={event=>{event.stopPropagation();props.onActivate();}} onPointerOver={event=>{event.stopPropagation();gl.domElement.style.cursor='pointer';}} onPointerOut={()=>{gl.domElement.style.cursor='';}}>
        <group ref={left} position={[-2,0,.68]}>{block('left-door',[1,1.4,0],[1.98,2.8,.16],m.dark)}{[.2,.6,1,1.4,1.8].map((x,i)=>block(`lg${i}`,[x,1.4,.095],[.025,2.65,.025],m.gold))}{block('lb',[1,1.4,.11],[1.9,.035,.025],m.gold)}</group>
        <group ref={right} position={[2,0,.68]}>{block('right-door',[-1,1.4,0],[1.98,2.8,.16],m.dark)}{[.2,.6,1,1.4,1.8].map((x,i)=>block(`rg${i}`,[-x,1.4,.095],[.025,2.65,.025],m.gold))}{block('rb',[-1,1.4,.11],[1.9,.035,.025],m.gold)}</group>
      </group>
      {Array.from({length:props.low?8:16},(_,i)=>block(`tile${i}`,[0,.025,-i*1.8],[.65,.015,.65],m.gold,Math.PI/4))}
      {[-1,1].flatMap(side=>[0,1,2].map(i=><group key={`${side}-${i}`} position={[side*3.5,0,-i*6]}><mesh geometry={g.column} material={m.dark} position={[0,1.05,0]} scale={[.13,2.1,.13]}/><mesh geometry={g.orb} material={m.light} position={[0,2.25,0]} scale={[.12,.23,.12]}/>{block('lanternbase',[0,.08,0],[.5,.15,.5],m.gold)}</group>))}
      <mesh geometry={g.orb} material={m.light} position={[0,4.5,-23]} scale={[1.25,1.25,.15]}/>
      {!props.low&&<points ref={dust} geometry={g.particles} material={m.dust}/>}
    </group>
  </>;
}
export default function HomePortalScene(props:Props){return <Canvas frameloop="demand" dpr={props.low?1:[1,1.25]} camera={{position:[5,4.5,14],fov:43,near:.1,far:60}} gl={{antialias:!props.low,alpha:false,powerPreference:'low-power'}} style={{touchAction:'pan-y'}}><Contents {...props}/></Canvas>;}
