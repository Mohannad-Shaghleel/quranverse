import { ReaderLinksProvider } from '@/components/reader-link';
import type { Metadata } from 'next';
import { Shell } from '@/components/shell';
import { localReaderLinksEnabled, readerLink } from '@/lib/local-reader-link';
import './globals.css';
import './i18n.css';
import {publicSiteOrigin} from '@/lib/release-mode';
import {LocaleProvider,SkipLink} from '@/components/i18n';
import {getI18n,pageMetadata} from '@/lib/i18n/server';
import {SeoStructuredData} from '@/components/seo-structured-data';
export async function generateMetadata():Promise<Metadata>{const {t}=await getI18n(),origin=publicSiteOrigin();return {...await pageMetadata('/',t('أطلس القرآن الكريم'),t('مساحة للتدبّر والمعرفة')),metadataBase:origin?new URL(origin):null};}
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const review=await localReaderLinksEnabled();
  const {locale,dir,t}=await getI18n();
  return <html lang={locale} dir={dir}><head>{['IBM-Plex-Sans-Arabic-Regular.woff2','IBM-Plex-Sans-Arabic-Medium.woff2','IBM-Plex-Sans-Arabic-SemiBold.woff2'].map(font=><link key={font} rel="preload" href={`/fonts/${font}`} as="font" type="font/woff2" crossOrigin="anonymous"/>)}<link rel="preload" href="/fonts/Amiri-Regular.ttf" as="font" type="font/ttf" crossOrigin="anonymous"/></head><body><SeoStructuredData/><LocaleProvider locale={locale}><SkipLink/><ReaderLinksProvider localReview={review}><Shell readerHref={review?readerLink(1,1,true):'/surah/1'}>{children}</Shell></ReaderLinksProvider></LocaleProvider></body></html>;
}
