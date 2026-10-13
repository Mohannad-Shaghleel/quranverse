import {isPublicRelease} from './release-mode.ts';
import type { EducationalJourney } from './discovery-types.ts';
import { surahs } from './surahs.ts';

export type PrototypeEnvironment = 'cave' | 'garden' | 'architecture' | 'landscape' | 'mosque' | 'juz';
/** Presentation coordinates only. No verse mappings, source evidence or religious claims. */
const definitions = [
  { surahId: 18, environment: 'cave' as const, id: 'TEST_ONLY-rock-study',
    description: 'TEST_ONLY · دراسة فنية للصخور والضوء؛ لا تصور أحداث السورة أو مكانًا تاريخيًا ولا تقدم تفسيرًا.',
    stops: [
      { title: 'عتبة الصخور', purpose: 'ابدأ من حافة التكوين، وجرّب الدوران والتقريب.', position: [-11, 0, 6] },
      { title: 'الممر المتدرج', purpose: 'اتبع المسار بين الطبقات الصخرية ولاحظ تغير العمق.', position: [-12, 0, -5] },
      { title: 'فسحة الضوء', purpose: 'استكشف فتحة التكوين وإضاءته الهادئة، ثم عد إلى البداية.', position: [7, 0, -6] },
    ] },
  { surahId: 55, environment: 'garden' as const, id: 'TEST_ONLY-garden-study',
    description: 'TEST_ONLY · حديقة فنية رمزية للماء والنبات؛ ليست تصويرًا للجنة أو الغيب أو أوصاف السورة، ولا تقدم تفسيرًا.',
    stops: [
      { title: 'مدخل الحديقة الفنية', purpose: 'ابدأ الاستكشاف بين الكتل النباتية والمسار المفتوح.', position: [-11, 0, 5] },
      { title: 'شرفة الماء', purpose: 'غيّر زاوية الرؤية لملاحظة سطح الماء والتوازن المكاني.', position: [0, 0, -10] },
      { title: 'فسحة الظلال', purpose: 'تابع المسار بين الأشجار الرمزية، ثم عد إلى المدخل.', position: [11, 0, 5] },
    ] },
  { surahId: 1, environment: 'architecture' as const, id: 'TEST_ONLY-light-court',
    description: 'TEST_ONLY · عمارة هندسية ومسار للضوء؛ دراسة فنية لا تمثل معنى السورة أو موقعًا تاريخيًا.',
    stops: [
      { title: 'رواق البداية', purpose: 'استكشف إيقاع الأعمدة وتغير المنظور حول الرواق.', position: [-11, 0, 5] },
      { title: 'ساحة الضوء', purpose: 'انتقل إلى الساحة المفتوحة ولاحظ تدرج الضوء والخامات.', position: [0, 0, -10] },
      { title: 'شرفة التكوين', purpose: 'شاهد اتصال الأروقة والمسار، ثم عد إلى المدخل.', position: [11, 0, 5] },
    ] },
  { surahId: 2, environment: 'landscape' as const, id: 'TEST_ONLY-open-terrain',
    description: 'TEST_ONLY · تضاريس طبيعية متخيلة ومسار استكشاف؛ ليست تفسيرًا أو تصويرًا لأحداث السورة أو الغيب.',
    stops: [
      { title: 'حافة السهل', purpose: 'ابدأ من المسار المفتوح واستكشف امتداد التضاريس.', position: [-13, 0, 6] },
      { title: 'ملتقى الهضاب', purpose: 'غيّر زاوية الرؤية لملاحظة طبقات المرتفعات البعيدة.', position: [-9, 0, -10] },
      { title: 'شرفة الأفق', purpose: 'اتبع انحناء الطريق حتى الشرفة، ثم عد إلى البداية.', position: [12, 0, -5] },
    ] },

];

export const localWorldPrototypes = definitions.map(definition => {
  const name = surahs.find(surah => surah.id === definition.surahId)!.name;
  const journey: EducationalJourney = {
    id: definition.id, surahId: definition.surahId, title: `نموذج فني محلي · ${name}`,
    description: definition.description, presentationStatus: 'prototype',
    stations: definition.stops.map((stop, order) => ({ ...stop, position: stop.position as [number, number, number],
      id: `${definition.id}-${order + 1}`, journeyId: definition.id, surahId: definition.surahId, order,
      contentStatus: 'pending', content: null, verseReferences: [], tafsirReferences: [], relatedTopicIds: [],
    })),
  };
  return { surahId: definition.surahId, name, environment: definition.environment, journey };
});
export const prototypeWorld = (surahId: number) => localWorldPrototypes.find(world => world.surahId === surahId);
/** Server-only environment value supplied by route; never a URL or browser storage opt-in. */
// Public release authorizes symbolic architecture only; it never opens text/tafsir gates.
export const localWorldsEnabled = (value: string | undefined) => value === 'test-only' || isPublicRelease();
