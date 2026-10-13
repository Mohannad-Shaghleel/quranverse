import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

const forbidden=/(^|\/)(?:\.env[^/]*|\.payments|\.safety-backups|preview-data|artifacts|backups|docs|tests|skills)(\/|$)|\.(?:sqlite(?:-wal|-shm)?|db|pdf|zip|map|webm|mp4|pem|key|pfx|p12|log|ndjson)$/i;
const privateRoute=/(^|\/)\.next\/server\/app\/(?:dev|world\/prototypes|api\/(?:local-review|support))(\/|\.|$)/;
export function verifyProductionPackage(folder){
 const root=fs.realpathSync(folder),files=[];
 function walk(dir,ancestors=[]){const realDir=fs.realpathSync(dir);if(ancestors.includes(realDir))throw Error('CYCLIC_PACKAGE_LINK');for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
  const absolute=path.join(dir,entry.name),name=path.relative(root,absolute).split(path.sep).join('/');
  if(forbidden.test(name)||privateRoute.test(name))throw Error(`PROHIBITED_PACKAGE_PATH: ${name}`);
  if(name.startsWith('release-content/')&&name!=='release-content/quran.json')throw Error(`UNEXPECTED_PUBLICATION_FILE: ${name}`);
  const real=fs.realpathSync(absolute);if(real!==root&&!real.startsWith(root+path.sep))throw Error(`ESCAPING_PACKAGE_LINK: ${name}`);
  if(entry.isDirectory()||entry.isSymbolicLink()&&fs.statSync(absolute).isDirectory())walk(absolute,[...ancestors,realDir]);else{const bytes=fs.readFileSync(absolute);files.push({path:name,bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')});
   if(/\.(?:js|json|html|rsc)$/.test(name)&&/test-only-mapping-3-190|TEST_ONLY_MAPPING_3_190|corpus\/index\.json/.test(bytes.toString('utf8')))throw Error(`PRIVATE_MAPPING_PAYLOAD: ${name}`);
   if(/\.(?:js|json)$/.test(name)&&/sandbox\.paypal\.com|api-m\.paypal\.com|paypal\.com\/web-sdk|paypalobjects\.com/.test(bytes.toString('utf8')))throw Error(`PAYMENT_RUNTIME_PAYLOAD: ${name}`);
  }
 }}walk(root);
 for(const required of ['server.js','package.json','.next/BUILD_ID'])if(!fs.existsSync(path.join(root,required)))throw Error('MISSING_RUNTIME_FILE: '+required);
 for(const name of fs.readdirSync(root))if(!['server.js','package.json','node_modules','.next','public','release-content'].includes(name))throw Error('UNEXPECTED_RUNTIME_ROOT: '+name);
 files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
 return{platform:process.platform,node:process.version,files:files.length,bytes:files.reduce((n,f)=>n+f.bytes,0),buildId:fs.readFileSync(path.join(root,'.next/BUILD_ID'),'utf8').trim(),manifest:files};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{const report=verifyProductionPackage(path.resolve(process.argv[2]));if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(report,null,2));console.log(JSON.stringify({...report,manifest:undefined}));}catch(error){console.error(error.message);process.exitCode=1;}
}
