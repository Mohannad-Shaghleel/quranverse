import type {MetadataRoute} from 'next';
import {publicSiteOrigin} from '@/lib/release-mode';
import {localeHref} from '@/lib/i18n/routing';
// No invented production domain. robots/noindex remain closed before launch approval.
export default function sitemap():MetadataRoute.Sitemap{const origin=publicSiteOrigin();if(!origin)return[];const paths=['/','/sources','/support','/world/mosque',...Array.from({length:114},(_,i)=>`/surah/${i+1}`),...Array.from({length:30},(_,i)=>`/world/juz/${i+1}`),...[1,2,3,18,55].map(id=>`/world/surah/${id}`)];return paths.flatMap(path=>(['ar','en'] as const).map(locale=>({url:origin+localeHref(path,locale),alternates:{languages:{ar:origin+localeHref(path,'ar'),en:origin+localeHref(path,'en')}}})));}
