'use client';

import {createContext,useContext,type ReactNode} from 'react';
import Link from '@/components/i18n';
import type {ComponentProps} from 'react';
import {readerLink} from '@/lib/reader-route';

// Link presentation only. Reader and API routes enforce authorization independently.
const LocalReview=createContext(false);
export function ReaderLinksProvider({localReview,children}:{localReview:boolean;children:ReactNode}){
  return <LocalReview.Provider value={localReview}>{children}</LocalReview.Provider>;
}
export function useReadingHref(){
  const localReview=useContext(LocalReview);
  return (surah:number,ayah=1)=>readerLink(surah,ayah,localReview);
}
export function ReaderLink({surah,ayah=1,hash='',...props}:Omit<ComponentProps<typeof Link>,'href'>&{surah:number;ayah?:number;hash?:string}){
  const readingHref=useReadingHref();
  return <Link {...props} href={readingHref(surah,ayah)+hash}/>;
}
