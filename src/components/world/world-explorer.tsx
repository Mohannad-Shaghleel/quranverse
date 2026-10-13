'use client';
import {useI18n} from '@/components/i18n';

import dynamic from 'next/dynamic';
import { playUiSound } from '@/lib/ui-sound';
import Link from '@/components/i18n';
import { useRouter } from '@/components/i18n';
import { Component, useCallback, useEffect, useState, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowUpLeft, Compass, Focus, Home, Layers, Map, Minus, Plus, RotateCcw, ShieldCheck, Sparkles } from 'lucide-react';
import { worldDestinations, type WorldDestination } from '@/lib/world';
import './world.css';
import { DiscoveryCard } from './discovery-card';
import type { DiscoveryProfile } from '@/lib/discovery-types';
import { BuildingNavigation, type BuildingNavigationHandle } from './building-navigation';
import type { ProjectedBuilding } from '@/lib/world-navigation';
import { WorldTour } from './world-tour';
import { availableSurahWorld } from '@/lib/surah-worlds';

const WorldScene = dynamic(() => import('./world-scene'), { ssr: false });
type Mode = '2d' | '3d';
type CommandKind = 'zoomIn' | 'zoomOut' | 'reset' | 'left' | 'right' | 'up' | 'down' | 'focus';
const arabicNumber = (value: number) => value.toLocaleString('ar');

class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function mapPoint(destination: WorldDestination) {
  const xs = worldDestinations.map((item) => item.position[0]);
  const zs = worldDestinations.map((item) => item.position[2]);
  const x = 19 + 62 * (destination.position[0] - Math.min(...xs)) / (Math.max(...xs) - Math.min(...xs) || 1);
  const y = 24 + 46 * (destination.position[2] - Math.min(...zs)) / (Math.max(...zs) - Math.min(...zs) || 1);
  return { x, y };
}

function SpatialMap({ selectedId, onSelect }: { selectedId: number; onSelect: (id: number) => void }) {
 const {t,tr,n,locale,dir,href}=useI18n();

  return <div className="world-flat-map" data-ui-sound="handled" aria-label={t("خريطة الوجهات ثنائية الأبعاد")} data-testid="world-flat-map">
    <div className="world-map-grid" aria-hidden="true" />
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="world-flat-paths" aria-hidden="true">
      {worldDestinations.flatMap((destination) => destination.relationships.map((relationship) => {
        const target = worldDestinations.find((item) => item.surahId === relationship.targetId);
        if (!target) return null;
        const a = mapPoint(destination), b = mapPoint(target);
        return <g key={`${destination.surahId}-${target.surahId}`}><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="world-path-glow" /><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="world-path-line" /></g>;
      }))}
    </svg>
    {worldDestinations.map((destination) => {
      const point = mapPoint(destination);
      return <button key={destination.surahId} data-flat-surah={destination.surahId} type="button" className={`world-map-place ${selectedId === destination.surahId ? 'is-selected' : ''}`} style={{ left: `${point.x}%`, top: `${point.y}%` }} onClick={() => onSelect(destination.surahId)} aria-pressed={selectedId === destination.surahId} aria-label={t("اختر {p0} على الخريطة",{p0:tr(destination.displayName)})}>
        <span className="world-map-monument" aria-hidden="true"><span />✧</span><strong>{tr(destination.displayName)}</strong><small>{t("سورة")} {n(destination.surahId)}</small>
      </button>;
    })}
    <div className="world-flat-caption"><Compass size={17} /> {t("مسار استكشاف · ترتيب مصحفي")}</div>
  </div>;
}

