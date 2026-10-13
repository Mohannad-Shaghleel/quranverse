import {getI18n,pageMetadata} from '@/lib/i18n/server';
import { localReaderLinksEnabled, readerLink } from '@/lib/local-reader-link';
import { notFound } from 'next/navigation';
import { RealmExplorer } from '@/components/realm/realm-explorer';
import { JuzDirectory, JuzSurahList } from '@/components/realm/juz-directory';
import { localWorldsEnabled } from '@/lib/local-world-prototypes';
import { juzForId } from '@/lib/juz-registry';
import { juzJourney } from '@/lib/juz-exploration';
import { surahWorldRegistry } from '@/lib/surah-world-registry';
import { surahs } from '@/lib/surahs';
import {canonicalMetadata} from '@/lib/release-mode';
export const dynamic = 'force-dynamic';
export async function generateMetadata({params}:{params:Promise<{id:string}>}){const {id}=await params,{t}=await getI18n();return pageMetadata('/world/juz/'+id,t('داخل مبنى الجزء {p0}',{p0:Number(id)}));}
export default async function JuzPage({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{view?:string;surah?:string}>}) {
 const {t,tr,n,locale,dir,href}=await getI18n();

 if (!localWorldsEnabled(process.env.QURANVERSE_LOCAL_WORLDS)) notFound();
 const [{id},{view,surah}] = await Promise.all([params,searchParams]);
 const juz=/^(?:[1-9]|[12]\d|30)$/.test(id)?juzForId(Number(id)):undefined;
 if(!juz) notFound();
 const review=await localReaderLinksEnabled();
 const flat=view==='2d', journey=juzJourney(juz.id);
 if(!journey) notFound();
 return <>
  <RealmExplorer journey={journey} prototypeEnvironment="juz" juzArchitecture={{kind:'interior',juzId:juz.id}}
   initialMode={flat?'2d':'3d'} initialStationId={journey.stations.find(station=>String(station.surahId)===surah)?.id}
   navigation={{title:t("داخل مبنى الجزء {p0}",{p0:juz.id.toLocaleString(locale)}),returnHref:`/world/mosque?juz=${juz.id}`,returnLabel:t("العودة إلى المسجد"),destinations:journey.stations.map(station=>{
    const range=juz.ranges.find(item=>item.surahId===station.surahId)!,world=surahWorldRegistry.find(item=>item.surahId===station.surahId),name=surahs[station.surahId-1].name;
    const reading=readerLink(station.surahId,range.fromAyah,review);
    return {stationId:station.id,href:world?`${world.route}?from=juz&juz=${juz.id}`:reading,
     label:world?t("استكشف عالم {p0}",{p0:name}):t("اقرأ {p0}",{p0:name}),readerHref:reading,
     readerLabel:t("اقرأ {p0} · من الآية {p1}",{p0:name,p1:range.fromAyah.toLocaleString(locale)}),
     note:world?t("العالم الفني يخص وجهة السورة كاملة؛ ليس تفسيرًا لهذا الجزء أو نطاقه."):t("نطاق مصحفي صحيح. عالم السورة الفني قيد التطوير؛ القراءة متاحة بصورة مستقلة.")};
   })}}/>
  <section className="juz-directory" dir={dir}><h2>{t("نطاقات السور في الجزء")} {juz.id.toLocaleString(locale)}</h2>{juz.ranges.length > 8 ?
   <details data-testid="juz-ranges-details"><summary>{t("عرض نطاقات السور كلها ·")} {juz.ranges.length.toLocaleString(locale)} {t("وجهة")}</summary><JuzSurahList juz={juz} flat={flat} localReview={review}/></details> :
   <JuzSurahList juz={juz} flat={flat} localReview={review}/>}</section>
  <JuzDirectory flat={flat} localReview={review}/>
 </>;
}
