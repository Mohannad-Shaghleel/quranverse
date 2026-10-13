'use client';
import {useI18n} from '@/components/i18n';
import { ReaderLink } from '@/components/reader-link';

import Link from '@/components/i18n';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpLeft, BookOpen, Network, Route, ShieldCheck } from 'lucide-react';
import { surahs } from '@/lib/surahs';
import type { DiscoveryProfile } from '@/lib/discovery-types';
import './discovery-card.css';
import { availableSurahWorld } from '@/lib/surah-worlds';

export function DiscoveryCard({ surahId, profile, onReturn }: { surahId: number; profile?: DiscoveryProfile; onReturn: () => void }) {
 const {t,tr,n,locale,dir,href}=useI18n();

  const [showTopics, setShowTopics] = useState(false);
  const [closingTopics, setClosingTopics] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(closeTimer.current), []);
  const toggleTopics = () => {
    clearTimeout(closeTimer.current);
    if (showTopics && !closingTopics) {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setShowTopics(false); return; }
      setClosingTopics(true);
      closeTimer.current = setTimeout(() => { setShowTopics(false); setClosingTopics(false); }, 180);
    } else { setShowTopics(true); setClosingTopics(false); }
  };
  const surah = surahs.find(item => item.id === surahId)!;
  const detailsId = `discovery-details-${surahId}`;
  const world = availableSurahWorld(surahId, profile?.journeys);
  return <div className="discovery-card" data-testid="discovery-card" data-surah-id={surahId} data-tour="discovery">
    <div className="discovery-editorial-heading"><div><span className="world-panel-kicker">{t("وجهتك الآن · بطاقة الاكتشاف")}</span><h2>{tr(surah.name)}</h2></div><span className="discovery-ordinal" aria-hidden="true">{String(surah.id).padStart(2, '0')}</span></div>
    <dl className="discovery-facts"><div><dt>{t("الترتيب المصحفي")}</dt><dd>{surah.id.toLocaleString(locale)}</dd></div><div><dt>{t("عدد الآيات")}</dt><dd>{surah.verses.toLocaleString(locale)}</dd></div><div><dt>{t("التصنيف")}</dt><dd>{surah.revelation === 'meccan' ? t("مكية") : t("مدنية")}</dd></div></dl>
    {profile?.overview && <section className="discovery-summary"><h3>{t("نبذة معتمدة")}</h3><p>{profile.overview.text}</p><Evidence content={profile.overview} /></section>}
    <ReaderLink surah={surah.id} className="world-enter" aria-label={t("افتح سورة {p0}",{p0:tr(surah.name)})}><BookOpen size={16} /> {t("اقرأ السورة")} <ArrowUpLeft size={16} /></ReaderLink>
    <div className="world-content-state"><ShieldCheck size={16} aria-hidden="true" /><span>{t("نص الآيات والتفسير ·")} <strong>{t("قيد الاستيراد والتحقق")}</strong></span></div>
    <section className="discovery-journeys" aria-label={t("رحلات الاستكشاف")}>{world?.href ? <Link href={world.href} className="discovery-journey"><span><Route size={16} aria-hidden="true" /> {t("ابدأ رحلة الاستكشاف")}</span><strong>{tr(world.label)}</strong><small>{world.stationCount.toLocaleString(locale)} {t("محطات · المادة العلمية قيد المراجعة")}</small><ArrowUpLeft size={16} aria-hidden="true" /></Link> : <p className="discovery-footnote world-development-state">{t("العالم التفاعلي قيد التطوير. القراءة متاحة مباشرة.")}</p>}</section>
    <div className="discovery-actions"><button type="button" className="world-button" aria-expanded={showTopics && !closingTopics} aria-controls={detailsId} onClick={toggleTopics}>{t("اكتشف الموضوعات")}<span aria-hidden="true">{showTopics && !closingTopics ? '−' : '+'}</span></button></div>
    {showTopics && <section id={detailsId} className={`discovery-topics${closingTopics ? ' is-closing' : ''}`} aria-label={t("موضوعات السورة")} aria-hidden={closingTopics} inert={closingTopics}><h3>{t("الموضوعات والروايات المرتبطة")}</h3>{!profile?.overview && <p className="discovery-pending">{t("النبذة والموضوعات والروابط الدينية بانتظار أدلة المصادر والمراجعة البشرية.")}</p>}{profile?.themes.length ? profile.themes.map(content => <article key={content.id}><p>{content.text}</p><Evidence content={content} /></article>) : <p>{t("لم تُعتمد موضوعات للنشر بعد.")}</p>}{profile?.narratives.map(content => <article key={content.id}><p>{content.text}</p><Evidence content={content} /></article>)}
      <h3>{t("العلاقات القرآنية")}</h3>{profile?.relatedSurahs.length ? profile.relatedSurahs.map((item, index) => <article key={`${item.surahId}-${index}`}><ReaderLink surah={item.surahId}>{tr(surahs[item.surahId - 1]?.name??'')}</ReaderLink><Evidence content={{ id: String(item.surahId), text: '', evidence: item.evidence }} /></article>) : <p className="discovery-footnote">{t("لا توجد علاقات دينية معتمدة للنشر حاليًا.")}</p>}
      <Link className="world-button discovery-graph-link" href={`/knowledge?surah=${surahId}`}><Network size={16} aria-hidden="true" /> {t("استكشف العلاقات")}<ArrowUpLeft size={14} aria-hidden="true" /></Link>
    </section>}
    <button className="discovery-return" type="button" data-tour="return-map" onClick={onReturn}>{t("العودة إلى الخريطة")}</button>
  </div>;
}
function Evidence({ content }: { content: NonNullable<DiscoveryProfile['overview']> }) {
 const {t,tr,n,locale,dir,href}=useI18n();

  return <ul className="discovery-evidence">{content.evidence.map(item => <li key={item.id}><Link href="/sources">{t("المصدر")} {item.sourceId.toLocaleString(locale)} {t("· ص")} {item.pageNumber.toLocaleString(locale)} · {item.location}</Link></li>)}</ul>;
}
