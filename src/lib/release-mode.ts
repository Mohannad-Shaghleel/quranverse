/** Frozen by next.config at build time. Runtime preview flags cannot reopen a public build. */
export function isPublicRelease(){return process.env.QURANVERSE_RELEASE_MODE==='public';}
export function publicSiteOrigin(value=process.env.QURANVERSE_SITE_ORIGIN){
 if(!value)return null;
 try{const url=new URL(value);return url.protocol==='https:'&&url.origin===value&&!url.username&&!url.password&&!/^(localhost|127\.|0\.|\[|\d+\.\d+\.\d+\.\d+$)/.test(url.hostname)&&url.hostname.includes('.')?value:null;}catch{return null;}
}
/** No domain or canonical URL is invented before the owner configures HTTPS. */
export function canonicalMetadata(path:string){const origin=publicSiteOrigin();return origin?{alternates:{canonical:origin+path}}:{};}
