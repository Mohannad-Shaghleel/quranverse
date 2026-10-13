import test from 'node:test';
import assert from 'node:assert/strict';
import { surahWorldRegistry, availableLocalWorlds, mosqueJourney, portalRoute, mosqueReturnRoute, worldsForPortalPage } from '../src/lib/surah-world-registry.ts';
import { surahs } from '../src/lib/surahs.ts';
import { prototypeWorld } from '../src/lib/local-world-prototypes.ts';
test('registry contains only five implemented local worlds, catalog identities and unique portals', () => {
 assert.deepEqual(surahWorldRegistry.map(w=>w.surahId),[1,2,3,18,55]);
 assert.equal(new Set(surahWorldRegistry.map(w=>w.worldId)).size,5);
 assert.equal(new Set(surahWorldRegistry.map(w=>w.portal.id)).size,5);
 assert.equal(availableLocalWorlds(false).length,0);
 assert.equal(availableLocalWorlds(true).length,5);
 for(const w of surahWorldRegistry){assert.equal(w.name,surahs[w.surahId-1].name);assert.equal(w.route,`/world/surah/${w.surahId}`);assert.equal(w.reviewStatus,'unreviewed');assert.equal(w.publicationStatus,'TEST_ONLY');assert.equal(w.availability,'local-only');assert.ok(w.portal.position.every(Number.isFinite));if(w.surahId!==3)assert.equal(w.environment,prototypeWorld(w.surahId)?.environment);}
});
test('portal routes restore selected portal and 2D mode without enabling server gate',()=>{
 for(const w of surahWorldRegistry){assert.equal(portalRoute(w),`${w.route}?from=mosque`);assert.equal(portalRoute(w,true),`${w.route}?from=mosque&view=2d`);assert.equal(mosqueReturnRoute(w.surahId,true),`/world/mosque?portal=${w.surahId}&view=2d`);}
 assert.equal(mosqueJourney.stations.length,5);for(const s of mosqueJourney.stations){assert.equal(s.content,null);assert.equal(s.contentStatus,'pending');assert.deepEqual(s.verseReferences,[]);assert.deepEqual(s.tafsirReferences,[]);assert.ok(surahWorldRegistry.some(w=>w.portal.id===s.id&&w.surahId===s.surahId));}
});

test('future registry pages stay bounded to five mounted portals, including the last page',()=>{
 const entries=Array.from({length:114},(_,i)=>({...surahWorldRegistry[0],surahId:i+1}));
 assert.equal(worldsForPortalPage(0,entries).length,5);assert.equal(worldsForPortalPage(22,entries).length,4);assert.equal(worldsForPortalPage(23,entries).length,0);
 assert.equal(worldsForPortalPage(-1,entries)[0].surahId,1);assert.equal(worldsForPortalPage(1,entries)[0].surahId,6);
});
