import type { RealmPoint } from './realm-geometry.ts';

/** Original, purely artistic modules. No source monument, inscriptions or religious depiction. */
export type PilotShape = 'block' | 'column' | 'disk' | 'dome' | 'arch' | 'leaf' | 'ring';
export type PilotSurface = 'ivory' | 'sand' | 'emerald' | 'gold' | 'water' | 'leaf' | 'trunk' | 'shade';
export type PilotPiece = { shape: PilotShape; surface: PilotSurface; position: RealmPoint; scale: RealmPoint; yaw: number; stationId?: string };
export type PilotSite = 'mosque' | 'juz-1';

export function architecturalPilotPieces(site: PilotSite, low: boolean): PilotPiece[] {
  const pieces: PilotPiece[] = [];
  const add = (shape: PilotShape, surface: PilotSurface, position: RealmPoint, scale: RealmPoint, yaw = 0) => pieces.push({ shape, surface, position, scale, yaw });
  const box = (surface: PilotSurface, x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0) => add('block', surface, [x,y,z], [w,h,d], yaw);
  const column = (x: number, z: number, height = 3.5) => {
    box('sand',x,.17,z,.7,.34,.7);
    add('column','ivory',[x,height/2+.3,z],[.19,height,.19]);
    box('ivory',x,height+.25,z,.64,.3,.64);
    box('gold',x,height+.43,z,.67,.06,.67);
  };
  const arch = (x: number, z: number, width: number, yaw = 0, bottom = .35, height = 3.5) => {
    add('arch','ivory',[x,bottom,z],[width/2,height/2.1,.9],yaw);
    add('arch','sand',[x,bottom+.05,z],[width/2+.1,height/2.1+.07,1.05],yaw);
    // Ivory sits forward of the sandstone archivolt, leaving a genuine open aperture.
  };
  const tree = (x: number, z: number, size = 1) => {
    box('ivory',x,.22,z,2.4,.45,2.4);
    box('emerald',x,.47,z,2.1,.06,2.1);
    add('column','trunk',[x,1.25,z],[.16,1.8,.16]);
    add('leaf','leaf',[x,2.7,z],[1.3*size,1.65*size,1.3*size]);
    if (!low) add('leaf','emerald',[x+.45,2.35,z+.25],[.85*size,1.05*size,.85*size]);
  };
  const arcade = (x: number, z: number, count: number, yaw: number) => {
    const c = Math.cos(yaw), s = Math.sin(yaw), step = 4;
    const at = (offset: number): [number,number] => [x+offset*c,z-offset*s];
    for(let i=0;i<=count;i++) { const [a,b]=at((i-count/2)*step);column(a,b); }
    for(let i=0;i<count;i++) {const [a,b]=at((i+.5-count/2)*step);arch(a,b,step,yaw);}
    box('ivory',x,4.15,z,count*step+.8,.35,2.6,yaw);
    box('emerald',x,4.36,z,count*step+1,.12,2.8,yaw);
    box('sand',x,4.5,z,count*step+1.1,.16,2.9,yaw);
    box('shade',x,.012,z+1,count*step+1,.015,3,yaw);
  };
  // A stepped island replaces the empty flat board; paved routes remain at their original height.
  box('emerald',0,-.85,-1,46,1.2,42);
  box('sand',0,-.22,-1,45,.16,41);
  box('ivory',0,-.1,-1,43,.08,39);
  [-1,1].forEach(side=>{
    arcade(side*19,0,7,Math.PI/2);
    for(let i=0;i<(low?3:5);i++)tree(side*15, -12+i*(low?11:5.5),.8);
    // Sunken planted strips separate the arcades from the open navigation court.
    box('sand',side*15,-.03,0,3,.12,29);
    box('emerald',side*15,.06,0,2.7,.05,28.7);
    box('water',side*12,.035,2,1.1,.05,23);
    box('sand',side*12,.02,2,1.5,.04,23.4);
    for(let z=-15;z<18;z+=3)box('sand',side*17,.015,z,1.1,.02,2.8);
  });
  // Geometric paving uses a restrained rhythm, with clear continuous approaches to both stations.
  for(let x=-10;x<=10;x+=2.5)for(let z=-14;z<=17;z+=2.5) {
    if(Math.abs(x)>4 && z>-7 && z<1)continue;
    box((Math.round(x*2+z*2)%3)===0?'sand':'ivory',x,.012,z,2.42,.025,2.42);
    if(!low && z>2 && Math.abs(x)<6)box('gold',x,.03,z,.16,.018,.16,Math.PI/4);
  }
  arcade(0,-17,6,0);
  if(site==='mosque') {
    // Broad central sanctuary: drum, shaped dome, paired loggias. Maximum roof height 6.1.
    box('emerald',0,3.3,-19,14,.9,6);
    box('sand',0,3.85,-19,14.4,.2,6.4);
    add('disk','ivory',[0,4,-19],[4.4,.35,3.5]);
    add('dome','emerald',[0,4.15,-19],[4.5,1.75,3.5]);
    add('column','gold',[0,5.98,-19],[.045,.22,.045]);
    [-1,1].forEach(side=>{
      add('dome','sand',[side*9,4.5,-18],[2,1.1,2]);
      box('ivory',side*9,4.3,-18,4.4,.35,4.4);
      // Low minarets retain the existing camera clearance envelope.
      const x=side*18,z=-18;
      add('disk','sand',[x,.3,z],[1.1,.6,1.1]);
      add('column','ivory',[x,2.5,z],[.6,4.3,.6]);
      add('disk','sand',[x,4.3,z],[1,.25,1]);
      add('column','emerald',[x,4.9,z],[.42,.9,.42]);
      add('dome','sand',[x,5.35,z],[.7,.65,.7]);
    });
  } else {
    // An open portal rather than an invented religious interior or enclosed camera obstacle.
    arch(0,-15,6.4,0,.2,5.5);
    box('emerald',0,5.65,-15,7,.3,.75);
    [-1,1].forEach(side=>column(side*3.5,-15,5.2));
    box('sand',0,.04,4,5,.1,5,Math.PI/4);
    box('emerald',0,.1,4,4.6,.05,4.6,Math.PI/4);
    add('disk','ivory',[0,.19,4],[1.8,.17,1.8]);
    add('disk','water',[0,.29,4],[1.6,.03,1.6]);
    add('disk','sand',[0,.5,4],[.55,.4,.55]);
    add('disk','water',[0,.72,4],[.8,.05,.8]);
  }
  return pieces;
}

