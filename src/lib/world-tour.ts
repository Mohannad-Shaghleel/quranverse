export const WORLD_TOUR_STORAGE_KEY = 'quranverse.world-tour.v1';

export type WorldTourRecord = {
  version: 1;
  completed: boolean;
  dismissed: boolean;
  updatedAt: number;
};

type TourStorage = Pick<Storage, 'getItem' | 'setItem'>;

/** Only a real completion or explicit dismissal suppresses a first-visit tour. */
export function parseWorldTourRecord(raw: string | null): WorldTourRecord | null {
  if (!raw || raw.length > 512) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    const record = value as Record<string, unknown>;
    if (record.version !== 1 || typeof record.completed !== 'boolean' || typeof record.dismissed !== 'boolean') return null;
    if (record.completed === record.dismissed) return null;
    if (typeof record.updatedAt !== 'number' || !Number.isSafeInteger(record.updatedAt) || record.updatedAt < 0 || record.updatedAt > 8_640_000_000_000_000) return null;
    return { version: 1, completed: record.completed, dismissed: record.dismissed, updatedAt: record.updatedAt };
  } catch { return null; }
}

export function readWorldTourRecord(storage: Pick<TourStorage, 'getItem'>): WorldTourRecord | null {
  try { return parseWorldTourRecord(storage.getItem(WORLD_TOUR_STORAGE_KEY)); }
  catch { return null; }
}

export function saveWorldTourRecord(storage: Pick<TourStorage, 'setItem'>, completed: boolean, now = Date.now()): boolean {
  const record: WorldTourRecord = { version: 1, completed, dismissed: !completed, updatedAt: now };
  if (!parseWorldTourRecord(JSON.stringify(record))) return false;
  try { storage.setItem(WORLD_TOUR_STORAGE_KEY, JSON.stringify(record)); return true; }
  catch { return false; }
}

export const worldTourSteps = [
  { target: 'destinations', title: 'اختر مبنى السورة', description: 'اضغط على مبنى في العالم أو اختر اسمه من الوجهات. يتغيّر الاختيار وتقترب الكاميرا منه. القراءة متاحة دائمًا دون جولة.', action: 'جرّب اختيار وجهة من القائمة أو الخريطة.' },
  { target: 'neighbors', title: 'انتقل إلى المبنى المجاور', description: 'استخدم السهم على يمين المبنى أو يساره للانتقال إلى الجار بحسب موضعه على الشاشة. تتبع بطاقة السورة اختيارك تلقائيًا.', action: 'يمكنك الوصول إلى السهم بزر Tab ثم تفعيله بزر Enter.' },
  { target: 'discovery', title: 'تعرّف إلى بطاقة المعرفة', description: 'تجد بيانات السورة وزر القراءة في البطاقة. افتح التفاصيل عند الحاجة؛ المادة التعليمية المعلّقة لا تُعرض بوصفها محتوى معتمدًا.', action: 'افتح البطاقة وجرّب تفاصيلها دون مغادرة الخريطة.' },
  { target: 'realm-entry', title: 'ادخل رحلة آل عمران باختيارك', description: 'اخترنا وجهة آل عمران لتجربة زر «استكشف عالم آل عمران». لا تنتقل إلى الرحلة إلا عند ضغط الزر؛ يمكنك قراءة السورة مباشرة أيضًا.', action: 'الزر المضيء قرب المبنى يفتح الرحلة الاختيارية.' },
  { target: 'return-map', title: 'عد إلى الخريطة متى شئت', description: 'استخدم «العودة إلى الخريطة» داخل الرحلة للرجوع إلى عالم السور. وفي بطاقة السورة يعيد زر العودة عرض الخريطة العام.', action: 'أنهِ الشرح وابدأ الاستكشاف، أو أعد الجولة من المساعدة في أي وقت.' },
] as const;

export type WorldTourTarget = typeof worldTourSteps[number]['target'];
