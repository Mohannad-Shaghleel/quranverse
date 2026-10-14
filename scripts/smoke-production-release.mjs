import fs from 'node:fs';import path from 'node:path';import {spawn} from 'node:child_process';import {verifyProductionPackage} from './verify-production-package.mjs';
const latest=JSON.parse(fs.readFileSync('artifacts/production-release/latest.json','utf8')),folder=latest.package;
verifyProductionPackage(folder);
const log=fs.openSync(path.join(latest.release,'smoke-server.log'),'w'),port=process.env.QURANVERSE_SMOKE_PORT??'3012';
// Deliberately hostile preview flags prove a public build stays frozen closed.
const child=spawn(process.execPath,['server.js'],{cwd:folder,env:{...process.env,NODE_ENV:'production',HOSTNAME:'127.0.0.1',PORT:port,QURANVERSE_LOCAL_PREVIEW:'visual-tadabbur',QURANVERSE_LOCAL_WORLDS:'test-only',PAYPAL_SANDBOX_ENABLED:'true'},stdio:['ignore',log,log]});
const base=`http://127.0.0.1:${port}`,results=[];
try{
 for(let i=0;i<100;i++){try{if((await fetch(base)).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));if(i===99)throw Error('SERVER_START_TIMEOUT');}
 const routes=['/','/sources','/support','/world/mosque?view=2d',...Array.from({length:30},(_,i)=>`/world/juz/${i+1}?view=2d`),...[1,2,3,18,55].map(id=>`/world/surah/${id}?view=2d`),...Array.from({length:114},(_,i)=>`/surah/${i+1}`)];
 for(const url of routes){const r=await fetch(base+url),text=await r.text();if(r.status!==200)throw Error('PUBLIC_ROUTE_FAILED: '+url);if(url==='/support'&&(!text.includes('https://ko-fi.com/quranverse')||/sandbox\.paypal\.com|paypal\.com\/web-sdk|<iframe/i.test(text)))throw Error('PUBLIC_SUPPORT_BOUNDARY_FAILED');if(url.startsWith('/surah/')&&!latest.authorizedQuran&&!text.includes('قارئ المصحف ينتظر اعتماد النشر'))throw Error('PENDING_READER_EXPOSED');results.push({url,status:r.status,bytes:Buffer.byteLength(text)});}
 for(const url of ['/dev/tadabbur','/dev/visual-tadabbur?author=1','/dev/mapping-review','/api/local-review/tafsir?review=1&surah=1&ayah=1','/api/local-review/quranenc-muyassar?review=1&surah=1&ayah=1','/api/support/config','/api/support/orders','/.env.local','/.payments/support.sqlite','/artifacts/quran-foundation/current.json','/surah/1?review=1','/api/reader/corpus?review=1']){const r=await fetch(base+url);if(r.status!==404)throw Error('PRIVATE_ROUTE_EXPOSED: '+url);results.push({url,status:r.status});}
 const corpus=await fetch(base+'/api/reader/corpus');if(corpus.status!==(latest.authorizedQuran?200:503))throw Error('PUBLIC_CORPUS_GATE_FAILED');
 fs.writeFileSync(path.join(latest.release,'smoke-results.json'),JSON.stringify({buildId:latest.buildId,platform:process.platform,providerOperations:0,results},null,2));console.log(JSON.stringify({passed:results.length,publicCorpusStatus:corpus.status,providerOperations:0,buildId:latest.buildId}));
 if(process.platform==='linux'){latest.linuxValidated=true;latest.linuxValidationScope='Linux build and HTTP smoke only; browser/content/HTTPS gates remain separate';for(const file of ['artifacts/production-release/latest.json',path.join(latest.release,'release.json')])fs.writeFileSync(file,JSON.stringify(latest,null,2));}
}finally{child.kill();fs.closeSync(log);}
