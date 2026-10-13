import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {spawn} from 'node:child_process';import {pathToFileURL} from 'node:url';
const out=path.resolve('artifacts/production-release'),latest=JSON.parse(fs.readFileSync(path.join(out,'latest.json'),'utf8')),raw=path.join(out,`resources-${Date.now()}.ndjson`),probe=pathToFileURL(path.resolve('scripts/resource-probe.mjs')).href;
const report={host:{platform:os.platform(),node:process.version,cpu:os.cpus()[0].model,logicalCpus:os.cpus().length,totalMemory:os.totalmem()},archiveBuildId:latest.buildId,observations:[]};
function metrics(){const entries=fs.existsSync(raw)?fs.readFileSync(raw,'utf8').trim().split('\n').filter(Boolean).map(s=>JSON.parse(s)):[],last=new Map(),cpu=new Map();let peak=0;for(const r of entries){last.set(r.pid,r);cpu.set(r.pid,Math.max(cpu.get(r.pid)??0,r.cpuUs));peak=Math.max(peak,[...last.values()].filter(v=>!v.exit&&r.time-v.time<1500).reduce((s,v)=>s+v.rss,0));}return{cpuSeconds:[...cpu.values()].reduce((a,b)=>a+b,0)/1e6,sampledPeakRssMiB:peak/1048576,rssMiB:[...last.values()].filter(v=>!v.exit).reduce((s,v)=>s+v.rss,0)/1048576,processes:cpu.size};}
const log=fs.openSync(path.join(out,'resource-server.log'),'w'),t=performance.now();
const child=spawn(process.execPath,['server.js'],{cwd:latest.package,env:{...process.env,NODE_ENV:'production',HOSTNAME:'127.0.0.1',PORT:'3013',NODE_OPTIONS:`--import=${probe}`,QURANVERSE_RESOURCE_FILE:raw},stdio:['ignore',log,log]});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
try{
 for(let i=0;i<100;i++){try{const r=await fetch('http://127.0.0.1:3013/support');await r.arrayBuffer();if(r.ok)break;}catch{}if(i===99)throw Error('SERVER_TIMEOUT');await wait(100);}
 report.coldStartToSupportMs=performance.now()-t;const before=metrics();await wait(5000);const after=metrics();report.idle={seconds:5,cpuSeconds:after.cpuSeconds-before.cpuSeconds,rssMiB:after.rssMiB};
 for(const [label,base,url,status] of [['public-home','http://127.0.0.1:3013','/',200],['public-juz','http://127.0.0.1:3013','/world/juz/30?view=2d',200],['public-reader','http://127.0.0.1:3013','/surah/2?ayah=255',200]]){
  await(await fetch(base+url)).arrayBuffer();
  for(const concurrency of [1,5,10,20]){const results=await Promise.all(Array.from({length:concurrency},async()=>{const at=performance.now();const r=await fetch(base+url,{signal:AbortSignal.timeout(20000)});return{status:r.status,bytes:(await r.arrayBuffer()).byteLength,ms:performance.now()-at};}));results.sort((a,b)=>a.ms-b.ms);report.observations.push({label,concurrency,requests:results.length,errors:results.filter(r=>r.status!==status).length,decodedBytes:results[0].bytes,p95Ms:results[Math.ceil(results.length*.95)-1].ms});}
 }
 const response=await fetch('http://127.0.0.1:3013/api/reader/corpus');report.backgroundCorpus={status:response.status,decodedBytes:(await response.arrayBuffer()).byteLength};report.publicRuntime=metrics();fs.writeFileSync(path.join(out,'resource-results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{child.kill();fs.closeSync(log);}
