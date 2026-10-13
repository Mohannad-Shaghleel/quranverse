import {test} from 'node:test';
import assert from 'node:assert/strict';
import {en,type MessageKey} from '../src/lib/i18n/messages.ts';
import {i18n,translate,surahCount} from '../src/lib/i18n/core.ts';
import {localeHref,publicPage,stripLocale,routeLocale} from '../src/lib/i18n/routing.ts';
import {surahs} from '../src/lib/surahs.ts';
import {juzDistricts,mosqueJuzJourney,juzJourney} from '../src/lib/juz-exploration.ts';
import {pilotJourney} from '../src/lib/journey-catalog.ts';
import {prototypeWorld} from '../src/lib/local-world-prototypes.ts';
test('every interface message has an English translation and matching named parameters',()=>{
 for(const [key,value] of Object.entries(en)){
  assert.ok(value.trim());assert.ok(!/[\u0600-\u06ff]/.test(value),key);
  const params=(s:string)=>[...s.matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort();assert.deepEqual(params(value),params(key),key);
  const values=Object.fromEntries(params(key).map(k=>[k,'X']));
  assert.equal(translate('ar',key as MessageKey,values),key.replace(/\{\w+\}/g,'X'));
  assert.ok(translate('en',key as MessageKey,values));
 }
 assert.throws(()=>translate('en','مبنى الجزء {p0}'),/Missing message parameter/);
 assert.throws(()=>i18n('en').tr('نص غير مدرج في الواجهة'),/Missing interface label/);
});
test('all 114 Surah labels, 30 Juz journeys, districts and five worlds translate without changing data',()=>{
 const {tr}=i18n('en');for(const s of surahs)assert.equal(tr(s.name),s.englishName);
 const journeys=[mosqueJuzJourney(),pilotJourney,...Array.from({length:30},(_,i)=>juzJourney(i+1)!),...[1,2,18,55].map(id=>prototypeWorld(id)!.journey)];
 for(const journey of journeys){const snapshot=JSON.stringify(journey);for(const label of [journey.title,journey.description,...journey.stations.flatMap(s=>[s.title,s.purpose])])assert.ok(!/[\u0600-\u06ff]/.test(tr(label)),label);assert.equal(JSON.stringify(journey),snapshot);}
 for(const d of juzDistricts)assert.ok(!/[\u0600-\u06ff]/.test(tr(d.label)));
});
test('localized navigation preserves queries and fragments; legacy links always select Arabic',()=>{
 for(const locale of ['ar','en'] as const)for(const url of ['/surah/2?ayah=255&page=42#ayah-2-255','/world/surah/2?from=juz&juz=3&view=2d','/world/mosque?juz=30','/#atlas']){
  const href=localeHref(url,locale);assert.equal(routeLocale(href),locale);assert.equal(stripLocale(href.split(/[?#]/)[0]),url.split(/[?#]/)[0]);assert.equal(href.slice(href.search(/[?#]/)),url.slice(url.search(/[?#]/)));
  assert.equal(localeHref(href,locale),href);
 }
 assert.equal(routeLocale('/surah/2'),'ar');assert.equal(localeHref('/en/surah/1','ar'),'/ar/surah/1');
});
test('public locale whitelist cannot rewrite private, financial or malformed routes',()=>{
 for(const p of ['/dev/tadabbur','/api/support/orders','/api/reader/corpus','/api/local-review/tafsir','/.env.local','/world/prototypes','/en/dev/tadabbur','//evil.test','/surah/0','/surah/115','/world/juz/31','/world/surah/4','/en/en/surah/1','/%2e%2e/dev/tadabbur'])assert.equal(publicPage(p),false,p);
 assert.equal(localeHref('https://tanzil.net/docs/Text_License','en'),'https://tanzil.net/docs/Text_License');
});
test('Arabic and English plural categories and locale numbers',()=>{
 assert.deepEqual([0,1,2,3,11,114].map(n=>surahCount('ar',n)),['لا سور','سورة واحدة','سورتان','٣ سور','١١ سورة','١١٤ سورة']);
 assert.deepEqual([0,1,2].map(n=>surahCount('en',n)),['No Surahs','1 Surah','2 Surahs']);
 assert.equal(i18n('en').tr('مبنى الجزء ٣٠'),'Juz 30 building');assert.equal(i18n('ar').tr('مبنى الجزء ٣٠'),'مبنى الجزء ٣٠');
});
