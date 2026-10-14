import {headers} from 'next/headers';
import {i18n} from './core';
import {isLocale} from './routing';
import {buildPageMetadata} from '../seo';
export async function getI18n(){const value=(await headers()).get('x-qv-locale');return i18n(isLocale(value)?value:'ar');}
export async function pageMetadata(path:string,title:string,description?:string){
 const {locale,t}=await getI18n();description??=t('مساحة للتدبّر والمعرفة');
 return buildPageMetadata(path,locale,{title,description});
}
