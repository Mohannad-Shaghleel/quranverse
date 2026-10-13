import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {juzArtEnvironment,juzArtFamilies} from '../src/lib/juz-art-environments.ts';
import {juzJourney,implementedJuzBuildings} from '../src/lib/juz-exploration.ts';
import {juzInteriorConnections,juzInteriorEntrance} from '../src/lib/juz-architecture.ts';
import {pilotStationPieces} from '../src/lib/architectural-pilot.ts';
import {stationDoors,stationColumns,REALM_CAMERA_FLOOR} from '../src/lib/realm-geometry.ts';

test('29 deterministic original interiors cover six existing districts with bounded shared batches',()=>{
  const signatures=new Set<string>(),families=new Set<string>();
  for(let id=2;id<=30;id++){
    const journey=juzJourney(id)!,before=structuredClone(journey.stations);
    families.add(juzArtFamilies[implementedJuzBuildings[id-1].districtId]);
    for(const low of [false,true]){
      const pieces=juzArtEnvironment(id,journey.stations,low);
      assert.deepEqual(pieces,juzArtEnvironment(id,journey.stations,low));
      assert.ok(new Set(pieces.map(p=>p.shape+':'+p.surface)).size<=18);
      for(const p of pieces){
        assert.ok(p.position.every(Number.isFinite)&&p.scale.every(n=>Number.isFinite(n)&&n>0));
        const top=p.position[1]+p.scale[1]*(p.shape==='arch'?2.1:p.shape==='dome'||p.shape==='leaf'?1:.5);
        assert.ok(top<REALM_CAMERA_FLOOR,`Juz${id} ${p.shape} top${top}`);
        // Raised decoration stays clear of every existing pavilion's footprint.
        if(top>.5){
          const halfX=(p.shape==='block'?.5:1)*p.scale[0],halfZ=(p.shape==='block'?.5:p.shape==='arch'?.16:1)*p.scale[2];
          const hx=Math.abs(Math.cos(p.yaw))*halfX+Math.abs(Math.sin(p.yaw))*halfZ;
          const hz=Math.abs(Math.sin(p.yaw))*halfX+Math.abs(Math.cos(p.yaw))*halfZ;
          for(const s of journey.stations)assert.ok(Math.hypot(Math.max(0,Math.abs(s.position[0]-p.position[0])-hx),Math.max(0,Math.abs(s.position[2]-p.position[2])-hz))>=2.8,`Juz${id} ${p.shape} obstructs ${s.id}`);
        }
      }
      if(!low)signatures.add(createHash('sha256').update(JSON.stringify(pieces)).digest('hex'));
    }
    assert.deepEqual(journey.stations,before);
    assert.ok(juzArtEnvironment(id,journey.stations,true).length<juzArtEnvironment(id,journey.stations,false).length);
    const entry=juzInteriorEntrance(journey.stations),portal=juzArtEnvironment(id,journey.stations,false).find(p=>p.shape==='arch')!;
    assert.equal(portal.yaw,Math.PI/2);assert.equal(portal.position[2],entry[2]);
  }
  assert.equal(signatures.size,29);assert.equal(families.size,6);
  assert.throws(()=>juzArtEnvironment(1,juzJourney(1)!.stations,false));
  assert.throws(()=>juzArtEnvironment(31,[],false));
});
test('all expanded station doors retain actual corridor tangents, IDs and navigation footprints',()=>{
  for(let id=2;id<=30;id++){
    const stations=juzJourney(id)!.stations,links=juzInteriorConnections(stations);
    for(const station of stations){
      const doors=stationDoors(station,links),pieces=pilotStationPieces(station.position,station.id,doors,stationColumns(doors));
      assert.ok(pieces.every(p=>p.stationId===station.id&&p.scale[0]<=2.8&&p.scale[2]<=2.8));
      const portals=pieces.filter(p=>p.shape==='arch');assert.equal(portals.length,doors.length);
      doors.forEach((door,i)=>{assert.equal(portals[i].yaw,door.yaw);assert.equal(portals[i].position[0],station.position[0]+door.position[0]);assert.equal(portals[i].position[2],station.position[2]+door.position[2]);});
    }
  }
});
