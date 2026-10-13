import type { PilotPiece, PilotShape, PilotSurface } from './architectural-pilot.ts';
import { implementedJuzBuildings, type JuzDistrictId } from './juz-exploration.ts';
import { juzInteriorEntrance } from './juz-architecture.ts';
import type { RealmNode, RealmPoint } from './realm-geometry.ts';

// Rollout advances only after each architectural batch passes its focused checks.
export const JUZ_ART_ROLLOUT = 30;
export const juzArtFamilies: Record<JuzDistrictId, string> = {
  A: 'courtyard-arcades', B: 'domed-porticos', C: 'terraced-gardens',
  D: 'water-colonnades', E: 'geometric-pavilions', F: 'entrance-towers',
};

/** Original TEST_ONLY architecture; family and variation convey no religious meaning.
 * The existing station grid, doors, paths and camera envelope are authoritative.
 * All raised scenery stays outside the grid, leaving its navigation corridors open.
 */
export function juzArtEnvironment(juzId: number, stations: RealmNode[], low: boolean): PilotPiece[] {
  const building = implementedJuzBuildings.find(b => b.juzId === juzId);
  if (!building || juzId === 1 || !stations.length) throw new Error('Juz art requires an existing non-pilot interior');
  const family = building.districtId, v = building.variant;
  const entry = juzInteriorEntrance(stations);
  const left = Math.min(-14, Math.min(...stations.map(s=>s.position[0])) - 5.5);
  const right = Math.max(14, Math.max(...stations.map(s=>s.position[0])) + 5.5);
  const back = Math.min(-14, Math.min(...stations.map(s=>s.position[2])) - 6);
  const front = Math.max(12, Math.max(...stations.map(s=>s.position[2])) + 6);
  const cx = (left+right)/2, cz = (back+front)/2, width = right-left, depth = front-back;
  const pieces: PilotPiece[] = [];
  const add = (shape:PilotShape,surface:PilotSurface,position:RealmPoint,scale:RealmPoint,yaw=0)=>pieces.push({shape,surface,position,scale,yaw});
  const box = (surface:PilotSurface,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0)=>add('block',surface,[x,y,z],[w,h,d],yaw);
  const column = (x:number,z:number,h=3.25)=>{
    box('sand',x,.13,z,.65,.26,.65);add('column','ivory',[x,h/2+.25,z],[.17,h,.17]);
    box('sand',x,h+.25,z,.58,.22,.58);box('gold',x,h+.39,z,.59,.05,.59);
  };
  const arch = (x:number,z:number,w:number,h:number,yaw=0)=>{
    add('arch','sand',[x,.12,z],[w/2+.09,h/2.1+.06,.85],yaw);
    add('arch','ivory',[x,.15,z],[w/2,h/2.1,.7],yaw);
  };
  const arcade = (x:number,z:number,length:number,yaw:number,h=3.25)=>{
    const count=Math.max(2,Math.round(length/3.6)),step=length/count,c=Math.cos(yaw),s=Math.sin(yaw);
    for(let i=0;i<=count;i++) column(x+(i-count/2)*step*c,z-(i-count/2)*step*s,h);
    for(let i=0;i<count;i++) arch(x+(i+.5-count/2)*step*c,z-(i+.5-count/2)*step*s,step,h,yaw);
    box('ivory',x,h+.65,z,length+.65,.3,1.8,yaw);box('emerald',x,h+.86,z,length+.9,.12,2,yaw);
    box('shade',x,.013,z,length+.7,.015,1.8,yaw);
  };
  const tree = (x:number,z:number,size=1)=>{
    box('sand',x,.16,z,1.9,.32,1.9);box('emerald',x,.34,z,1.65,.04,1.65);
    add('column','trunk',[x,1.1,z],[.12,1.5,.12]);add('leaf','leaf',[x,2.4,z],[.95*size,1.35*size,.95*size]);
    if(!low)add('leaf','emerald',[x+.3,2,z+.2],[.65*size,.85*size,.65*size]);
  };
  const pavilion = (x:number,z:number,r:number,h:number,dome=true)=>{
    [-1,1].forEach(a=>[-1,1].forEach(b=>column(x+a*r*.68,z+b*r*.68,h)));
    box('ivory',x,h+.65,z,r*2,.28,r*2);box('sand',x,h+.85,z,r*2+.2,.12,r*2+.2);
    if(dome)add('dome',v%2?'sand':'emerald',[x,h+.94,z],[r*.85,1,r*.85]);
  };
  // Compact multi-tier footing follows the real grid rather than a fixed empty board.
  const floorLeft=Math.min(left-2.5,entry[0]-2),floorRight=right+2.5;
  box('emerald',(floorLeft+floorRight)/2,-.65,cz,floorRight-floorLeft,1.1,depth+5);
  box('sand',(floorLeft+floorRight)/2,-.18,cz,floorRight-floorLeft-.4,.16,depth+4.6);
  box('ivory',(floorLeft+floorRight)/2,-.07,cz,floorRight-floorLeft-1,.06,depth+4);
  // Bounded paving is batched; keep raised detail away from stations and paths.
  const step=low?4:2.7;
  for(let x=left+1;x<right;x+=step)for(let z=back+1;z<front;z+=step){
    if(stations.some(s=>Math.hypot(s.position[0]-x,s.position[2]-z)<3.05))continue;
    box((Math.round((x-left)/step)+Math.round((z-back)/step)+v)%4===0?'sand':'ivory',x,.008,z,step-.1,.025,step-.1);
  }
  // Entrance sits on the actual approach tangent, not a decorative arbitrary rotation.
  arch(entry[0]-.25,entry[2],3.1+v*.18,3.7+v*.13,Math.PI/2);
  box('emerald',entry[0]-.25,4.0+v*.13,entry[2],.65,.16,3.6+v*.18);
  // A low front-court medallion gives the open approach a scale cue, never a new station.
  box('sand',cx,.025,front-2.4,3.8+v*.2,.08,3.8+v*.2,Math.PI/4);
  add('disk','ivory',[cx,.12,front-2.4],[1.65,.12,1.65]);
  add('disk',family==='C'?'emerald':'water',[cx,.2,front-2.4],[1.45,.035,1.45]);
  // Each district has a distinct silhouette; the stable local variant changes its composition.
  if(family==='A'){
    arcade(right,cz,depth,Math.PI/2);arcade(cx,back,width,0,3.1+v*.15);
    for(let i=0;i<2+v%3;i++)tree(left,back+2+i*(depth-4)/(1+v%3),.85);
    box('sand',right-2,.02,cz,1.25,.07,depth-2);box('water',right-2,.07,cz,.9,.035,depth-2.4);
    pavilion(cx+(v-2)*1.2,back-1.1,1.7,3.4);
  } else if(family==='B'){
    arcade(cx,back,width,0,3.6);arcade(right,cz,depth-2,Math.PI/2,3.1);
    const count=2+v%2;
    for(let i=0;i<count;i++)pavilion(left+1.8+(i+.5)*(width-3.6)/count,back-.2,1.7+v*.08,3.4);
    [-1,1].forEach(side=>tree(cx+side*(width/2-1),front,.8));
    box('sand',cx,.03,front,width-3,.07,2);box('water',cx,.08,front,width-3.4,.025,1.5);
  } else if(family==='C'){
    for(let tier=0;tier<3;tier++){
      const z=back+.6-tier*1.1,w=width+1-tier*2;
      box('sand',cx,tier*.3+.12,z,w,.24,1.35);box('emerald',cx,tier*.3+.26,z,w-.4,.04,1.05);
    }
    for(let i=0;i<3+v%3;i++)tree(left+1+i*(width-2)/(2+v%3),back-.5, .75+(i%2)*.15);
    arcade(right,cz,depth-2,Math.PI/2,2.7);
    pavilion(left,front,1.65,2.6,v%2===0);tree(right,front,.9);
    box('water',left+1,.04,cz,1,.04,Math.max(2,depth-5));
  } else if(family==='D'){
    arcade(right,cz,depth,Math.PI/2,3.4);arcade(cx,back,width,0,2.9);
    for(const x of [left,right-2]){
      box('sand',x,.02,cz,1.6,.08,depth-1);box('water',x,.08,cz,1.25,.03,depth-1.4);
      for(let i=0;i<3;i++)box('ivory',x,.17,back+2+i*(depth-4)/2,2,.15,.7);
    }
    for(let i=0;i<2+v%2;i++)pavilion(left+1+(i+.5)*(width-2)/(2+v%2),back,1.5,3.3,false);
    tree(right,front,.85);tree(left,front,.85);
  } else if(family==='E'){
    for(const x of [left,right])for(const z of [back,front]){
      box('sand',x,.06,z,3.4,.14,3.4,Math.PI/4);pavilion(x,z,1.4+v*.06,2.6,(x===left)===(z===back));
    }
    arcade(cx,back,width-4,0,3+v*.12);
    for(let i=0;i<3+v;i++){
      const x=left+1+(i+.5)*(width-2)/(3+v);
      box('sand',x,.03,front,1.4,.07,1.4,Math.PI/4);add('disk','water',[x,.09,front],[.58,.04,.58]);
    }
  } else {
    arcade(cx,back,width,0,3.4);
    for(const side of [-1,1]){
      const x=side<0?left:right,z=back;
      add('disk','sand',[x,.2,z],[1,.4,1]);add('column','ivory',[x,2.35,z],[.55,4.2,.55]);
      add('disk','sand',[x,4.35,z],[.82,.18,.82]);add('column','emerald',[x,4.8,z],[.37,.72,.37]);
      add('dome','sand',[x,5.18,z],[.67,.65+v*.05,.67]);
      tree(x,front,.9);
    }
    if(v%2===0)arcade(right,cz,depth-4,Math.PI/2,2.9);
    for(let i=0;i<2+v%3;i++)pavilion(left+2+(i+.5)*(width-4)/(2+v%3),back-.4,1.5,3.2);
    box('sand',cx,.02,front,width-4,.07,1.6);box('water',cx,.08,front,width-4.4,.03,1.2);
  }
  return pieces;
}
