import {headers} from 'next/headers';
import {isLocale} from '@/lib/i18n/routing';
import {pageStructuredData,serializeStructuredData} from '@/lib/seo';
export async function SeoStructuredData(){
 const h=await headers(),locale=h.get('x-qv-locale'),query=new URLSearchParams(h.get('x-qv-search')??'');
 if(!isLocale(locale)||query.has('review'))return null;
 const graph=pageStructuredData(h.get('x-qv-pathname')??'',locale);
 // Only our typed public route metadata is serialized; no source HTML or user text.
 return graph?<script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeStructuredData(graph)}}/>:null;
}
