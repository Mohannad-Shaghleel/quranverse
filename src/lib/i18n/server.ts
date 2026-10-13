import {headers} from 'next/headers';
import {i18n} from './core';
import {isLocale,localeHref} from './routing';
import {publicSiteOrigin} from '../release-mode';
export async function getI18n(){const value=(await headers()).get('x-qv-locale');return i18n(isLocale(value)?value:'ar');}
export async function pageMetadata(path:string,title:string,description?:string){
 const {locale,t}=await getI18n(),origin=publicSiteOrigin();description??=t('مساحة للتدبّر والمعرفة');
 return {title,...(description?{description}:{}),...(origin?{alternates:{canonical:origin+localeHref(path,locale),languages:{ar:origin+localeHref(path,'ar'),en:origin+localeHref(path,'en')}}}:{}),openGraph:{title,description,locale:locale==='ar'?'ar_AE':'en_US',alternateLocale:locale==='ar'?'en_US':'ar_AE',siteName:'QuranVerse',images:[{url:`/${locale}/opengraph-image`,width:1200,height:630,alt:'QuranVerse'}]},robots:{index:false,follow:false}};
}
