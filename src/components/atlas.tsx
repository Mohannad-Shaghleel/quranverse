'use client';
import {useI18n,useLocaleHandoff} from '@/components/i18n';
import { useMemo, useState } from 'react';
import Link from '@/components/i18n';
import { Search, ArrowUpLeft, SlidersHorizontal, X } from 'lucide-react';
import { surahs } from '@/lib/surahs';
import { arNumber, normalizeSearch } from '@/lib/format';
import {surahCount} from '@/lib/i18n/core';
export function Atlas({readerLinks}:{readerLinks?:Record<number,string>}) {
 const {t,tr,n,locale,dir,href}=useI18n();

  const restored=useLocaleHandoff('atlas',():{query:string;filter:string}=>({query,filter}));
  const [query,setQuery]=useState<string>(restored?.query??'');
  const [filter,setFilter]=useState<string>(restored?.filter??'all');
  const found=useMemo(()=>surahs.filter(s=>(filter==='all'||s.revelation===filter)&&(normalizeSearch(s.name).includes(normalizeSearch(query))||s.englishName.toLowerCase().includes(query.toLowerCase().trim())||n(s.id)===query.trim()||String(s.id)===query.trim())),[query,filter]);
  return <section id="atlas" className="atlas-section"><div className="section-heading"><div><span className="section-kicker">{t("اكتشف · اقرأ · تدبّر")}</span><h2>{t("أطلس السور")}</h2><p>{t("من الفاتحة إلى الناس، ابدأ من حيث يشاء قلبك.")}</p></div><span className="count-badge">{surahCount(locale,found.length)}</span></div>
    <div className="atlas-controls"><div className="search-box"><Search size={19}/><input aria-label={t("ابحث عن سورة")} placeholder={t("ابحث باسم السورة أو رقمها…")} value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button aria-label={t("مسح البحث")} onClick={()=>setQuery('')}><X size={17}/></button>}<kbd>{t("بحث")}</kbd></div><div className="filter-tabs" aria-label={t("تصفية السور")}><SlidersHorizontal size={17}/>{[['all',t("الكل")],['meccan',t("مكية")],['medinan',t("مدنية")]].map(([key,label])=><button key={key} aria-pressed={filter===key} onClick={()=>setFilter(key)} className={filter===key?'selected':''}>{tr(label)}</button>)}</div></div>
    <div className="atlas-meta"><span>{t("الترتيب المصحفي")}</span><span aria-live="polite">{t("عرض")} {n(found.length)} {t("من ١١٤ سورة")}</span></div>
    <div className="surah-grid">{found.map(s=><Link href={readerLinks?.[s.id]??`/surah/${s.id}`} className="surah-card" key={s.id}><span className="surah-number"><span>{n(s.id)}</span></span><div className="surah-card-copy"><h3>{t("سورة")} {tr(s.name)}</h3><p>{s.revelation==='meccan'?t("مكية"):t("مدنية")}<span>·</span>{n(s.verses)} {locale==='en'?t("الآيات"):t("آية")}</p></div><ArrowUpLeft className="card-arrow" size={18}/></Link>)}</div>
    {!found.length&&<div className="empty-state"><Search/><h3>{t("لم نعثر على سورة")}</h3><p>{t("جرّب اسمًا آخر أو امسح خيارات التصفية.")}</p><button className="primary-button" onClick={()=>{setQuery('');setFilter('all');}}>{t("إعادة ضبط البحث")}</button></div>}
  </section>;
}
