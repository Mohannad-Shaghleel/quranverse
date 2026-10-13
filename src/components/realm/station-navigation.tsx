'use client';
import {useI18n} from '@/components/i18n';

import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { JourneyStation } from '@/lib/discovery-types';
import { navigationPlacement, type ProjectedBuilding } from '@/lib/world-navigation';
import { stationNeighbor } from '@/lib/station-navigation';
import './station-navigation.css';

export type StationNavigationHandle = { update: (points: ProjectedBuilding[]) => void };
type Props = { stations: JourneyStation[]; selected: JourneyStation; mode: '2d' | '3d'; onSelect: (id: string) => void };

export const StationNavigation = forwardRef<StationNavigationHandle, Props>(function StationNavigation({ stations, selected, mode, onSelect }, ref) {
 const {t,tr,n,locale,dir,href}=useI18n();

  const root = useRef<HTMLDivElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null), previousButton = useRef<HTMLButtonElement>(null);
  const points = useRef<ProjectedBuilding[]>([]);
  const previous = stationNeighbor(stations, selected.id, 'previous');
  const next = stationNeighbor(stations, selected.id, 'next');
  const update = useCallback((projection: ProjectedBuilding[]) => {
    points.current = projection;
    const viewport = root.current?.parentElement;
    if (!viewport || !root.current) return;
    // surahId is only the presentation ordinal in this local projection contract.
    // Reserve the contextual dock so projected arrows never cover its actions.
    const inset = parseFloat(getComputedStyle(viewport).getPropertyValue('--exploration-dock-space')) || 0;
    const placement = navigationPlacement(projection, selected.order + 1, viewport.clientWidth, Math.max(100, viewport.clientHeight - inset));
    root.current.dataset.placement = placement.docked ? 'dock' : 'station';
    for (const [button, position] of [[nextButton.current, placement.left], [previousButton.current, placement.right]] as const) {
      if (!button) continue;
      button.style.left = `${position.x}px`;
      button.style.top = `${position.y}px`;
    }
  }, [selected.order]);
  useImperativeHandle(ref, () => ({ update }), [update]);
  useEffect(() => {
    const viewport = root.current?.parentElement;
    if (!viewport) return;
    const measure = () => {
      if (mode === '3d') { update(points.current); return; }
      const origin = viewport.getBoundingClientRect();
      update([...viewport.querySelectorAll<HTMLButtonElement>('[data-flat-station]')].map(button => {
        const bounds = button.getBoundingClientRect();
        return { surahId: Number(button.dataset.flatStation), x: (bounds.left + bounds.right) / 2 - origin.left, y: (bounds.top + bounds.bottom) / 2 - origin.top,
          bounds: { left: bounds.left - origin.left, right: bounds.right - origin.left, top: bounds.top - origin.top, bottom: bounds.bottom - origin.top } };
      }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    for (const marker of viewport.querySelectorAll('[data-flat-station]')) observer.observe(marker);
    return () => observer.disconnect();
  }, [mode, selected.id, stations, update]);
  return <div ref={root} className="realm-station-navigation" data-testid="station-navigation" data-selected-id={selected.id} role="group" aria-label={t("التنقل حسب ترتيب محطات الرحلة")}>
    <div className="realm-station-band" aria-hidden="true" />
    <button data-ui-sound="handled" ref={previousButton} type="button" className="realm-station-arrow" data-station-direction="previous" data-target-id={previous?.id ?? ''} disabled={!previous} aria-label={t("السهم إلى المحطة السابقة")} title={previous ? t("المحطة السابقة: {p0}",{p0:tr(previous.title)}) : t("هذه أول محطة")} onClick={() => previous && onSelect(previous.id)}><ArrowRight size={21} /></button>
    <button data-ui-sound="handled" ref={nextButton} type="button" className="realm-station-arrow" data-station-direction="next" data-target-id={next?.id ?? ''} disabled={!next} aria-label={t("السهم إلى المحطة التالية")} title={next ? t("المحطة التالية: {p0}",{p0:tr(next.title)}) : t("هذه آخر محطة")} onClick={() => next && onSelect(next.id)}><ArrowLeft size={21} /></button>
    <div className="realm-station-caption"><strong>{tr(selected.title)}</strong><small>{t("ترتيب الرحلة · Alt + ← / →")}</small></div>
  </div>;
});