export function WorldExplorer({ initialMode = '3d', profiles = [], mosqueAvailable = false }: { initialMode?: Mode; profiles?: DiscoveryProfile[]; mosqueAvailable?: boolean }) {
 const {t,tr,n,locale,dir,href}=useI18n();

  const router = useRouter();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [hasSelection, setHasSelection] = useState(false);
  const buildingNavigation = useRef<BuildingNavigationHandle>(null);
  const onProjection = useCallback((points: ProjectedBuilding[]) => buildingNavigation.current?.update(points), []);
  const [selectedId, setSelectedId] = useState(worldDestinations[0].surahId);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [quality, setQuality] = useState<'balanced' | 'low'>('balanced');
  const [command, setCommand] = useState<{ kind: CommandKind; seq: number }>({ kind: 'reset', seq: 0 });
  const [ready, setReady] = useState(false);
  const [sceneError, setSceneError] = useState(false);
  const [webglAvailable, setWebglAvailable] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  const sendCommand = useCallback((kind: CommandKind) => setCommand((value) => ({ kind, seq: value.seq + 1 })), []);
  const selectDestination = useCallback((id: number, audible = true) => {
    if (audible) playUiSound('select');
    setSelectedId(id);
    setHasSelection(true);
    setCommand((value) => ({ kind: 'focus', seq: value.seq + 1 }));
  }, []);
  const handleReady = useCallback(() => setReady(true), []);
  const handleError = useCallback(() => { setSceneError(true); setReady(false); setMode('2d'); }, []);
  useEffect(() => {
    if (mode !== '3d') return;
    // Test WebGL2 before importing/mounting the heavy scene. A lost context has
    // its own renderer callback; a user retry probes capability again.
    try {
      const probe = document.createElement('canvas');
      const context = probe.getContext('webgl2', { failIfMajorPerformanceCaveat: false });
      if (!context) { setWebglAvailable(false); handleError(); return; }
      context.getExtension('WEBGL_lose_context')?.loseContext();
      setWebglAvailable(true);
    } catch { setWebglAvailable(false); handleError(); }
  }, [mode, handleError]);
  const changeMode = () => { setReady(false); setSceneError(false); setMode((value) => value === '3d' ? '2d' : '3d'); };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.altKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) { event.preventDefault(); buildingNavigation.current?.move(event.key === 'ArrowLeft' ? 'left' : 'right'); return; }
    if (mode !== '3d') return;
    const keys: Record<string, CommandKind> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', '+': 'zoomIn', '=': 'zoomIn', '-': 'zoomOut', Home: 'reset', Enter: 'focus' };
    if (keys[event.key]) { event.preventDefault(); sendCommand(keys[event.key]); }
  };

  return <section className="world-explorer" data-testid="world-mode" data-mode={mode} data-ready={ready ? 'true' : 'false'} dir={dir}>
    <header className="world-heading">
      <div><span className="world-eyebrow"><Sparkles size={14} /> QURANVERSE / EXPLORER</span><h1>{t("عالمٌ يستحقّ الاستكشاف")}</h1><p>{t("رحلة بصرية بين السور. اختر وجهتك، ثم انتقل إلى القراءة والتفسير.")}</p></div>
      <div className="world-heading-actions">{mosqueAvailable && <Link data-testid="enter-mosque" className="world-button" href={mode === '2d' ? '/world/mosque?view=2d' : '/world/mosque'}>{t("المسجد الرئيسي · بوابات العوالم")}</Link>}<Link href="/" className="world-button world-button-subtle"><Home size={15} /> {t("الرئيسية")}</Link><button type="button" className="world-button" onClick={changeMode}><Layers size={15} />{mode === '3d' ? t("العرض ثنائي الأبعاد") : t("العودة إلى العالم ثلاثي الأبعاد")}</button></div>
    </header>
    <div className="world-journey-strip" aria-label={t("خطوات الاستكشاف")}><span><b>01</b> {t("اختر وجهتك")}</span><span><b>02</b> {t("افتح بطاقة المعرفة")}</span><span><b>03</b> {t("اقرأ أو ابدأ الرحلة")}</span></div>
    <WorldTour onSelect={id => selectDestination(id, false)} />

    <div className="world-stage">
      <div className="world-viewport" tabIndex={0} role="region" aria-label={t("منطقة استكشاف العالم")} aria-describedby="world-instructions" onKeyDown={onKeyDown} data-testid="world-viewport" data-command={command.kind} data-command-seq={command.seq}>
        {mode === '3d' ? webglAvailable && <SceneBoundary onError={handleError}><WorldScene onEnterMosque={mosqueAvailable ? () => router.push('/world/mosque') : undefined} onProjection={onProjection} destinations={worldDestinations} selectedId={selectedId} onSelect={selectDestination} reducedMotion={reducedMotion} command={command} quality={quality} onReady={handleReady} onError={handleError} /></SceneBoundary> : <SpatialMap selectedId={selectedId} onSelect={selectDestination} />}
        {mode === '3d' && !ready && <div className="world-loading" role="status" data-testid="world-loading"><span className="world-loading-mark">✧</span><strong>{t("نهيّئ مساحتك للاستكشاف")}</strong><span>{t("جاري تحميل العالم ثلاثي الأبعاد…")}</span><button type="button" className="world-button" onClick={changeMode}>{t("استخدام العرض ثنائي الأبعاد")}</button></div>}
        <BuildingNavigation ref={buildingNavigation} selectedId={selectedId} active={hasSelection} mode={mode} onSelect={selectDestination} worldEntry={availableSurahWorld(selectedId, profiles.find(item => item.surahId === selectedId)?.journeys)} />
        <div className="world-scene-label" aria-hidden="true"><span className="world-live-dot" /> {mode === '3d' ? t("عالم السور") : t("خريطة السور")}<small>{t("الفصل الأول · ثلاث وجهات")}</small></div>
        <div className="world-compass" aria-hidden="true"><span>{t("ش")}</span><Compass size={31} /></div>
      {mode === '3d' && <div className="world-camera-controls" role="group" aria-label={t("التحكم بالكاميرا")}>
        <button type="button" aria-label={t("تكبير")} onClick={() => sendCommand('zoomIn')}><Plus size={19} /></button><button type="button" aria-label={t("تصغير")} onClick={() => sendCommand('zoomOut')}><Minus size={19} /></button><span />
        <details className="world-pan-controls"><summary aria-label={t("خيارات تحريك الكاميرا")}><Compass size={19} /></summary><div>
          <button type="button" aria-label={t("تحريك الكاميرا إلى اليمين")} onClick={() => sendCommand('right')}><ArrowRight size={17} /></button><button type="button" aria-label={t("تحريك الكاميرا إلى الأعلى")} onClick={() => sendCommand('up')}><ArrowUp size={17} /></button><button type="button" aria-label={t("تحريك الكاميرا إلى الأسفل")} onClick={() => sendCommand('down')}><ArrowDown size={17} /></button><button type="button" aria-label={t("تحريك الكاميرا إلى اليسار")} onClick={() => sendCommand('left')}><ArrowLeft size={17} /></button>
        </div></details><span />
        <button type="button" aria-label={t("إعادة ضبط الكاميرا")} onClick={() => sendCommand('reset')}><RotateCcw size={17} /></button>
      </div>}
      </div>

      <aside className="world-discovery" aria-label={t("الوجهة المختارة")}>
        <DiscoveryCard key={selectedId} surahId={selectedId} profile={profiles.find(item => item.surahId === selectedId)} onReturn={() => { sendCommand('reset'); document.querySelector<HTMLElement>('[data-testid="world-viewport"]')?.focus(); }} />
        <div className="world-panel-divider" />
        <div className="world-route-title"><Map size={15} /><span>{t("وجهات الاستكشاف")}</span><small>{t("٣ / ١١٤")}</small></div>
        <ol className="world-destinations" data-ui-sound="handled" data-tour="destinations">{worldDestinations.map((destination) => <li key={destination.surahId}><button type="button" onClick={() => selectDestination(destination.surahId)} className={selectedId === destination.surahId ? 'is-selected' : ''} aria-pressed={selectedId === destination.surahId} aria-label={t("استكشف {p0}",{p0:tr(destination.displayName)})}><span>{n(destination.surahId)}</span><strong>{tr(destination.displayName)}</strong><Focus size={15} /></button></li>)}</ol>
        <Link className="world-atlas-link" href="/#atlas">{t("استعرض السور الـ١١٤ في الأطلس")} <ArrowUpLeft size={14} /></Link>
      </aside>


    </div>

    <div className="world-status-bar"><p id="world-instructions">{mode === '3d' ? t("اسحب للدوران · مرّر للتقريب · بإصبعين على الهاتف. ركّز على المشهد واستخدم الأسهم، + و −، و Home للعودة.") : t("اختر وجهة على الخريطة أو من قائمة الوجهات، ثم افتح السورة. جميع الوجهات متاحة بلوحة المفاتيح.")}</p><label className="world-quality">{t("جودة العرض")}<select aria-label={t("جودة العرض")} value={quality} disabled={mode === '2d'} onChange={(event) => setQuality(event.target.value as 'balanced' | 'low')}><option value="balanced">{t("متوازنة")}</option><option value="low">{t("اقتصادية")}</option></select></label></div>
    {sceneError && <p className="world-fallback-notice" role="status">{t("تعذر تشغيل WebGL أو فُقد سياق العرض. انتقلنا إلى الخريطة ثنائية الأبعاد لتتمكن من متابعة الاستكشاف.")}</p>}
    {reducedMotion && <p className="world-motion-notice">{t("تقليل الحركة مفعّل وفق إعدادات جهازك؛ انتقالات الكاميرا مباشرة.")}</p>}
    <p className="world-integrity"><ShieldCheck size={15} /><span>{t("عالم هندسي تجريدي للتنقل؛ لا يمثل أماكن تاريخية أو أحداثًا دينية. أسماء السور بيانات فهرسة، والمحتوى النصي لا يُعرض قبل مراجعته واعتماده.")} <Link href="/sources">{t("منهجية التحقق")}</Link></span></p>
  </section>;
}


