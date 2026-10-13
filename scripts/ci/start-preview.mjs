import fs from 'node:fs';import {spawn} from 'node:child_process';
const latest=JSON.parse(fs.readFileSync('artifacts/production-release/latest.json','utf8'));
const child=spawn(process.execPath,['server.js'],{cwd:latest.package,env:{...process.env,NODE_ENV:'production',HOSTNAME:'127.0.0.1',PORT:'3014'},stdio:'inherit'});
for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>child.kill(signal));
child.on('exit',code=>process.exit(code??1));
