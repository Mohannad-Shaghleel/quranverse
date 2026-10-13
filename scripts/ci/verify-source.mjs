import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
const expected=JSON.parse(fs.readFileSync('ci/upload-manifest.json','utf8'));
const records=[];const hash=b=>createHash('sha256').update(b).digest('hex');
function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){
 const file=path.join(dir,e.name),name=file.split(path.sep).join('/').replace(/^\.\//,'');
 if(['.git','node_modules','.next','artifacts','test-results','playwright-report'].includes(name))continue;
 if(e.isSymbolicLink())throw Error('SOURCE_SYMLINK_FORBIDDEN');
 if(e.isDirectory())walk(file);else if(name!=='ci/upload-manifest.json'){const b=fs.readFileSync(file);records.push({path:name,bytes:b.length,sha256:hash(b)});}
}}walk('.');records.sort((a,b)=>a.path.localeCompare(b.path,'en'));
if(JSON.stringify(records)!==JSON.stringify(expected.files))throw Error('UPLOAD_MANIFEST_MISMATCH');
if(expected.privateRepositoryRequired!==true||expected.ownerApprovalRequired!==true)throw Error('PRIVATE_APPROVAL_GATE_MISSING');
console.log(JSON.stringify({manifestVerified:true,files:records.length,bytes:records.reduce((n,f)=>n+f.bytes,0)}));
