'use client';
import {createContext,useContext,useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import NextLink from 'next/link';
import {usePathname as useNextPathname,useRouter as useNextRouter,useSearchParams} from 'next/navigation';
import {i18n} from '@/lib/i18n/core';
import {localeHref,stripLocale,routeLocale,type Locale} from '@/lib/i18n/routing';
import type {ComponentProps} from 'react';
const Context=createContext<{locale:Locale;setLocale:(locale:Locale)=>void;snapshots:Map<string,unknown>}>({locale:'ar',setLocale:()=>{},snapshots:new Map()});
export function LocaleProvider({locale:initial,children}:{locale:Locale;children:ReactNode}){
 const [locale,setLocale]=useState(initial);
 const snapshots=useRef(new Map<string,unknown>()).current;
 const pathname=useNextPathname();
 useEffect(()=>setLocale(routeLocale(pathname)),[pathname]);
 useEffect(()=>{document.documentElement.lang=locale;document.documentElement.dir=locale==='ar'?'rtl':'ltr';},[locale]);
 return <Context.Provider value={useMemo(()=>({locale,setLocale,snapshots}),[locale,snapshots])}>{children}</Context.Provider>;
}
/** One in-memory handoff during a language navigation; never writes saved progress. */
export function useLocaleHandoff<T>(key:string,capture:()=>T){
 const {snapshots}=useContext(Context),latest=useRef(capture);latest.current=capture;
 const [restored]=useState(()=>snapshots.get(key) as T|undefined);
 useEffect(()=>{snapshots.delete(key);const save=()=>snapshots.set(key,latest.current());window.addEventListener('qv:locale-change',save);return()=>window.removeEventListener('qv:locale-change',save);},[key,snapshots]);
 return restored;
}
export const useI18n=()=>i18n(useContext(Context).locale);
export function SkipLink(){const {t}=useI18n();return <a className="skip-link" href="#main-content">{t('تجاوز إلى المحتوى')}</a>;}
export function Link({href,...props}:ComponentProps<typeof NextLink>){const {locale}=useContext(Context);return <NextLink {...props} href={typeof href==='string'?localeHref(href,locale):href}/>;}
export default Link;
export const usePathname=()=>stripLocale(useNextPathname());
export function useRouter(){const router=useNextRouter(),{locale}=useContext(Context);return {...router,push:(href:string)=>router.push(localeHref(href,locale)),replace:(href:string)=>router.replace(localeHref(href,locale))};}
export function LanguageSwitcher(){
 const {locale,setLocale}=useContext(Context),path=useNextPathname(),router=useNextRouter();const next=locale==='ar'?'en':'ar';
 const query=useSearchParams().toString();const [hash,setHash]=useState('');useEffect(()=>setHash(location.hash),[path,query]);
 return <a className="language-switch" href={localeHref(stripLocale(path)+(query?'?'+query:'')+hash,next)} hrefLang={next} lang={next} aria-label={locale==='ar'?'Switch interface to English':'تغيير لغة الواجهة إلى العربية'} onClick={event=>{
  if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  event.preventDefault();const href=localeHref(location.pathname+location.search+location.hash,next);
  try{localStorage.setItem('quranverse.interface-locale.v1',next);}catch{/* Optional preference; URLs remain authoritative. */}
  window.dispatchEvent(new Event('qv:locale-change'));
  setLocale(next);router.push(href);
 }}>{locale==='ar'?'English':'العربية'}</a>;
}
