import { getDiscoveryProfiles } from '../../../database/discovery';
import { localWorldsEnabled } from '@/lib/local-world-prototypes';
import type { Metadata } from 'next';
import { WorldExplorer } from '@/components/world/world-explorer';
import { redirect } from 'next/navigation';
import {getI18n,pageMetadata} from '@/lib/i18n/server';

export async function generateMetadata():Promise<Metadata>{const {t}=await getI18n();return pageMetadata('/world',t('عالم السور'),t('استكشف وجهات السور في عالم هندسي تفاعلي، مع عرض بديل ثنائي الأبعاد.'));}

export default async function WorldPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  const {href}=await getI18n();
  // The local exploration has one entry hierarchy; the public atlas remains gated separately.
  if (localWorldsEnabled(process.env.QURANVERSE_LOCAL_WORLDS)) redirect(href(`/world/mosque${view === '2d' ? '?view=2d' : ''}`));
  return <WorldExplorer mosqueAvailable={localWorldsEnabled(process.env.QURANVERSE_LOCAL_WORLDS)} profiles={getDiscoveryProfiles()} initialMode={view === '2d' ? '2d' : '3d'} />;
}

