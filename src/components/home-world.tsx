'use client';
import {useI18n,useLocaleHandoff} from '@/components/i18n';

import { useState, type KeyboardEvent } from 'react';
import Link from '@/components/i18n';
import { ArrowUpLeft, BookOpen } from 'lucide-react';
import { worldDestinations } from '@/lib/world';
import { surahs } from '@/lib/surahs';
import { surahWorld } from '@/lib/surah-worlds';
import { playUiSound } from '@/lib/ui-sound';

const positions = [[155, 310], [300, 190], [445, 310]] as const;

/** Original symbolic architecture: semantic controls accompany the vector artwork. */
export function HomeWorld({ readerLinks }: { readerLinks?: Record<number, string> }) {
 const {t,tr,n,locale,dir,href}=useI18n();

  const restored=useLocaleHandoff('home-map',():number=>selectedId);
  const [selectedId, setSelectedId] = useState<number>(restored??worldDestinations[0].surahId);
  const destination = worldDestinations.find(item => item.surahId === selectedId)!;
  const surah = surahs.find(item => item.id === selectedId)!;
  const realm = surahWorld(selectedId);

  function select(id: number) {
    if (id === selectedId) return;
    setSelectedId(id);
    playUiSound('select');
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    // Overlay coordinates increase from left to right, regardless of text direction.
    const nextIndex = (index + (event.key === 'ArrowRight' ? 1 : -1) + worldDestinations.length) % worldDestinations.length;
    select(worldDestinations[nextIndex].surahId);
    const buttons = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('button');
    buttons?.[nextIndex]?.focus();
  }

  return <figure className="home-world-art" data-testid="home-world" data-selected-surah={selectedId}>
    <div className="home-world-map">
      <svg viewBox="0 0 600 500" aria-hidden="true" focusable="false">
        <defs><linearGradient id="island-side" x2="0" y2="1"><stop stopColor="#345c50"/><stop offset="1" stopColor="#0c2829"/></linearGradient><linearGradient id="pavilion-roof" x2="1" y2="1"><stop stopColor="#ead4a1"/><stop offset="1" stopColor="#8c764d"/></linearGradient><radialGradient id="art-light"><stop stopColor="#5e9b79" stopOpacity=".22"/><stop offset="1" stopColor="#163c34" stopOpacity="0"/></radialGradient></defs>
        <ellipse cx="300" cy="260" rx="280" ry="230" fill="url(#art-light)"/>
        <g fill="none" stroke="#a3b7a0" opacity=".15"><ellipse cx="300" cy="300" rx="270" ry="125"/><ellipse cx="300" cy="300" rx="215" ry="94"/><path d="M30 300H570M300 175V425"/></g>
        <g className="home-world-connections" fill="none" stroke="#cfba85" strokeWidth="9">
          {[
            { ids: [1, 3], path: 'M165 330 Q300 398 435 330' },
            { ids: [1, 2], path: 'M165 330 Q175 230 300 208' },
            { ids: [2, 3], path: 'M300 208 Q430 230 435 330' },
          ].map(connection => <path key={connection.path} d={connection.path} data-connected={connection.ids.includes(selectedId)}/>)}
        </g>
        {worldDestinations.map((item, index) => {
          const [x, y] = positions[index];
          return <g key={item.surahId} transform={`translate(${x} ${y})`}>
            <g className="home-world-building" data-selected={selectedId === item.surahId} data-building={item.surahId}>
              <ellipse className="home-world-halo" cy="10" rx="87" ry="43" fill="none" stroke="#ead4a1" strokeWidth="2"/>
              <path d="M-82 0 -45-34 45-34 82 0 45 43-45 43Z" fill="url(#island-side)" transform="translate(0 20)"/><path d="M-82 0 -45-34 45-34 82 0 45 43-45 43Z" fill="#2d594a" stroke="#bda675" strokeWidth="1.4"/>
              <ellipse cy="2" rx="48" ry="23" fill="#102e2c" stroke="#6e9279"/>
              <g fill="#afbea5" stroke="#153e34" strokeWidth="2">{[-31,-15,15,31].map(column => <path key={column} d={`M${column-3} -55h6v57h-6z`}/>)}</g>
              <path d="M-47-55Q0-122 47-55L31-42H-31Z" fill={index === 1 ? '#9dc0b2' : 'url(#pavilion-roof)'} stroke="#ead4a1"/><path d="M-16 5V-19Q0-46 16-19V5" fill="#0b2926" stroke="#d0b97f" strokeWidth="3"/><path d="M0-94v-15" stroke="#dbbf80"/><circle cy="-111" r="3" fill="#ead4a1"/>
            </g>
          </g>;
        })}
        <g fill="#e8ce92">{[[89,255],[509,268],[230,175],[380,170],[301,392]].map(([x,y]) => <circle key={x} cx={x} cy={y} r="2"/>)}</g>
      </svg>
      <div className="home-world-buildings" role="group" aria-label={t("اختر مبنى السورة لعرض بياناتها")}>
        {worldDestinations.map((item, index) => {
          const [x, y] = positions[index];
          return <button key={item.surahId} type="button" className="home-building-control" style={{ left: `${(x - 82) / 6}%`, top: `${(y - 116) / 5}%` }} aria-pressed={selectedId === item.surahId} aria-controls="home-surah-preview" aria-label={t("اختر مبنى {p0}",{p0:tr(item.displayName)})} data-ui-sound="handled" onClick={() => select(item.surahId)} onKeyDown={event => navigate(event, index)}><span>{tr(item.displayName)}</span></button>;
        })}
      </div>
      <span className="home-world-hint">{t("اختر مبنى لتكتشف وجهتك")}</span>
    </div>
    <div className="home-surah-preview" id="home-surah-preview" data-testid="home-surah-preview" aria-live="polite" aria-atomic="true">
      <div className="home-preview-content" key={selectedId}>
      <div className="home-preview-heading"><span className="home-preview-order">{String(surah.id).padStart(2, '0')}</span><div><span>{t("وجهتك المختارة")}</span><h2>{tr(destination.displayName)}</h2></div><span className="home-preview-count">{n(surah.verses)} {locale==='en'?t("الآيات"):t("آية")}</span></div>
      <p>{t("نص القرآن موثّق؛ التفسير الكامل في المعاينة المحلية.")}</p>
      <div className="home-preview-actions"><Link href={readerLinks?.[selectedId] ?? destination.href}><BookOpen size={15}/> {t("اقرأ سورة")} {tr(destination.displayName)}</Link>{realm?.href ? <Link className="home-preview-realm" href={realm.href}>{tr(realm.label)}<ArrowUpLeft size={16}/></Link> : <span className="home-world-pending">{t("العالم التفاعلي قيد التطوير")}</span>}</div>
      </div>
    </div>
    <figcaption><span>{t("ثلاث وجهات · عالم متصل")}</span><span>{t("تصوّر هندسي رمزي")}</span></figcaption>
  </figure>;
}
