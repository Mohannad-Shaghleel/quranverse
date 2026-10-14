import {getI18n,pageMetadata} from '@/lib/i18n/server';
import { notFound, redirect } from 'next/navigation';
import { headers } from 'next/headers';
import Link from '@/components/i18n';
import { HomeReveal } from '@/components/home-reveal';
import { surahs } from '@/lib/surahs';
import { arNumber } from '@/lib/format';
import { localReflectionPreviewAllowed } from '@/lib/visual-reflection';
import { juzRegistry, juzForId } from '@/lib/juz-registry';
import { ReaderPosition } from '@/components/reader-position';
import {localReaderCorpus,publishedReaderCorpus} from '../../../../database/reader-corpus';
import {isPublicRelease,canonicalMetadata} from '@/lib/release-mode';
import { getFoundationPreview } from '../../../../database/foundation-preview';
import { MushafReader } from '@/components/mushaf-reader';
import { mushafPageForId, mushafPageForVerse } from '@/lib/mushaf-pages';
import { BookOpen, ShieldCheck, ArrowRight, ArrowLeft, Library } from 'lucide-react';
import { getSources, getVerifiedVerses, getVerifiedTafsir } from '../../../../database/client';
export const dynamic = 'force-dynamic';
type Props = { params: Promise<{id: string}>; searchParams: Promise<{ayah?:string; source?:string; review?:string; juz?:string; q?:string; page?:string}> };
export async function generateMetadata({ params,searchParams }: Props) {
 const {t}=await getI18n();
 const {id}=await params,s=surahs.find(s=>String(s.id)===id),review=(await searchParams).review!==undefined;
 let published=false;if(isPublicRelease()&&!review&&s)try{published=!!publishedReaderCorpus();}catch{/* No canonical publication for an invalid bundle. */}
 return {...await pageMetadata(`/surah/${id}`,s?t('سورة {p0}',{p0:s.name}):t('سورة غير موجودة')),...(review?{alternates:undefined,robots:{index:false,follow:false,noarchive:true}}:{})};
}
export default async function SurahPage({params,searchParams}:Props){
 const {t,tr,n,locale,dir,href}=await getI18n();

  const {id}=await params; const s=surahs.find(s=>String(s.id)===id); if(!s)notFound();
  const query=await searchParams;
  const preview=query.review==='1';
  if(query.review!==undefined){
    const request=await headers(),host=request.get('host'),forwardedHost=request.get('x-forwarded-host');
    const localIp=(ip:string|null)=>ip===null||['127.0.0.1','::1','::ffff:127.0.0.1'].includes(ip);
    if(!preview||!localReflectionPreviewAllowed(process.env.QURANVERSE_LOCAL_PREVIEW,host,request.has('forwarded')||!!forwardedHost&&forwardedHost!==host||!localIp(request.get('x-forwarded-for'))||!localIp(request.get('x-real-ip'))))notFound();
  }
  const suffix=preview?'?review=1':'';
  if(query.juz!==undefined){const juz=juzForId(Number(query.juz));if(!juz)notFound();redirect(href(`/surah/${juz.start.surahId}?ayah=${juz.start.ayah}${preview?'&review=1':''}#ayah-${juz.start.ayah}`));}
  const raw=Number(query.ayah??1); const ayah=Number.isInteger(raw)&&raw>=1&&raw<=s.verses?raw:1;
  if((preview||isPublicRelease())&&query.ayah!==undefined&&(!Number.isInteger(raw)||raw<1||raw>s.verses))notFound();
  if(preview||isPublicRelease()){
    let corpus:ReturnType<typeof localReaderCorpus>|null=null;
    try{corpus=preview?localReaderCorpus():publishedReaderCorpus();}catch{notFound();}
    if(!corpus)return <section className="reader-page premium-page" dir={dir}><h1>{t("سورة")} {tr(s.name)}</h1><h2>{t("قارئ المصحف ينتظر اعتماد النشر")}</h2><p>{t("لم يُنشر النص في هذه النسخة بعد. المحتوى محفوظ للمراجعة؛ لا نعرض نصًا بديلًا أو قارئًا ناقصًا باعتباره مكتملًا.")}</p><Link href="/sources">{t("المصادر وحالة الاعتماد")}</Link></section>;
    const initialPage=query.page===undefined?undefined:Number(query.page);
    if(initialPage!==undefined&&!mushafPageForId(initialPage))notFound();
    if(initialPage!==undefined&&query.ayah!==undefined&&mushafPageForVerse(s.id,ayah)?.id!==initialPage)notFound();
    const page=initialPage??mushafPageForVerse(s.id,ayah)!.id;
    const visiblePages=[mushafPageForId(page),mushafPageForId(page+1)].filter(Boolean);
    const keys=new Set(visiblePages.flatMap(p=>p!.ranges.flatMap(r=>Array.from({length:r.toAyah-r.fromAyah+1},(_,i)=>r.surahId+':'+(r.fromAyah+i)))));
    const verses=corpus.verses.filter(v=>keys.has(v.surah_number+':'+v.ayah_number));
    return <MushafReader verses={verses} initialSurah={s.id} initialAyah={ayah} initialPage={initialPage} source={corpus.source} copyright={corpus.copyright} lazyEndpoint={preview?'/api/reader/corpus?review=1':'/api/reader/corpus'} corpusHash={corpus.hash} published={!preview} tafsirEnabled={true} tafsirMode={preview?'quranenc-preview':'external'}/>;
  }
  const sources=getSources().filter(source=>source.kind==='tafsir');
  const selected=sources.find(source=>String(source.id)===query.source)??sources[0];
  let foundation:ReturnType<typeof getFoundationPreview>|undefined;
  if(preview){try{foundation=getFoundationPreview(s.id);}catch{notFound();}}
  const verses=foundation?.verses??getVerifiedVerses(s.id); const tafsir=getVerifiedTafsir(s.id,ayah).filter(entry=>entry.source_id===selected?.id);
  const search=(query.q??'').slice(0,200),visible=search?verses.filter(v=>v.text_ar.includes(search)):verses;
  const verseLink=(number:number)=>`/surah/${s.id}?ayah=${number}${preview?'&review=1':''}#ayah-${number}`;
  return <HomeReveal className="reader-page premium-page">
    <div className="breadcrumb"><Link href="/">{t("أطلس السور")}</Link><span>/</span>{t("سورة")} {tr(s.name)}</div>
    <section className="surah-hero"><span className="section-kicker">{t("السورة")} {n(s.id)} {t("في المصحف")}</span><h1>{t("سورة")} {tr(s.name)}</h1><p>{s.revelation==='meccan'?t("مكية"):t("مدنية")} <span>·</span> {n(s.verses)} {locale==='en'?t("الآيات"):t("آية")}</p><div className="surah-navigation">{s.id>1&&<Link href={`/surah/${s.id-1}${suffix}`}><ArrowRight size={16}/> {tr(surahs[s.id-2].name)}</Link>}{s.id<114&&<Link href={`/surah/${s.id+1}${suffix}`}>{tr(surahs[s.id].name)}<ArrowLeft size={16}/></Link>}</div></section>
    <div className="notice"><ShieldCheck size={20}/><p>{preview?t("معاينة محلية غير منشورة: طُوبق النص حرفيًا مع ملف Tanzil المثبت، ولم يحصل على اعتماد بشري للنشر. التفسير الميسر محجوب حتى الحصول على الحزمة الرسمية وشروط استخدامها."):t("نصوص هذه السورة وتفسيرها قيد الاستيراد والتحقق. أرقام الآيات هنا للتنقل، ولا تمثل نصًا قرآنيًا مستوردًا.")}</p></div>
    <form className="tafsir-form" action={href(`/surah/${s.id}`)}>
      {preview&&<input type="hidden" name="review" value="1"/>}
      <label htmlFor="juz">{t("الانتقال إلى الجزء")}<select name="juz" id="juz" defaultValue=""><option value="" disabled>{t("اختر الجزء")}</option>{juzRegistry.map(j=><option key={j.id} value={j.id}>{t("الجزء")} {n(j.id)}</option>)}</select></label><button className="primary-button" type="submit">{t("انتقل")}</button>
    </form>
    <div className="reading-grid"><section className="content-panel"><div className="panel-heading"><h2><BookOpen size={21}/> {t("القرآن الكريم")}</h2><span className="pending-badge">{preview?t("معاينة · غير معتمد بشريًا"):t("قيد التحقق")}</span></div>
    {foundation&&<details className="verse-context"><summary>{t("المصدر وشروط الاستخدام")}</summary><p><a href={foundation.source.officialUrl}>Tanzil Project</a> · Uthmani Hafs · v{foundation.source.version} · UTF-8</p><p>{t("CC BY 3.0 مع شرط النسخ الحرفي وعدم تغيير النص.")} <a href={foundation.source.licenseUrl}>{t("شروط المصدر")}</a></p><p>{t("مواضع الإسناد أدناه هي أسطر الملف الأصلي، وليست صفحات مصحف.")}</p><p style={{overflowWrap:'anywhere'}}>SHA-256: {foundation.source.sha256}</p><pre dir="ltr" style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{foundation.copyright}</pre></details>}
    {verses.length>0&&<><form className="tafsir-form" action={href(`/surah/${s.id}`)}>{preview&&<input type="hidden" name="review" value="1"/>}<label htmlFor="q">{t("ابحث في نص السورة · مطابقة حرفية")}<input id="q" name="q" maxLength={200} defaultValue={search}/></label><button className="primary-button" type="submit">{t("بحث")}</button>{search&&<Link href={`/surah/${s.id}${suffix}`}>{t("إظهار السورة كاملة")}</Link>}</form><nav className="surah-navigation" aria-label={t("التنقل بين الآيات")}>{ayah>1&&<Link href={verseLink(ayah-1)}>{t("الآية السابقة")}</Link>}<span>{t("الآية")} {n(ayah)}</span>{ayah<s.verses&&<Link href={verseLink(ayah+1)}>{t("الآية التالية")}</Link>}</nav><ReaderPosition ayah={ayah}/></>}
    {verses.length?visible.length?visible.map(v=><article id={`ayah-${v.ayah_number}`} aria-current={v.ayah_number===ayah?'true':undefined} className="verified-text" key={v.id}><p>{v.text_ar}</p><small>{t("الآية")} {n(v.ayah_number)} {t("· المصدر")} {n(v.source_id)} · {preview?t("السطر"):t("الصفحة")} {n(v.page_number)}</small></article>):<p role="status">{t("لا توجد نتيجة مطابقة حرفيًا. لم يُغيّر النص لتوسيع البحث.")}</p>:<div className="empty-state"><span className="empty-icon"><BookOpen size={34}/></span><h3>{t("مكان محفوظ للنص الموثّق")}</h3><p>{t("لم يُعتمد نص هذه السورة بعد.")}<br/>{t("سيظهر هنا بعد مطابقته بالمصدر وتوثيق مراجعته.")}</p><Link href="/sources">{t("اطّلع على مراحل التحقق ←")}</Link></div>}</section>
    <section id="tafsir" className="content-panel"><div className="panel-heading"><h2><Library size={21}/> {t("نافذة التفسير")}</h2></div><form className="tafsir-form" action={href(`/surah/${s.id}#tafsir`)}>{preview&&<input type="hidden" name="review" value="1"/>}<label htmlFor="ayah">{t("اختر الآية")}<select id="ayah" name="ayah" defaultValue={ayah}>{Array.from({length:s.verses},(_,i)=><option value={i+1} key={i}>{t("الآية")} {n(i+1)}</option>)}</select></label><label htmlFor="source">{t("مصدر التفسير")}<select id="source" name="source" defaultValue={selected?.id}>{sources.map(source=><option value={source.id} key={source.id}>{tr(source.title)}</option>)}{!sources.length&&<option value="">{t("لم تُهيّأ المصادر بعد")}</option>}</select></label><button className="primary-button" type="submit">{t("عرض التفسير")}</button></form><div className="verse-context">{t("سورة")} {tr(s.name)} <span> / </span> {t("الآية")} {n(ayah)}</div>{tafsir.length?tafsir.map(entry=><article className="verified-text" key={entry.id}><p>{entry.text_ar}</p><small>{selected?.title} {t("· الصفحة")} {n(entry.page_number)}</small></article>):<div className="tafsir-placeholder"><ShieldCheck size={27}/><h3>{t("التفسير قيد الاستيراد والتحقق")}</h3><p>{preview?t("التفسير الميسر: تعذر تنزيل حزمة المجمع الرسمية والتحقق من شروطها؛ لم يُستورد أي نص بديل."):t("لم يُعتمد تفسير هذه الآية من المصدر المختار. لا نعرض نصًا مصوّرًا أو مستخرجًا آليًا دون مراجعة.")}</p><span className="pending-badge">{t("بانتظار المطابقة بالمصدر")}</span></div>}</section></div>
  </HomeReveal>;
}
