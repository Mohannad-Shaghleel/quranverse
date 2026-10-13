'use client';
import {useI18n} from '@/components/i18n';

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Volume2, VolumeX, SlidersHorizontal, X } from 'lucide-react';
import { SOUND_STORAGE_KEY, uiSound, playUiSound } from '@/lib/ui-sound';
import './sound-control.css';

const serverPreference = { version: 1 as const, enabled: false, volume: 0.22 };

export function SoundControl() {
 const {t,tr,n,locale,dir,href}=useI18n();

  const preference = useSyncExternalStore(uiSound.subscribe, uiSound.getSnapshot, () => serverPreference);
  const [settings, setSettings] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);
  const close = (restore = true) => {
    setSettings(false); setPosition(null);
    if (restore) { playUiSound('close'); trigger.current?.focus({ preventScroll: true }); }
  };
  useLayoutEffect(() => {
    if (!settings) return;
    const place = () => {
      if (!trigger.current || !panel.current) return;
      const anchor = trigger.current.getBoundingClientRect(), box = panel.current.getBoundingClientRect();
      const viewport = window.visualViewport;
      const x = viewport?.offsetLeft ?? 0, y = viewport?.offsetTop ?? 0;
      const width = viewport?.width ?? innerWidth, height = viewport?.height ?? innerHeight;
      const left = Math.max(x + 16, Math.min(anchor.right - box.width, x + width - box.width - 16));
      const preferredTop = anchor.bottom + 10;
      const top = Math.max(y + 16, Math.min(preferredTop + box.height <= y + height - 16 ? preferredTop : anchor.top - box.height - 10, y + height - box.height - 16));
      setPosition(old => old?.left === left && old?.top === top ? old : { left, top });
    };
    place(); panel.current?.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true });
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); } };
    const outside = (event: PointerEvent) => { if (event.target instanceof Node && !root.current?.contains(event.target)) close(false); };
    document.addEventListener('keydown', escape, true);
    document.addEventListener('pointerdown', outside);
    window.addEventListener('resize', place); window.addEventListener('scroll', place, true);
    window.visualViewport?.addEventListener('resize', place); window.visualViewport?.addEventListener('scroll', place);
    return () => {
      document.removeEventListener('keydown', escape, true); document.removeEventListener('pointerdown', outside);
      window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true);
      window.visualViewport?.removeEventListener('resize', place); window.visualViewport?.removeEventListener('scroll', place);
    };
  }, [settings]);
  useEffect(() => {
    try { uiSound.restore(localStorage.getItem(SOUND_STORAGE_KEY)); } catch { /* optional storage */ }
    const visibility = () => { if (document.visibilityState === 'hidden') uiSound.pause(); };
    const pageHide = () => uiSound.pause();
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', pageHide);
    return () => {
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', pageHide);
      // Route remounts must not truncate a navigation sound. The singleton is
      // suspended by mute, visibility/pagehide, or explicitly disposed instead.
    };
  }, []);
  return <div ref={root} className="sound-control" data-ui-sound="handled">
    <button type="button" className="sound-toggle" aria-pressed={preference.enabled} aria-label={preference.enabled ? t("إيقاف المؤثرات الصوتية") : t("تفعيل المؤثرات الصوتية")} onClick={() => uiSound.setEnabled(!preference.enabled)}>
      {preference.enabled ? <Volume2 size={17} aria-hidden="true" /> : <VolumeX size={17} aria-hidden="true" />}<span>{t("الصوت")} {preference.enabled ? t("مفعّل") : t("مغلق")}</span>
    </button>
    <button ref={trigger} type="button" className="sound-settings-toggle" aria-label={t("إعدادات الصوت")} aria-expanded={settings} aria-controls="sound-settings" aria-haspopup="dialog" onClick={() => { if (settings) close(); else { playUiSound('open'); setSettings(true); } }}><SlidersHorizontal size={15} aria-hidden="true" /></button>
    {settings && <div ref={panel} id="sound-settings" role="dialog" aria-label={t("إعدادات المؤثرات الصوتية")} className="sound-settings" style={{ left: position?.left ?? 0, top: position?.top ?? 0, visibility: position ? 'visible' : 'hidden' }}>
      <button type="button" className="sound-settings-close" aria-label={t("إغلاق إعدادات الصوت")} onClick={() => close()}><X size={16} aria-hidden="true" /> {t("إغلاق")}</button>
      <label htmlFor="sound-volume">{t("مستوى المؤثرات")} <output>{Math.round(preference.volume * 100)}{t("٪")}</output></label>
      <input id="sound-volume" type="range" min="0" max="100" step="5" value={Math.round(preference.volume * 100)} onChange={(event) => uiSound.setVolume(Number(event.target.value) / 100)} />
      <small>{t("اختياري · دون موسيقى أو تلاوة تلقائية")}</small>
    </div>}
  </div>;
}
