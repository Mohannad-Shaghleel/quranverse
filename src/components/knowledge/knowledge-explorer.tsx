'use client';
import {useI18n} from '@/components/i18n';
import { ReaderLink } from '@/components/reader-link';

import Link from '@/components/i18n';
import { useState } from 'react';
import { Network, ShieldCheck, ArrowUpLeft } from 'lucide-react';
import type { EducationalJourney, KnowledgeGraph, KnowledgeNode } from '@/lib/discovery-types';
import './knowledge.css';

export function KnowledgeExplorer({ graph, journey, surahId }: { graph: KnowledgeGraph; journey: EducationalJourney | null; surahId: number }) {
 const {t,tr,n,locale,dir,href}=useI18n();

  const [structural, setStructural] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [filter, setFilter] = useState('all');
  const nodes: KnowledgeNode[] = structural && journey ? journey.stations.map(station => ({ id: station.id, kind: 'station', label: station.title, href: `/world/surah/${journey.surahId}?view=2d&station=${encodeURIComponent(station.id)}` })) : graph.nodes;
  const visible = nodes.filter(node => filter === 'all' || node.kind === filter);
  const selected = nodes.find(node => node.id === selectedId);
  const links = structural ? [] : graph.relationships.filter(edge => edge.verificationStatus === 'verified' && edge.editorialStatus === 'approved' && edge.evidence.length > 0);
  const point = (index: number) => ({ x: 290 + Math.cos(index / Math.max(visible.length, 1) * Math.PI * 2 - Math.PI / 2) * 195, y: 225 + Math.sin(index / Math.max(visible.length, 1) * Math.PI * 2 - Math.PI / 2) * 155 });
  return <section className="knowledge-explorer" dir={dir}><header><span>QURANVERSE / KNOWLEDGE</span><h1><Network size={28} /> {t("خريطة المعرفة")}</h1><p>{t("افحص العلاقة ودليلها قبل متابعة الاستكشاف.")}</p><nav><Link href="/world">{t("العودة إلى الخريطة")}</Link><ReaderLink surah={surahId}>{t("القراءة المباشرة")}</ReaderLink></nav></header>
    <div className="knowledge-toolbar"><button type="button" aria-pressed={!structural} onClick={() => { setStructural(false); setSelectedId(null); }}>{t("العلاقات المعتمدة")}</button>{journey && <button type="button" aria-pressed={structural} onClick={() => { setStructural(true); setSelectedId(null); }}>{t("عرض بنية الرحلة فقط")}</button>}<label>{t("نوع العقدة")}<select aria-label={t("نوع العقدة")} value={filter} onChange={event => setFilter(event.target.value)}><option value="all">{t("الكل")}</option><option value="surah">{t("سورة")}</option><option value="verse">{t("آية")}</option><option value="topic">{t("موضوع")}</option><option value="narrative">{t("حدث سردي")}</option><option value="station">{t("محطة")}</option></select></label></div>
    {structural && <p className="knowledge-notice">{t("عرض تنظيمي تجريبي: مواضع المحطات لا تمثل علاقات دينية معتمدة أو تسلسلًا تاريخيًا.")}</p>}
    <div className="knowledge-layout"><div className="knowledge-canvas" data-testid="knowledge-graph"><div className="knowledge-zoom"><button type="button" aria-label={t("تكبير الرسم")} onClick={() => setZoom(value => Math.min(1.6, value + .2))}>+</button><button type="button" aria-label={t("تصغير الرسم")} onClick={() => setZoom(value => Math.max(.6, value - .2))}>−</button><button type="button" onClick={() => setZoom(1)}>{t("إعادة الضبط")}</button></div>
      {visible.length ? <svg viewBox="0 0 580 450" role="group" aria-label={structural ? t("محطات تنظيمية قابلة للاختيار") : t("علاقات موثقة")}><g transform={`translate(${290 * (1 - zoom)},${225 * (1 - zoom)}) scale(${zoom})`}>
        {links.map(edge => { const a = visible.findIndex(node => node.id === edge.from), b = visible.findIndex(node => node.id === edge.to); if (a < 0 || b < 0) return null; const start = point(a), end = point(b); return <line key={edge.id} x1={start.x} y1={start.y} x2={end.x} y2={end.y} stroke="#d4b97b" strokeWidth="2" />; })}
        {structural && visible.length > 1 && <path d={visible.map((_, index) => { const p = point(index); return `${index ? 'L' : 'M'}${p.x},${p.y}`; }).join(' ')} fill="none" stroke="#8a81a7" strokeDasharray="5 6" />}
        {visible.map((node, index) => { const p = point(index); return <g key={node.id} role="button" tabIndex={0} aria-label={t("فحص {p0}",{p0:tr(node.label)})} aria-pressed={selectedId === node.id} onClick={() => setSelectedId(node.id)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelectedId(node.id); } }} className={selectedId === node.id ? 'is-selected' : ''}><circle cx={p.x} cy={p.y} r="24" /><text x={p.x} y={p.y + 5} textAnchor="middle">{index + 1}</text><text className="knowledge-label" x={p.x} y={p.y + 47} textAnchor="middle">{tr(node.label)}</text></g>; })}</g></svg> : <div className="knowledge-empty" role="status"><ShieldCheck size={38} /><h2>{t("لا توجد علاقات معتمدة للنشر بعد")}</h2><p>{t("تحتاج كل علاقة إلى مصدر محدد وموضع دقيق ومراجعة بشرية. يمكنك استكشاف بنية رحلة آل عمران التنظيمية دون عرض ادعاءات دينية.")}</p></div>}
    </div><aside aria-label={t("تفاصيل العقدة")} aria-live="polite"><h2>{selected?.label ?? t("اختر عقدة لفحصها")}</h2>{selected ? <><p>{structural ? t("محطة تنظيمية · المادة العلمية بانتظار التحقق والاعتماد.") : t("عقدة من سجل المعرفة المنشور.")}</p>{selected.href && <Link href={selected.href}>{t("افتح الوجهة")} <ArrowUpLeft size={14} /></Link>}{links.filter(edge => edge.from === selected.id || edge.to === selected.id).map(edge => <article key={edge.id}><h3>{edge.type}</h3><ul>{edge.evidence.map(item => <li key={item.id}>{t("المصدر")} {item.sourceId} {t("· الصفحة")} {item.pageNumber} · {item.location}</li>)}</ul><p>{t("تحقق ومراجعة تحريرية معتمدان")}</p></article>)}</> : <p>{t("لا تُستنتج علاقات دينية آليًا. عند توفر بيانات معتمدة، تظهر الأدلة هنا.")}</p>}<Link href="/sources">{t("مصادر المشروع ومنهجية التحقق")}</Link></aside></div>
  </section>;
}

