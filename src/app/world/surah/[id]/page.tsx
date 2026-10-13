import {getI18n,pageMetadata} from '@/lib/i18n/server';
import { ReaderLink } from '@/components/reader-link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getJourney } from '../../../../../database/discovery';
import { RealmExplorer } from '@/components/realm/realm-explorer';
import { validatedJuzContext, juzReturnRoute } from '@/lib/juz-exploration';
import { surahs } from '@/lib/surahs';
import { surahWorld } from '@/lib/surah-worlds';
import Link from '@/components/i18n';
import { localWorldsEnabled, prototypeWorld } from '@/lib/local-world-prototypes';
import {isPublicRelease,canonicalMetadata} from '@/lib/release-mode';
import {pilotJourney} from '@/lib/journey-catalog';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const surah = surahs.find((item) => item.id === Number(id));
  const {t}=await getI18n();return pageMetadata('/world/surah/'+id,surah?t('رحلة استكشاف {p0}',{p0:surah.name}):t('رحلة الاستكشاف'),t('مسار تعليمي هندسي، بمحطات لا تعرض مادة دينية قبل توثيقها ومراجعتها.'));
}

export default async function RealmPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ view?: string; station?: string; from?: string; juz?: string }> }) {
 const {t,tr,n,locale,dir,href}=await getI18n();

  const [{ id }, { view, station, from, juz }] = await Promise.all([params, searchParams]);
  const number = Number(id);
  const world = /^[1-9]\d{0,2}$/.test(id) ? surahWorld(number) : null;
  if (!world) notFound();
  const context = from === 'juz' && localWorldsEnabled(process.env.QURANVERSE_LOCAL_WORLDS) ? validatedJuzContext(number, juz) : undefined;
  const navigation = context ? { title: t("رحلة استكشاف {p0}",{p0:tr(world.name)}), returnHref: juzReturnRoute(context, number), returnLabel: t("العودة إلى الجزء {p0}",{p0:context.toLocaleString(locale)}), destinations: [] } : undefined;
  const prototype = localWorldsEnabled(process.env.QURANVERSE_LOCAL_WORLDS) ? prototypeWorld(number) : null;
  if (prototype) return <RealmExplorer navigation={navigation} key={prototype.journey.id} journey={prototype.journey} prototypeEnvironment={prototype.environment} returnToMosque={localWorldsEnabled(process.env.QURANVERSE_LOCAL_WORLDS)} initialStationId={station} initialMode={view === '2d' ? '2d' : '3d'} />;
  const journey = isPublicRelease()&&number===3?pilotJourney:world.href ? getJourney(number) : null;
  if (!journey || journey.id !== world.journeyId || journey.stations.length === 0) return <section className="world-development-page" dir={dir}>
    <span>QURANVERSE / WORLDS</span><h1>{t("عالم سورة")} {tr(world.name)}</h1><h2>{t("العالم التفاعلي قيد التطوير")}</h2>
    <p>{t("لم تُجهز تجربة استكشاف لهذه السورة بعد. يمكنك الانتقال مباشرة إلى القراءة والتفسير، أو العودة إلى خريطة العوالم المتاحة.")}</p>
    <ReaderLink surah={number}>{t("اقرأ سورة")} {tr(world.name)}</ReaderLink><Link href="/world">{t("العودة إلى الخريطة")}</Link>
    <small>{t("لا تُعرض آيات أو تفاسير أو علاقات دينية قبل التوثيق والمراجعة البشرية.")}</small>
  </section>;
  return <RealmExplorer navigation={navigation} returnToMosque={localWorldsEnabled(process.env.QURANVERSE_LOCAL_WORLDS)} initialStationId={station} journey={journey} initialMode={view === '2d' ? '2d' : '3d'} />;
}

