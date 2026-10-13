import {notFound} from 'next/navigation';
import {headers} from 'next/headers';
import {isLocale,publicPage,stripLocale} from '@/lib/i18n/routing';
export default async function LocalizedLayout({params,children}:{params:Promise<{locale:string}>;children:React.ReactNode}){if(!isLocale((await params).locale)||!publicPage(stripLocale((await headers()).get('x-qv-pathname')??'')))notFound();return children;}
