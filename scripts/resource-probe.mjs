import {appendFileSync} from 'node:fs';
// Measurements only: no requests, provider calls, environment dumps or application data.
const file=process.env.QURANVERSE_RESOURCE_FILE;
if(file){const sample=exit=>{const u=process.resourceUsage();appendFileSync(file,JSON.stringify({time:Date.now(),pid:process.pid,ppid:process.ppid,rss:process.memoryUsage().rss,cpuUs:u.userCPUTime+u.systemCPUTime,exit})+'\n');};sample(false);setInterval(()=>sample(false),250).unref();process.on('exit',()=>sample(true));}
