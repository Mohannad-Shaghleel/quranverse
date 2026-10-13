export const locales=['ar','en'] as const;
export type Locale=typeof locales[number];
export const isLocale=(value:unknown):value is Locale=>value==='ar'||value==='en';
export function routeLocale(path:string):Locale{return /^\/en(?:[/?#]|$)/.test(path)?'en':'ar';}
export function stripLocale(path:string){return path.replace(/^\/(?:ar|en)(?=\/|$)/,'')||'/';}
/** Only known PUBLIC page paths may be localized. API and private paths stay unprefixed. */
export function publicPage(path:string){return /^\/$|^\/(?:sources|support|knowledge|world)(?:\/)?$|^\/opengraph-image$|^\/surah\/(?:[1-9]|[1-9]\d|10\d|11[0-4])$|^\/world\/mosque$|^\/world\/juz\/(?:[1-9]|[12]\d|30)$|^\/world\/surah\/(?:1|2|3|18|55)$/.test(path);}
export function localeHref(href:string,locale:Locale){
 if(!href.startsWith('/')||href.startsWith('//'))return href;
 const split=href.search(/[?#]/),path=stripLocale(split<0?href:href.slice(0,split)),tail=split<0?'':href.slice(split);
 return publicPage(path)?`/${locale}${path==='/'?'':path}${tail}`:href;
}
