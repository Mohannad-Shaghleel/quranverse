import {getI18n} from '@/lib/i18n/server';
import Link from '@/components/i18n';
import { juzRegistry, juzsForSurah, type JuzEntry } from '@/lib/juz-registry';
import { surahs } from '@/lib/surahs';
import { surahWorldRegistry } from '@/lib/surah-world-registry';
import { readerLink } from '@/lib/local-reader-link';
import './realm.css';
const n = (value: number) => value.toLocaleString('ar');

export async function JuzSurahList({ juz, flat = false, localReview = false }: { juz: JuzEntry; flat?: boolean; localReview?: boolean }) {
 const {t,tr,n,locale,dir,href}=await getI18n();

  return <ul className="juz-surah-list">{juz.ranges.map(range => {
    const surah = surahs[range.surahId-1], world = surahWorldRegistry.find(item => item.surahId === surah.id);
    return <li key={surah.id} data-surah-range={surah.id}><div><h3>{tr(surah.name)}</h3><p>{t("الآيات")} {n(range.fromAyah)}–{n(range.toAyah)} {t("داخل الجزء")} {n(juz.id)}</p><small>{t("أجزاء السورة:")} {juzsForSurah(surah.id).map(part => n(part.id)).join(t("،"))}</small></div><div><Link className="realm-button" href={readerLink(surah.id, range.fromAyah, localReview)}>{t("اقرأ")} {tr(surah.name)}</Link>{world ? <Link className="realm-button" data-testid={`juz-world-${surah.id}`} href={`${world.route}?from=juz&juz=${juz.id}${flat?'&view=2d':''}`}>{t("استكشف عالم")} {tr(surah.name)}</Link> : <span className="juz-unavailable">{t("العالم التفاعلي قيد التطوير")}</span>}</div></li>;
  })}</ul>;
}

export async function JuzDirectory({ flat = false, selectedSurah, localReview = false }: { flat?: boolean; selectedSurah?: number; localReview?: boolean }) {
 const {t,tr,n,locale,dir,href}=await getI18n();

  const selected = surahs.find(item => item.id === selectedSurah);
  return <section className="juz-directory" dir={dir} aria-label={t("فهرس الأجزاء والسور")}>
    <details><summary>{t("حسب الجزء · فهرس الأجزاء الثلاثين")}</summary><p>{t("ثلاثون مبنى فنيًا محليًا في ستة أحياء مترابطة. داخل كل مبنى مسار إلى نطاقات السور الصحيحة؛ العمارة رمزية وغير معتمدة دينيًا.")}</p><nav className="juz-index" aria-label={t("الأجزاء الثلاثون")}>{juzRegistry.map(juz => <Link key={juz.id} href={`/world/juz/${juz.id}${flat?'?view=2d':''}`}>{t("الجزء")} {n(juz.id)}<small>{t("مبنى متاح")}</small></Link>)}</nav></details>
    <details open={Boolean(selected)}><summary>{t("حسب السورة · جميع السور الـ١١٤")}</summary><form action={href("/world/mosque")}><label htmlFor="hub-surah">{t("اختر السورة")}</label><select id="hub-surah" name="surah" defaultValue={selected?.id ?? 1}>{surahs.map(surah => <option key={surah.id} value={surah.id}>{n(surah.id)} · {tr(surah.name)}</option>)}</select>{flat && <input type="hidden" name="view" value="2d"/>}<button className="realm-button" type="submit">{t("اعرض أجزاء السورة")}</button></form>{selected && <div className="juz-surah-parts"><strong>{tr(selected.name)} {t("في الأجزاء:")}</strong>{juzsForSurah(selected.id).map(juz => <Link className="realm-button" key={juz.id} href={`/world/juz/${juz.id}?surah=${selected.id}${flat?'&view=2d':''}`}>{t("الجزء")} {n(juz.id)}</Link>)}<Link className="realm-button" href={readerLink(selected.id, 1, localReview)}>{t("القراءة المباشرة")}</Link></div>}</details>
    <p className="juz-provenance">{t("حدود الأجزاء من فهرس")} <a href="https://tanzil.net/docs/Quran_Metadata">Tanzil · Quran Metadata v1.0</a> {t("(cc-by). الفهرسة لا تعني اعتماد البيئات الفنية أو المحتوى.")}</p>
  </section>;
}
