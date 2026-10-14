import {verifyReleasedSnapshot} from '../src/lib/released-snapshot.ts';
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {verifyProductionPackage} from './verify-production-package.mjs';

const root=process.cwd(),id=Date.now().toString(),out=path.join(root,'artifacts/production-release'),reuse=process.argv.find(a=>a.startsWith('--from-build='))?.slice(13);
if(reuse&&!/^\d{13}$/.test(reuse))throw Error('INVALID_BUILD_REFERENCE');
const workspace=path.join(out,'workspaces',reuse??id),release=path.join(out,'releases',id);
fs.mkdirSync(workspace,{recursive:true});fs.mkdirSync(release,{recursive:true});
function copyTree(from,to,accept=()=>true){
 const links=[];
 function walk(source,target){fs.mkdirSync(target,{recursive:true});for(const entry of fs.readdirSync(source,{withFileTypes:true})){
  const a=path.join(source,entry.name),b=path.join(target,entry.name);if(!accept(a,entry))continue;
  if(entry.isSymbolicLink()){const real=fs.realpathSync(a);if(!real.startsWith(from+path.sep))throw Error('DEPENDENCY_LINK_OUTSIDE_TREE');links.push([path.join(to,path.relative(from,real)),b,fs.statSync(a).isDirectory()]);}
  else if(entry.isDirectory())walk(a,b);else fs.copyFileSync(a,b);
 }}walk(from,to);
 for(const [a,b,dir] of links)fs.symlinkSync(process.platform==='win32'?a:path.relative(path.dirname(b),a),b,dir?(process.platform==='win32'?'junction':'dir'):'file');
}
const excludedSource=/^app\/(?:dev(?:\/|$)|world\/prototypes(?:\/|$)|api\/(?:local-review|support)(?:\/|$))/;
let start=performance.now();
if(!reuse){
copyTree(path.join(root,'src'),path.join(workspace,'src'),a=>!excludedSource.test(path.relative(path.join(root,'src'),a).split(path.sep).join('/')));
copyTree(path.join(root,'database'),path.join(workspace,'database'),(a,e)=>e.isDirectory()?path.dirname(a)===path.join(root,'database')&&!['backups'].includes(e.name):/\.(ts|sql)$/.test(e.name));
copyTree(path.join(root,'public'),path.join(workspace,'public'));
for(const file of ['package.json','pnpm-lock.yaml','next.config.ts','next-env.d.ts','postcss.config.mjs'])if(fs.existsSync(path.join(root,file)))fs.copyFileSync(path.join(root,file),path.join(workspace,file));
const ts=JSON.parse(fs.readFileSync('tsconfig.json','utf8'));ts.include=['next-env.d.ts','src/app/**/*.ts','src/app/**/*.tsx','.next/types/**/*.ts'];ts.exclude=['node_modules'];fs.writeFileSync(path.join(workspace,'tsconfig.json'),JSON.stringify(ts,null,2));
console.log('Copying installed dependencies into an isolated build workspace (no install).');
copyTree(path.join(root,'node_modules'),path.join(workspace,'node_modules'));
start=performance.now();
const resourceFile=path.join(release,'build-resources.ndjson'),buildStart=performance.now();
const result=spawnSync(process.execPath,[path.join(workspace,'node_modules/next/dist/bin/next'),'build'],{cwd:workspace,env:{...process.env,NEXT_TELEMETRY_DISABLED:'1',NODE_OPTIONS:`--import=${pathToFileURL(path.join(root,'scripts/resource-probe.mjs')).href}`,QURANVERSE_RESOURCE_FILE:resourceFile,QURANVERSE_RELEASE_MODE:'public',QURANVERSE_LOCAL_PREVIEW:'',QURANVERSE_LOCAL_WORLDS:'',PAYPAL_SANDBOX_ENABLED:'false'},stdio:['ignore',fs.openSync(path.join(release,'build.log'),'w'),fs.openSync(path.join(release,'build-error.log'),'w')]});
if(result.status!==0)throw Error('PUBLIC_BUILD_FAILED: inspect build.log and build-error.log under '+release);
const samples=fs.readFileSync(resourceFile,'utf8').trim().split('\n').filter(Boolean).map(v=>JSON.parse(v)),last=new Map(),cpu=new Map();let peak=0;
for(const r of samples){last.set(r.pid,r);cpu.set(r.pid,Math.max(cpu.get(r.pid)??0,r.cpuUs));peak=Math.max(peak,[...last.values()].filter(v=>!v.exit&&r.time-v.time<1500).reduce((s,v)=>s+v.rss,0));}
fs.writeFileSync(path.join(release,'build-resources.json'),JSON.stringify({platform:process.platform,wallSeconds:(performance.now()-buildStart)/1000,cpuSeconds:[...cpu.values()].reduce((a,b)=>a+b,0)/1e6,sampledAggregatePeakRssMiB:peak/1048576,processes:cpu.size},null,2));
}else{
 function sameSources(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,e.name),relative=path.relative(path.join(root,'src'),file).split(path.sep).join('/');if(excludedSource.test(relative))continue;if(e.isDirectory())sameSources(file);else if(!fs.readFileSync(file).equals(fs.readFileSync(path.join(workspace,'src',relative))))throw Error('STALE_BUILD_SOURCE: '+relative);}}sameSources(path.join(root,'src'));
 for(const file of ['next.config.ts','package.json','pnpm-lock.yaml'])if(!fs.readFileSync(file).equals(fs.readFileSync(path.join(workspace,file))))throw Error('STALE_BUILD_CONFIG');
}
const standalone=path.join(workspace,'.next/standalone'),payload=path.join(release,'package');
copyTree(standalone,payload,a=>!a.endsWith('.map')&&!path.relative(standalone,a).split(path.sep).includes('node_modules'));
// Flatten the TRACED runtime packages only. Windows tar materializes junctions,
// otherwise breaking pnpm's dependency resolution after extraction.
// Refuse multiple versions rather than silently changing module resolution.
const packages=new Map(),store=path.join(standalone,'node_modules/.pnpm');
function collect(directory){for(const entry of fs.readdirSync(directory,{withFileTypes:true})){
 if(entry.isSymbolicLink()||!entry.isDirectory())continue;const file=path.join(directory,entry.name);
 if(entry.name.startsWith('@')){collect(file);continue;}const manifest=path.join(file,'package.json');if(!fs.existsSync(manifest))continue;
 const metadata=JSON.parse(fs.readFileSync(manifest,'utf8')),previous=packages.get(metadata.name);
 if(previous&&previous.version!==metadata.version)throw Error('RUNTIME_DEPENDENCY_VERSION_CONFLICT: '+metadata.name);
 packages.set(metadata.name,{file,version:metadata.version});
}}
for(const entry of fs.readdirSync(store,{withFileTypes:true}))if(entry.isDirectory()&&entry.name!=='node_modules'){const dir=path.join(store,entry.name,'node_modules');if(fs.existsSync(dir))collect(dir);}
for(const [name,{file}] of packages)copyTree(file,path.join(payload,'node_modules',name),a=>!a.endsWith('.map'));
copyTree(path.join(workspace,'.next/static'),path.join(payload,'.next/static'),a=>!a.endsWith('.map'));
copyTree(path.join(workspace,'public'),path.join(payload,'public'));
// Standalone runs from __dirname. Do not distribute build-host usernames/paths.
const portableConfig=config=>{
 config.outputFileTracingRoot='.';
 if(config.repoRoot)config.repoRoot='.';
 if(config.turbopack?.root)config.turbopack.root='.';
 return config;
};
const requiredFiles=path.join(payload,'.next/required-server-files.json');
const required=JSON.parse(fs.readFileSync(requiredFiles,'utf8'));
required.appDir='.';required.relativeAppDir='';portableConfig(required.config);
fs.writeFileSync(requiredFiles,JSON.stringify(required));
const startupFile=path.join(payload,'server.js'),startup=fs.readFileSync(startupFile,'utf8');
const configLine=/^const nextConfig = (\{[^\n]*\});?$/m;
const embedded=configLine.exec(startup);if(!embedded)throw Error('UNRECOGNIZED_STANDALONE_CONFIG');
fs.writeFileSync(startupFile,startup.replace(configLine,'const nextConfig = '+JSON.stringify(portableConfig(JSON.parse(embedded[1])))));
// Rebuild only the independently verified existing release; no private approvals in CI.
const snapshot=fs.readFileSync('release-input/quran.json');verifyReleasedSnapshot(snapshot,fs.readFileSync('release-input/tanzil-uthmani-v1.1.txt'));
fs.mkdirSync(path.join(payload,'release-content'));fs.writeFileSync(path.join(payload,'release-content/quran.json'),snapshot);
const inspection=verifyProductionPackage(payload);fs.writeFileSync(path.join(release,'package-manifest.json'),JSON.stringify(inspection,null,2));
const archive=path.join(release,`quranverse-${process.platform}-${id}.tar.gz`);
const tar=spawnSync('tar',['-czf',archive,'-C',payload,'.'],{encoding:'utf8'});if(tar.status!==0)throw Error('ARCHIVE_CREATION_FAILED');
const extracted=path.join(release,'archive-verified');fs.mkdirSync(extracted);if(spawnSync('tar',['-xzf',archive,'-C',extracted]).status!==0)throw Error('ARCHIVE_EXTRACTION_FAILED');
const verified=verifyProductionPackage(extracted);if(JSON.stringify(inspection.manifest)!==JSON.stringify(verified.manifest))throw Error('ARCHIVE_ROUND_TRIP_MISMATCH');
const summary={workspace,release,package:extracted,archive,sha256:crypto.createHash('sha256').update(fs.readFileSync(archive)).digest('hex'),archiveBytes:fs.statSync(archive).size,files:inspection.files,runtimeBytes:inspection.bytes,buildId:inspection.buildId,platform:process.platform,node:process.version,reusedVerifiedBuild:!!reuse,buildAndPackageSeconds:(performance.now()-start)/1000,runtimePackages:[...packages.keys()],authorizedQuran:fs.existsSync(path.join(payload,'release-content/quran.json')),linuxValidated:false};
fs.writeFileSync(path.join(out,'latest.json'),JSON.stringify(summary,null,2));fs.writeFileSync(path.join(release,'release.json'),JSON.stringify(summary,null,2));console.log(JSON.stringify(summary,null,2));
