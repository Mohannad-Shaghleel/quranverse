import {en,type MessageKey} from './messages.ts';
import {surahs} from '../surahs.ts';
import {localeHref,type Locale} from './routing.ts';
export type Parameters=Record<string,string|number>;
export function translate(locale:Locale,key:MessageKey,params:Parameters={}){
 const pattern=locale==='ar'?key:en[key];
 if(typeof pattern!=='string')throw Error(`Missing interface message: ${key}`);
 return pattern.replace(/\{(\w+)\}/g,(_,name:string)=>{if(!(name in params))throw Error(`Missing message parameter: ${name}`);const value=params[name];return typeof value==='number'?formatNumber(locale,value):translateLabel(locale,value);});
}
export const formatNumber=(locale:Locale,value:number)=>new Intl.NumberFormat(locale==='ar'?'ar-EG':'en',{useGrouping:false}).format(value);
/** Explicit metadata labels only; caller must never pass verse/Tafsir text. */
export function translateLabel(locale:Locale,value:string):string{
 if(locale==='ar')return value;
 value=value.replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-0x660));
 if(!/[\u0600-\u06ff]/.test(value))return value;
 const surah=surahs.find(s=>s.name===value);if(surah)return surah.englishName;
 if(value in en)return translate(locale,value as MessageKey);
 for(const {key,pattern,names} of labelPatterns){const match=value.match(pattern);if(match)return translate(locale,key,Object.fromEntries(names.map((name,i)=>[name,match[i+1]])));}
 const prefix='TEST_ONLY · ';if(!value.startsWith(prefix)&&(prefix+value) in en)return translate(locale,(prefix+value) as MessageKey).slice(prefix.length);
 throw Error(`Missing interface label: ${value}`);
}
const escape=(value:string)=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const labelPatterns=(Object.keys(en) as MessageKey[]).filter(key=>key.includes('{')).map(key=>{const names=[...key.matchAll(/\{(\w+)\}/g)].map(match=>match[1]);return {key,names,pattern:new RegExp('^'+key.split(/\{\w+\}/).map(escape).join('(.+?)')+'$')};});
export function i18n(locale:Locale){return {locale,dir:locale==='ar'?'rtl' as const:'ltr' as const,href:(value:string)=>localeHref(value,locale),t:(key:MessageKey,params?:Parameters)=>translate(locale,key,params),tr:(value:string)=>translateLabel(locale,value),n:(value:number)=>formatNumber(locale,value)};}
const plurals={ar:{zero:'لا سور',one:'سورة واحدة',two:'سورتان',few:'{count} سور',many:'{count} سورة',other:'{count} سورة'},en:{zero:'No Surahs',one:'{count} Surah',two:'{count} Surahs',few:'{count} Surahs',many:'{count} Surahs',other:'{count} Surahs'}};
export function surahCount(locale:Locale,count:number){const category=count===0?'zero':new Intl.PluralRules(locale).select(count);return plurals[locale][category].replace('{count}',formatNumber(locale,count));}
