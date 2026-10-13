import {getI18n,pageMetadata} from '@/lib/i18n/server';
import { notFound } from 'next/navigation';
import { RealmExplorer } from '@/components/realm/realm-explorer';
import { JuzDirectory } from '@/components/realm/juz-directory';
import { localWorldsEnabled } from '@/lib/local-world-prototypes';
import { mosqueJuzJourney, implementedJuzBuildings } from '@/lib/juz-exploration';
import { localReaderLinksEnabled } from '@/lib/local-reader-link';
import {canonicalMetadata} from '@/lib/release-mode';
export const dynamic = 'force-dynamic';
export async function generateMetadata(){const {t}=await getI18n();return pageMetadata('/world/mosque',t("المسجد الرئيسي · رحلات الأجزاء"));}
export default async function MosquePage({ searchParams }: { searchParams: Promise<{ view?: string; surah?: string; juz?: string }> }) {
 const {t,tr,n,locale,dir,href}=await getI18n();

  if (!localWorldsEnabled(process.env.QURANVERSE_LOCAL_WORLDS)) notFound();
  const { view, surah, juz } = await searchParams;
  const journey = mosqueJuzJourney();
  const localReview = await localReaderLinksEnabled();
  return <><RealmExplorer mosqueHub juzArchitecture={{kind:'hub'}} journey={journey} initialStationId={implementedJuzBuildings.find(building => String(building.juzId) === juz)?.stationId} prototypeEnvironment="mosque" initialMode={view === '2d' ? '2d' : '3d'} navigation={{ title: t("المسجد الرئيسي · رحلات الأجزاء"), returnHref: '/', returnLabel: t("الرئيسية"), destinations: implementedJuzBuildings.map(building => ({stationId: building.stationId, href: building.route, label: t("ادخل مبنى الجزء {p0}",{p0:building.juzId.toLocaleString(locale)}), note: t("مبنى فني محلي لفهرسة نطاقات الجزء؛ لا يمثل معنى الآيات أو تفسيرها.")})) }}/><JuzDirectory localReview={localReview} flat={view === '2d'} selectedSurah={Number(surah)} /></>;
}

