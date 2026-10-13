'use client';
import {useI18n} from '@/components/i18n';

import { useCallback, useEffect, useRef, useState } from 'react';
import { CircleHelp, Compass, X } from 'lucide-react';
import { readWorldTourRecord, saveWorldTourRecord, worldTourSteps } from '@/lib/world-tour';
import './world-tour.css';

export function WorldTour({ onSelect }: { onSelect: (id: number) => void }) {
 const {t,tr,n,locale,dir,href}=useI18n();

  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [storageFailed, setStorageFailed] = useState(false);
  const helpRef = useRef<HTMLButtonElement>(null);
  const userStepChange = useRef(false);
  const current = worldTourSteps[step];

  useEffect(() => {
    try { setOpen(!readWorldTourRecord(window.localStorage)); }
    catch { setOpen(true); }
  }, []);

  useEffect(() => {
    if (!open) return;
    let target: HTMLElement | null = null;
    let previousTabIndex: string | null = null;
    let changedTabIndex = false;
    const frame = requestAnimationFrame(() => {
      target = document.querySelector<HTMLElement>(`[data-tour="${current.target}"]`);
      if (!target) return;
      target.classList.add('world-tour-target');
      if (userStepChange.current) {
        userStepChange.current = false;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        target.scrollIntoView({ block: 'nearest', behavior: reduced ? 'instant' : 'smooth' });
        if (!target.matches('a[href], button, input, select, textarea, [tabindex]')) {
          previousTabIndex = target.getAttribute('tabindex');
          target.setAttribute('tabindex', '-1');
          changedTabIndex = true;
        }
        target.focus({ preventScroll: true });
      }
    });
    return () => {
      cancelAnimationFrame(frame);
      target?.classList.remove('world-tour-target');
      if (target && changedTabIndex) {
        if (previousTabIndex === null) target.removeAttribute('tabindex');
        else target.setAttribute('tabindex', previousTabIndex);
      }
    };
  }, [open, current]);

  const navigate = (next: number) => {
    userStepChange.current = true;
    if (next === 1) {
      const neighbors = document.querySelector<HTMLElement>('[data-tour="neighbors"]');
      if (!neighbors || neighbors.hidden || neighbors.getClientRects().length === 0) onSelect(1);
    }
    if (next === 3) onSelect(3);
    setStep(next);
  };
  const close = useCallback((completed: boolean) => {
    try { setStorageFailed(!saveWorldTourRecord(window.localStorage, completed)); }
    catch { setStorageFailed(true); }
    setOpen(false);
    helpRef.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    if (!open) return;
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); close(false); }
    };
    document.addEventListener('keydown', onEscape);
    return () => document.removeEventListener('keydown', onEscape);
  }, [open, close]);
  const restart = () => {
    userStepChange.current = true;
    setStep(0);
    setOpen(true);
  };
  return <section className="world-tour" aria-label={t("مساعدة الاستكشاف")} dir={dir} data-testid="world-tour">
    <button ref={helpRef} type="button" className="world-tour-help" aria-expanded={open} aria-controls="world-tour-panel" onClick={restart}><CircleHelp size={16} /> {open ? t("إعادة الجولة") : t("مساعدة الاستكشاف")}</button>
    {open && <div id="world-tour-panel" className="world-tour-panel" role="region" aria-labelledby="world-tour-title" data-step={step + 1}>
      <div className="world-tour-copy" aria-live="polite" aria-atomic="true">
        <span className="world-tour-counter"><Compass size={15} /> {t("دليلك إلى العالم ·")} {step + 1} / {worldTourSteps.length}</span>
        <h2 id="world-tour-title">{tr(current.title)}</h2>
        <p>{tr(current.description)}</p><small>{tr(current.action)}</small>
      </div>
      <div className="world-tour-actions" role="group" aria-label={t("خطوات الجولة")}>
        <button type="button" onClick={() => navigate(step - 1)} disabled={step === 0}>{t("السابق")}</button>
        {step < worldTourSteps.length - 1 ? <button type="button" className="world-tour-primary" onClick={() => navigate(step + 1)}>{t("التالي")}</button> : <button type="button" className="world-tour-primary" onClick={() => close(true)}>{t("إنهاء")}</button>}
        <button type="button" className="world-tour-skip" onClick={() => close(false)}><X size={14} /> {t("تخطي")}</button>
      </div>
    </div>}
    {storageFailed && <p className="world-tour-storage" role="status">{t("تعذر حفظ حالة الجولة على هذا المتصفح. يمكنك إعادة فتحها من المساعدة.")}</p>}
  </section>;
}

export default WorldTour;
