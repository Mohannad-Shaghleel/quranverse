'use client';
import {useI18n,useLocaleHandoff} from '@/components/i18n';
import { useReadingHref, ReaderLink } from '@/components/reader-link';


import dynamic from 'next/dynamic';
import Link from '@/components/i18n';
import { Component, useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, Compass, Layers, Map, Minus, Plus, RotateCcw, ShieldCheck, Sparkles, Maximize, Minimize, PanelRightClose, PanelRightOpen } from 'lucide-react';
import type { EducationalJourney, JourneyStation, RealmCommand, RealmSceneProps } from '@/lib/discovery-types';
import { implementedJuzBuildings, juzDistricts } from '@/lib/juz-exploration';
import { JuzOverview } from './juz-overview';
import { surahs } from '@/lib/surahs';
import { orderedStations, stationNeighbor } from '@/lib/station-navigation';
import type { ProjectedBuilding } from '@/lib/world-navigation';
import { useJourneyProgress } from './use-journey-progress';
import { StationNavigation, type StationNavigationHandle } from './station-navigation';
import { StationSheet } from './station-sheet';
import { playUiSound } from '@/lib/ui-sound';
import { type PrototypeEnvironment } from '@/lib/local-world-prototypes';
import { surahWorldRegistry, portalRoute, mosqueReturnRoute } from '@/lib/surah-world-registry';
import './realm.css';
import './exploration-ux.css';

const RealmScene = dynamic(() => import('./realm-scene'), { ssr: false });
type Mode = '2d' | '3d';
export type ExplorationNavigation = { title: string; returnHref: string; returnLabel: string; destinations: { stationId: string; href: string; label: string; readerHref?: string; readerLabel?: string; note?: string }[] };
function modeHref(href: string, flat: boolean) { const [path, query] = href.split('?'); const params = new URLSearchParams(query); if (flat) params.set('view', '2d'); else params.delete('view'); return path + (params.size ? `?${params}` : ''); }


class RealmBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function stationPoint(station: JourneyStation, stations: JourneyStation[]) {
  const xs = stations.map((item) => item.position[0]), zs = stations.map((item) => item.position[2]);
  return {
    x: 17 + 66 * (station.position[0] - Math.min(...xs)) / (Math.max(...xs) - Math.min(...xs) || 1),
    y: 22 + 53 * (station.position[2] - Math.min(...zs)) / (Math.max(...zs) - Math.min(...zs) || 1),
  };
}

function StationMap({ stations, selectedId, onSelect, compact = false }: { stations: JourneyStation[]; selectedId: string; onSelect: (id: string) => void; compact?: boolean }) {
 const {t,tr,n,locale,dir,href}=useI18n();

  const points = stations.map((station) => stationPoint(station, stations));
  return <div data-ui-sound="handled" className={compact ? 'realm-minimap' : 'realm-flat-map'} aria-label={compact ? t("دليل مواقع المحطات") : t("خريطة المحطات ثنائية الأبعاد")} data-testid={compact ? 'realm-minimap' : 'realm-flat-map'}>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points={points.map((point) => `${point.x},${point.y}`).join(' ')} /></svg>
    {stations.map((station, index) => <button key={station.id} type="button" data-flat-station={compact ? undefined : station.order + 1} style={{ left: `${points[index].x}%`, top: `${points[index].y}%` }} className={selectedId === station.id ? 'is-selected' : ''} aria-pressed={selectedId === station.id} aria-label={`${compact ? t("انتقل إلى") : t("اختر محطة")} ${tr(station.title)}`} onClick={() => onSelect(station.id)}>
      <span>{n(index + 1)}</span>{!compact && <strong>{tr(station.title)}</strong>}
    </button>)}
    {!compact && <span className="realm-flat-caption"><Compass size={15} /> {t("مسار تنظيمي · محتوى قيد المراجعة")}</span>}
  </div>;
}

