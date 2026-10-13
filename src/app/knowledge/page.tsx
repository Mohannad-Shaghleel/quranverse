import {getI18n,pageMetadata} from '@/lib/i18n/server';
import { getJourney, getKnowledgeGraph } from '../../../database/discovery';
import { KnowledgeExplorer } from '@/components/knowledge/knowledge-explorer';
export async function generateMetadata(){const {t}=await getI18n();return pageMetadata('/knowledge',t('خريطة المعرفة'));}
export const dynamic = 'force-dynamic';
export default async function KnowledgePage({ searchParams }: { searchParams: Promise<{ surah?: string }> }) {
  const params = await searchParams;
  const id = Number(params.surah ?? 3);
  const surahId = Number.isInteger(id) && id >= 1 && id <= 114 ? id : 3;
  return <KnowledgeExplorer surahId={surahId} graph={getKnowledgeGraph(surahId)} journey={getJourney(surahId)} />;
}

