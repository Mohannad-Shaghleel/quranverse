import test from 'node:test';import assert from 'node:assert/strict';
import {seoRoutes,buildPageMetadata,buildSitemap,buildRobots,pageStructuredData,serializeStructuredData,canonicalPath,canIndex,siteSeoConfig,type SeoConfig} from '../src/lib/seo.ts';
import {surahs} from '../src/lib/surahs.ts';
// Synthetic policy inputs only; never used as deployment settings or contacted.
const approved:SeoConfig={origin:'https://qv-policy-fixture.net',indexingApproved:true};
const preview:SeoConfig={origin:null,indexingApproved:false};
test('all public Surahs have distinct bilingual metadata and reciprocal canonical alternates',()=>{
 const titles=new Set(),descriptions=new Set();for(const locale of ['ar','en'] as const)for(const s of surahs){
  const m=buildPageMetadata(`/surah/${s.id}?ayah=1&page=1`,locale,{title:'fallback',description:'fallback'},approved);
  const title=(m.title as {absolute:string}).absolute;assert.ok(title.includes(locale==='ar'?s.name:s.englishName));assert.ok(m.description!.includes(String(s.verses)));assert.ok(!titles.has(title));titles.add(title);assert.ok(!descriptions.has(m.description));descriptions.add(m.description);
  assert.equal((m.alternates as {canonical:string}).canonical,`${approved.origin}/${locale}/surah/${s.id}`);assert.equal(m.alternates?.languages?.ar,`${approved.origin}/ar/surah/${s.id}`);assert.equal(m.alternates?.languages?.en,`${approved.origin}/en/surah/${s.id}`);assert.deepEqual(m.robots,{index:true,follow:true});assert.equal(title.split('QuranVerse').length,2);
 }assert.equal(titles.size,228);assert.equal(descriptions.size,228);
});
test('canonical policy strips Reader state while rejecting private, malformed and foreign paths',()=>{
 for(const p of ['/en/surah/2?ayah=255&page=42#ayah-2-255','/surah/2/','/ar/surah/2'])assert.equal(canonicalPath(p),'/surah/2');
 for(const p of ['/api/reader/corpus','/dev/tadabbur','/artifacts/anything','/surah/01','/surah/115','//evil.net/surah/2','https://evil.net','/surah/2/../../dev','/knowledge'])assert.equal(canonicalPath(p),null);
});
test('sitemap lists exactly the approved routes, with no queries or invented modification dates',()=>{
 const sitemap=buildSitemap(approved);assert.equal(seoRoutes.length,153);assert.equal(sitemap.length,306);assert.equal(new Set(sitemap.map(r=>r.url)).size,306);assert.equal(canonicalPath('/world'),'/world/mosque');assert.ok(!sitemap.some(r=>r.url.endsWith('/world')));
 for(const row of sitemap){assert.ok(!row.url.includes('?'));assert.ok(!row.url.includes('#'));assert.equal(row.lastModified,undefined);assert.ok(!/api|dev\/|knowledge|\.sqlite|preview-data/.test(row.url));assert.equal(row.alternates?.languages?.['x-default'],row.alternates?.languages?.ar);}
});
test('indexing fails closed without both explicit build approval and a public HTTPS origin',()=>{
 for(const config of [preview,{...approved,indexingApproved:false},{...approved,origin:null},{...approved,origin:'http://unsafe.net'},{...approved,origin:'https://localhost'},{...approved,origin:'https://seo-fixture.invalid'},{...approved,origin:'https://www.example.com'}]){
  assert.equal(canIndex(config),false);assert.deepEqual(buildSitemap(config),[]);assert.deepEqual(buildRobots(config),{rules:{userAgent:'*',disallow:'/'}});assert.equal((buildPageMetadata('/','ar',{title:'',description:''},config).robots as {index:boolean}).index,false);
 }
 const r=buildRobots(approved);assert.equal(r.sitemap,approved.origin+'/sitemap.xml');assert.ok(JSON.stringify(r).includes('/dev/'));assert.ok(JSON.stringify(r).includes('/api/'));
});
test('review and unsupported pages never acquire canonical authority or indexing permission',()=>{
 const review=buildPageMetadata('/surah/2','ar',{title:'',description:''},approved,true);assert.equal(review.alternates,undefined);assert.deepEqual(review.robots,{index:false,follow:false,noarchive:true});
 assert.equal((buildPageMetadata('/dev/studio','en',{title:'Private',description:'Private'},approved).robots as {index:boolean}).index,false);
 assert.equal(pageStructuredData('/dev/studio','en',approved),null);assert.equal(pageStructuredData('/','ar',preview),null);
});
test('JSON-LD is valid route-matched data without authority, ratings or injection',()=>{
 for(const locale of ['ar','en'] as const)for(const r of seoRoutes){const data=pageStructuredData(r.path,locale,approved)!;const round=JSON.parse(serializeStructuredData(data));assert.equal(round['@context'],'https://schema.org');assert.equal(round['@graph'][1].url,approved.origin+'/'+locale+(r.path==='/'?'':r.path));assert.ok(['WebPage','CollectionPage'].includes(round['@graph'][1]['@type']));assert.equal(round['@graph'][1].inLanguage,locale);assert.ok(!/"(?:aggregateRating|review|author|datePublished)"\s*:/.test(JSON.stringify(round)));assert.deepEqual(round['@graph'].map((x:{'@type':string})=>x['@type']),['WebSite',r.kind,'BreadcrumbList']);}
 const malicious='</script><script>alert(1)</script>';const serialized=serializeStructuredData({name:malicious});assert.ok(!serialized.includes('<'));assert.equal(JSON.parse(serialized).name,malicious);
});
test('default local configuration remains closed in the absence of launch approval',()=>{const config=siteSeoConfig();assert.equal(config.indexingApproved,false);assert.deepEqual(buildSitemap(config),[]);});