/** Refines only the existing pilot's stations within their original radius and camera envelope. */
export function pilotStationPieces(position: RealmPoint, stationId: string, doors: {position: RealmPoint; yaw: number}[], columns: RealmPoint[]): PilotPiece[] {
  const items: PilotPiece[]=[];
  const add=(shape:PilotShape,surface:PilotSurface,p:RealmPoint,scale:RealmPoint,yaw=0)=>items.push({shape,surface,position:[position[0]+p[0],position[1]+p[1],position[2]+p[2]],scale,yaw,stationId});
  add('disk','sand',[0,.18,0],[2.8,.3,2.8]);add('disk','ivory',[0,.37,0],[2.65,.08,2.65]);
  add('disk','emerald',[0,.43,0],[2.4,.04,2.4]);
  columns.forEach(p=>{add('column','ivory',[p[0],1.55,p[2]],[.13,2.2,.13]);add('block','sand',[p[0],2.65,p[2]],[.38,.18,.38]);});
  add('disk','ivory',[0,2.78,0],[1.95,.25,1.95]);add('disk','sand',[0,2.94,0],[2,.07,2]);
  add('dome','emerald',[0,3,0],[1.65,1.05,1.65]);add('column','gold',[0,4.1,0],[.04,.14,.04]);
  doors.forEach(door=>add('arch','sand',door.position.map((n,i)=>i===1?.45:n) as RealmPoint,[1.08,1.02,.6],door.yaw));
  return items;
}