export function RealmExplorer({ journey, initialMode = '3d', initialStationId, prototypeEnvironment, mosqueHub = false, returnToMosque = false, navigation, juzArchitecture }: { juzArchitecture?: RealmSceneProps['juzArchitecture']; navigation?: ExplorationNavigation; journey: EducationalJourney; initialMode?: Mode; initialStationId?: string; prototypeEnvironment?: PrototypeEnvironment; mosqueHub?: boolean; returnToMosque?: boolean }) {
 const {t,tr,n,locale,dir,href}=useI18n();

  type Handoff={selectedId:string;mode:Mode;quality:'balanced'|'low';infoOpen:boolean;camera?:RealmSceneProps['localeCamera']};
  const restored:Handoff|undefined=useLocaleHandoff<Handoff>('realm:'+journey.id,()=>{
   const canvas=explorer.current?.querySelector('canvas');let camera:Handoff['camera'];
   try{const position=JSON.parse(canvas?.dataset.cameraPosition??'null'),target=JSON.parse(canvas?.dataset.cameraTarget??'null');if([position,target].every(a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)))camera={position,target};}catch{/* No camera in the 2D fallback. */}
   return {selectedId,mode,quality,infoOpen,camera};
  });
  const readingHref = useReadingHref();
  const stations = useMemo(() => orderedStations(journey.stations), [journey.stations]);
  const journeySurah = surahs.find((item) => item.id === journey.surahId)!;
  const [selectedId, setSelectedId] = useState(restored?.selectedId??stations.find(station => station.id === initialStationId)?.id ?? stations[0]?.id ?? '');
  const [mode, setMode] = useState<Mode>(restored?.mode??initialMode);
  const [ready, setReady] = useState(false);
  const [webglAvailable, setWebglAvailable] = useState(false);
  const [sceneError, setSceneError] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [quality, setQuality] = useState<'balanced' | 'low'>(restored?.quality??'balanced');
  const [command, setCommand] = useState<RealmCommand>({ kind: 'reset', seq: 0 });
  const [visitedNotice, setVisitedNotice] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const explorer = useRef<HTMLElement>(null);
  const fullscreenTrigger = useRef<HTMLButtonElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenError, setFullscreenError] = useState('');
  const [infoOpen, setInfoOpen] = useState(restored?.infoOpen??false);
  const infoTrigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!infoOpen) return;
    const close = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault(); setInfoOpen(false); infoTrigger.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener('keydown', close, true);
    return () => document.removeEventListener('keydown', close, true);
  }, [infoOpen]);
  useEffect(() => {
    const target = () => explorer.current?.closest('[data-world-fullscreen]') ?? explorer.current;
    let wasFullscreen = false;
    const changed = () => { const active = Boolean(target() && document.fullscreenElement === target()); setFullscreen(active); if (wasFullscreen && !active) fullscreenTrigger.current?.focus({ preventScroll: true }); wasFullscreen = active; };
    const escape = (event: globalThis.KeyboardEvent) => { if (event.key === 'Escape' && !event.defaultPrevented && document.fullscreenElement === target() && !document.querySelector('dialog[open]')) { event.preventDefault(); void document.exitFullscreen().catch(() => {}); } };
    changed();
    document.addEventListener('fullscreenchange', changed);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('fullscreenchange', changed); document.removeEventListener('keydown', escape); };
  }, []);
  const toggleFullscreen = async () => {
    const target = explorer.current?.closest('[data-world-fullscreen]') ?? explorer.current;
    try { setFullscreenError(''); if (document.fullscreenElement) await document.exitFullscreen(); else if (target?.requestFullscreen) await target.requestFullscreen(); else setFullscreenError(t("العرض الكامل غير مدعوم في هذا المتصفح.")); }
    catch { setFullscreenError(t("تعذر فتح العرض الكامل؛ يمكنك متابعة الاستكشاف هنا.")); }
  };
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetPeek, setSheetPeek] = useState(false);
  const collapsed = useRef(false);
  const sheetTrigger = useRef<HTMLButtonElement>(null);
  const stationNavigation = useRef<StationNavigationHandle>(null);
  const progress = useJourneyProgress(journey);
  const index = Math.max(0, stations.findIndex((station) => station.id === selectedId));
  const selected = stations[index];
  const roadmap = juzArchitecture?.kind === 'hub';
  const selectedBuilding = roadmap ? implementedJuzBuildings.find(building => building.stationId === selected?.id) : undefined;
  const visibleNavigation = roadmap ? stations.filter(station => implementedJuzBuildings.find(building => building.stationId === station.id)?.districtId === selectedBuilding?.districtId) : stations;
  const destination = navigation?.destinations.find(item => item.stationId === selected?.id);
  const structural = Boolean(navigation?.destinations.length);
  const portal = mosqueHub && !navigation ? surahWorldRegistry.find(world => world.surahId === selected?.surahId) : undefined;
  const surah = destination ? surahs[selected.surahId - 1] : portal ? surahs[portal.surahId - 1] : journeySurah;

  useEffect(() => {
    const media = window.matchMedia('(max-width: 760px)');
    const update = () => { setMobile(media.matches); if (media.matches) setInfoOpen(false); else { setSheetOpen(false); setSheetPeek(false); } };
    update(); media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(media.matches);
    update(); media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  const sendCommand = useCallback((kind: RealmCommand['kind']) => setCommand((value) => ({ kind, seq: value.seq + 1 })), []);
  useEffect(() => { if (roadmap && initialStationId && !restored) setCommand(value => ({ kind: 'focus', seq: value.seq + 1 })); }, [roadmap, initialStationId]);
  const select = useCallback((id: string) => { playUiSound('station'); setSelectedId(id); setSheetPeek(false); setVisitedNotice(null); setCommand((value) => ({ kind: 'focus', seq: value.seq + 1 })); }, []);
  useEffect(() => {
    if (collapsed.current && sheetPeek && !sheetOpen) { collapsed.current = false; sheetTrigger.current?.focus({ preventScroll: true }); }
  }, [sheetPeek, sheetOpen]);
  const openSheet = () => { playUiSound('open'); setSheetOpen(true); setSheetPeek(false); };
  const closeSheet = () => { playUiSound('close'); setSheetOpen(false); setSheetPeek(false); };
  const onProjection = useCallback((points: ProjectedBuilding[]) => stationNavigation.current?.update(points), []);
  const handleError = useCallback(() => { setSceneError(true); setReady(false); setMode('2d'); }, []);
  const handleReady = useCallback(() => setReady(true), []);
  useEffect(() => {
    if (mode !== '3d') return;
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
    if (event.altKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      event.preventDefault();
      const target = stationNeighbor(stations, selectedId, event.key === 'ArrowLeft' ? 'next' : 'previous');
      if (target) select(target.id);
      return;
    }
    if (event.target !== event.currentTarget) return;
    if (event.key === '[' || event.key === ']') {
      event.preventDefault(); select(stations[Math.max(0, Math.min(stations.length - 1, index + (event.key === ']' ? 1 : -1)))].id); return;
    }
    if (mode !== '3d') return;
    const keys: Record<string, RealmCommand['kind']> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', '+': 'zoomIn', '=': 'zoomIn', '-': 'zoomOut', Home: 'reset', Enter: 'focus' };
    if (keys[event.key]) { event.preventDefault(); sendCommand(keys[event.key]); }
  };

  if (!selected) return <section className="realm-explorer" dir={dir}><h1>{t("محطات الرحلة قيد الإعداد")}</h1><Link href="/world">{t("العودة إلى الخريطة")}</Link></section>;
  const approved = selected.contentStatus === 'verified' && selected.content && selected.content.evidence.length > 0 ? selected.content : null;
  const knowledgePanel = (
    <aside className="realm-knowledge" aria-label={t("معرفة المحطة")} data-testid="knowledge-panel" data-station-id={selected.id}>
      <div className="realm-panel-kicker"><span>{t("محطة الاستكشاف")} {n(index + 1)}</span><span className="realm-panel-count">{n(index + 1)} / {n(stations.length)}</span></div><div className="realm-panel-breadcrumb">{navigation?.title ? tr(navigation.title) : (mosqueHub ? t("بوابات العوالم") : t("رحلة {p0}",{p0:tr(surah.name)}))}<span aria-hidden="true"> / </span>{t("المحطة الحالية")}</div><h2>{tr(selected.title)}</h2><p className="realm-purpose">{tr(selected.purpose)}</p>
      {structural || mosqueHub ? <div className="realm-pending"><strong>{t("معاينة فنية غير معتمدة")}</strong><p>{t("مجسمات فنية للاستكشاف فقط، دون تفسير أو تصوير لأحداث قرآنية.")}</p>{destination?.note && <p>{tr(destination.note)}</p>}</div> : approved ? <div className="realm-approved"><span className="realm-state"><ShieldCheck size={14} /> {t("محتوى معتمد بمراجع")}</span><p>{approved.text}</p><ul>{approved.evidence.map((evidence) => <li key={evidence.id}><Link href="/sources">{t("المصدر")} {n(evidence.sourceId)} {t("· صفحة")} {n(evidence.pageNumber)}</Link>{evidence.location && <span> · {evidence.location}</span>}</li>)}</ul></div> : <div className="realm-pending"><ShieldCheck size={22} /><strong>{t("المحتوى التعليمي قيد المراجعة والتوثيق")}</strong><p>{t("هذا عنوان تنظيمي أولي. لا يتضمن تفسيرًا معتمدًا أو وقائع منشورة، وستظهر المادة بعد توثيق مصادرها ومراجعتها بشريًا.")}</p></div>}
      {approved && selected.verseReferences.length > 0 && <div className="realm-references"><h3>{t("مراجع الآيات")}</h3>{selected.verseReferences.map((reference) => <ReaderLink key={`${reference.surahId}-${reference.ayahFrom}-${reference.ayahTo}`} surah={reference.surahId} ayah={reference.ayahFrom} hash="#tafsir">{t("الآيات")} {n(reference.ayahFrom)}–{n(reference.ayahTo)}</ReaderLink>)}</div>}
      {!mosqueHub && <Link className="realm-read" href={destination?.readerHref ?? readingHref(surah.id)}><BookOpen size={17} /> {destination?.readerLabel ? tr(destination.readerLabel) : t("اقرأ سورة {p0}",{p0:tr(surah.name)})}<ArrowLeft size={15} /></Link>}{!mosqueHub && !structural && <Link className="realm-related" href={`/knowledge?surah=${surah.id}`}>{t("استكشف العلاقات الموثقة")} <ArrowLeft size={14} /></Link>}
      {!prototypeEnvironment && <div className="realm-progress"><h3>{t("مساحتك الشخصية")}</h3><label className="realm-progress-opt"><input type="checkbox" checked={progress.enabled} onChange={(event) => progress.setEnabled(event.target.checked)} /> {t("حفظ تقدمي على هذا الجهاز (اختياري)")}</label><p>{t("سجل زيارات محطات فقط؛ يمكنك القراءة والاستكشاف دون حفظ أو حساب.")}</p>{progress.enabled && <><div className="realm-progress-count">{t("المحطات التي زرتها:")} {n(progress.visited.length)} / {n(stations.length)}</div><div className="realm-progress-destinations">{t("الوجهات التي زرتها:")} {progress.visitedSurahs.length ? progress.visitedSurahs.map(id => <ReaderLink key={id} surah={id}>{tr(surahs[id - 1]?.name??'')}</ReaderLink>) : t("لم تُسجل زيارة بعد")}</div><button type="button" className="realm-button realm-progress-mark" disabled={progress.visited.includes(selected.id)} onClick={() => { progress.markVisited(selected.id); setVisitedNotice(selected.id); }}><Check size={15} />{progress.visited.includes(selected.id) ? t("تمت زيارة المحطة") : t("تعليم المحطة كمُزارة")}</button>{progress.enabled && !progress.error && visitedNotice === selected.id && <p className="realm-visit-feedback" role="status"><Check size={14} /> {t("حُفظت زيارة هذه المحطة في سجلك الشخصي.")}</p>}{progress.resumeStationId && <button type="button" className="realm-button" onClick={() => select(progress.resumeStationId!)}>{t("استئناف الرحلة")}</button>}<button type="button" className="realm-clear" onClick={() => { progress.reset(); setVisitedNotice(null); }}>{t("مسح التقدم")}</button></>}{progress.error && <p role="status" className="realm-progress-error">{progress.error && tr(progress.error)}</p>}</div>}
      {mobile && <div className="station-sheet-steps" data-ui-sound="handled"><button className="realm-button" disabled={index === 0} onClick={() => select(stations[index - 1].id)}>{t("المحطة السابقة داخل المعرفة")}</button><button className="realm-button" disabled={index === stations.length - 1} onClick={() => select(stations[index + 1].id)}>{t("المحطة التالية داخل المعرفة")}</button></div>}
    </aside>
  );
  return <section ref={explorer} className="realm-explorer scene-first exploration-workspace" data-juz-architecture={juzArchitecture?.kind} data-district={selectedBuilding?.districtId} data-info-open={infoOpen} data-station-count={stations.length} dir={dir} data-testid="realm-mode" data-mode={mode} data-ready={ready ? 'true' : 'false'} data-stage={index % 5} data-sheet-state={!mobile ? 'desktop' : sheetOpen ? 'expanded' : sheetPeek ? 'peek' : 'closed'}>
    <nav className="exploration-breadcrumb" aria-label={t("موقعك في الاستكشاف")}><Link href="/">{t("الرئيسية")}</Link><span aria-hidden="true">/</span>{!mosqueHub && <><Link href={modeHref(returnToMosque || navigation ? '/world/mosque' : '/world', mode === '2d')}>{t("المسجد الرئيسي")}</Link><span aria-hidden="true">/</span></>}<span aria-current="page">{mosqueHub ? t("خريطة الأجزاء") : navigation?.title ?? t("عالم {p0}",{p0:tr(surah.name)})}</span></nav>
    <header className="realm-heading"><div><span className="realm-eyebrow"><Sparkles size={13} /> QURANVERSE / EXPLORE</span><h1>{roadmap ? t("المسجد الرئيسي") : navigation?.title ?? t("عالم {p0}",{p0:tr(surah.name)})}</h1></div><div className="realm-heading-actions">{navigation ? <Link className="realm-button" data-testid="return-hub" href={modeHref(navigation.returnHref, mode === '2d')}>{tr(navigation.returnLabel)}</Link> : returnToMosque ? <Link className="realm-button" data-testid="return-mosque" href={mosqueReturnRoute(journey.surahId, mode === '2d')}>{t("العودة إلى المسجد")}</Link> : <Link className="realm-button" href={mosqueHub ? '/' : '/world'}><Map size={15} /> {mosqueHub ? t("الرئيسية") : t("العودة إلى الخريطة")}</Link>}<button className="realm-button" type="button" onClick={changeMode}><Layers size={15} />{mode === '3d' ? t("العرض ثنائي الأبعاد") : t("العودة إلى العالم ثلاثي الأبعاد")}</button><button ref={fullscreenTrigger} className="realm-button" type="button" onClick={toggleFullscreen} aria-label={fullscreen ? t("إنهاء ملء الشاشة") : t("ملء الشاشة")}>{fullscreen ? <Minimize size={17}/> : <Maximize size={17}/>}</button>{!mobile && <button ref={infoTrigger} className="realm-button" type="button" aria-expanded={infoOpen} aria-controls="realm-info" onClick={() => setInfoOpen(!infoOpen)}>{infoOpen ? <PanelRightClose size={17}/> : <PanelRightOpen size={17}/>} {t("معلومات المحطة")}</button>}</div></header>

    {fullscreenError && <p role="status" className="realm-notice">{tr(fullscreenError)}</p>}
    {roadmap && <nav className="juz-roadmap-controls" aria-label={t("التنقل في أحياء الأجزاء")} data-ui-sound="handled">
      <label>{t("الحي")}<select aria-label={t("اختر الحي")} value={selectedBuilding?.districtId ?? 'A'} onChange={event => { const building = implementedJuzBuildings.find(item => item.districtId === event.target.value); if (building) { select(building.stationId); sendCommand('district'); } }}>{juzDistricts.map(district => <option key={district.id} value={district.id}>{tr(district.label)}</option>)}</select></label>
      <label>{t("الجزء")}<select aria-label={t("اختر الجزء")} value={selectedBuilding?.juzId ?? 1} onChange={event => { const building = implementedJuzBuildings.find(item => item.juzId === Number(event.target.value)); if (building) select(building.stationId); }}>{implementedJuzBuildings.map(building => <option key={building.juzId} value={building.juzId}>{t("الجزء")} {n(building.juzId)}</option>)}</select></label>
    </nav>}
    <div className="realm-stage"><div className="realm-landscape">
      <div className="realm-viewport" tabIndex={0} role="region" aria-label={t("مساحة رحلة الاستكشاف")} aria-describedby="realm-instructions" data-testid="realm-viewport" data-command={command.kind} data-command-seq={command.seq} onKeyDown={onKeyDown}>
        {mode === '3d' ? webglAvailable && <RealmBoundary onError={handleError}><RealmScene localeCamera={restored?.camera} juzArchitecture={juzArchitecture} prototypeEnvironment={prototypeEnvironment} stations={stations} selectedId={selected.id} onSelect={select} reducedMotion={reducedMotion} command={command} quality={quality} onReady={handleReady} onError={handleError} onProjection={onProjection} /></RealmBoundary> : roadmap ? <JuzOverview selectedId={selected.id} onSelect={select}/> : juzArchitecture?.kind === 'interior' && stations.length > 8 ? <div className="juz-flat-interior" data-testid="realm-flat-map">{stations.map(station => <button key={station.id} type="button" className={station.id === selected.id ? 'is-selected' : ''} aria-pressed={station.id === selected.id} onClick={() => select(station.id)}>{tr(station.title)}<small>{tr(station.purpose)}</small></button>)}</div> : <StationMap stations={stations} selectedId={selected.id} onSelect={select} />}
        {mode === '3d' && !ready && <div className="realm-loading" role="status"><span>✧</span><strong>{t("نهيّئ مسار الاستكشاف")}</strong><small>{t("جاري تحميل البيئة ثلاثية الأبعاد…")}</small><button className="realm-button" type="button" onClick={changeMode}>{t("استخدام العرض ثنائي الأبعاد")}</button></div>}
        <p className="exploration-hint" id="exploration-hint"><Compass size={14}/>{mode === '3d' ? (roadmap ? t("اختر مبنى، ثم ادخل وجهتك · اسحب لتغيير الزاوية") : t("اختر محطة أو استخدم السهمين · اسحب لتغيير الزاوية")) : t("اختر وجهة من الخريطة، ثم تابع من البطاقة أدناه")}</p>
        {stations.length > 1 && <StationNavigation ref={stationNavigation} stations={stations} selected={selected} mode={mode} onSelect={select} />}
      <div className="realm-toolbar"><div role="group" aria-label={t("التحكم بكاميرا الرحلة")} className="realm-camera-controls">{mode === '3d' && <><button type="button" aria-label={t("تكبير")} onClick={() => sendCommand('zoomIn')}><Plus size={18} /></button><button type="button" aria-label={t("تصغير")} onClick={() => sendCommand('zoomOut')}><Minus size={18} /></button><button type="button" aria-label={t("إعادة ضبط الكاميرا")} onClick={() => sendCommand('reset')}><RotateCcw size={17} /></button></>}<span className="realm-location-text">{n(index + 1)} / {n(stations.length)} · {tr(selected.title)}</span></div></div>
        <div className="exploration-destination" aria-live="polite" aria-atomic="true" data-current-station={selected.id}>
          <div className="exploration-destination-copy"><span>{roadmap ? t("وجهتك المختارة") : t("المحطة {p0} من {p1}",{p0:n(index + 1),p1:n(stations.length)})}</span><strong>{tr(selected.title)}</strong></div>
          <div className="exploration-destination-actions" data-ui-sound="handled">
            {destination ? <><Link className="realm-button exploration-enter" data-testid="enter-destination" href={modeHref(destination.href, mode === '2d')}>{tr(destination.label)}<ArrowLeft size={16}/></Link>{destination.readerHref && destination.readerHref !== destination.href && <Link className="realm-button exploration-read" href={destination.readerHref}><BookOpen size={16}/> {t("القراءة")}</Link>}</> : portal ? <Link className="realm-button exploration-enter" data-testid="enter-portal" href={portalRoute(portal, mode === '2d')}>{tr(portal.portal.label)}<ArrowLeft size={16}/></Link> : <ReaderLink className="realm-button exploration-read" surah={surah.id}><BookOpen size={16}/> {t("اقرأ السورة")}</ReaderLink>}
            {mobile && <button ref={sheetTrigger} type="button" className="realm-button exploration-details" aria-label={t("معرفة المحطة الحالية")} aria-haspopup="dialog" aria-expanded={sheetOpen} onClick={openSheet}>{sheetPeek ? t("فتح التفاصيل") : t("التفاصيل")}</button>}
          </div>
        </div>
      </div>
      <details className="exploration-directory"><summary><Map size={16}/>{roadmap ? t("الوجهات المتاحة في هذا الحي") : t("المحطات المتاحة · اختر محطتك")}<span>{n(visibleNavigation.length)}</span></summary>
      <nav className="realm-navigation" data-ui-sound="handled" aria-label={t("محطات الرحلة")}><div className="realm-navigation-label"><Compass size={16} /><span>{t("مسارك داخل الرحلة")}<small>{t("اختر محطة للتركيز عليها")}</small></span></div><details className="realm-map-details"><summary>{t("دليل مواقع المحطات")}</summary><StationMap compact stations={stations} selectedId={selected.id} onSelect={select} /></details>{juzArchitecture?.kind === 'interior' && stations.length > 8 && <label className="juz-station-select">{t("محطات السور")}<select aria-label={t("اختر محطة السورة")} value={selected.id} onChange={event => select(event.target.value)}>{stations.map(station => <option key={station.id} value={station.id}>{n(station.order + 1)} · {tr(station.title)}</option>)}</select></label>}<ol>{visibleNavigation.slice(0, juzArchitecture?.kind === 'interior' && stations.length > 8 ? 0 : undefined).map((station) => <li key={station.id}><button type="button" aria-label={t("استكشف محطة {p0}",{p0:tr(station.title)})} aria-current={selected.id === station.id ? 'step' : undefined} className={selected.id === station.id ? 'is-selected' : ''} onClick={() => select(station.id)}><span>{n(station.order + 1)}</span><strong>{tr(station.title)}</strong>{progress.visited.includes(station.id) && <Check size={13} aria-label={t("تمت الزيارة")} />}</button></li>)}</ol></nav></details>
    </div>
    {mobile ? <>
      <StationSheet open={sheetOpen} onClose={closeSheet} onCollapse={() => { playUiSound('close'); collapsed.current = true; setSheetOpen(false); setSheetPeek(true); }} returnFocus={sheetTrigger}>{knowledgePanel}</StationSheet>
    </> : infoOpen && <div id="realm-info" className="realm-info">{knowledgePanel}</div>}</div>
    <details className="exploration-help"><summary>{t("كيف أتنقل؟ · إعدادات العرض")}</summary><footer className="realm-footer"><p id="realm-instructions">{mode === '3d' ? t("اسحب للدوران، ومرّر للتقريب. بعد التركيز على المشهد: الأسهم لتحريك الكاميرا، + و − للتقريب، Home لإعادة الضبط.") : t("اختر محطة من الخريطة أو القائمة. أزرار المحطة السابقة والتالية متاحة دون الحاجة إلى WebGL.")} {t("استخدم [ و ] أو Alt مع السهم الأيسر للمحطة التالية والأيمن للمحطة السابقة عند التركيز على المشهد.")}</p><label>{t("جودة العرض")}<select aria-label={t("جودة عرض الرحلة")} value={quality} disabled={mode === '2d'} onChange={(event) => setQuality(event.target.value as 'balanced' | 'low')}><option value="balanced">{t("متوازنة")}</option><option value="low">{t("اقتصادية")}</option></select></label></footer></details>
    <details className="prototype-realm-notice" aria-label={t("حالة النموذج الفني")}><summary>{prototypeEnvironment ? t("معاينة فنية غير معتمدة") : t("بيئة تعليمية رمزية · المحتوى قيد المراجعة")}</summary><p>{tr(journey.description.replace(/^TEST_ONLY · /, ''))} {t("المباني رمزية، ولا تمثل أحداثًا أو أماكن تاريخية. لا تُنشر مادة دينية قبل اعتمادها.")} {prototypeEnvironment && t("حفظ التقدم غير متاح لهذا النموذج لحماية سجلك القائم.")}</p><Link href="/sources">{t("المصادر ومنهجية التحقق")}</Link></details>
    {sceneError && <p className="realm-notice" role="status">{t("تعذر تشغيل WebGL أو فُقد سياق العرض. يمكنك متابعة الرحلة بالخريطة ثنائية الأبعاد.")}</p>}{reducedMotion && <p className="realm-notice">{t("تقليل الحركة مفعّل؛ انتقالات الكاميرا مباشرة.")}</p>}
    <p className="realm-integrity"><ShieldCheck size={16} /><span>{t("بيئة هندسية رمزية لتنظيم التعلّم، لا تمثل مكانًا تاريخيًا أو تجسيدًا لأشخاص. عناوين المحطات لا تعني اعتماد تفسيرها.")} <Link href="/sources">{t("المصادر ومنهجية التحقق")}</Link></span></p>
  </section>;
}



