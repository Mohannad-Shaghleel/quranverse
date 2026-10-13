'use client';
import {useI18n} from '@/components/i18n';
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import Link from '@/components/i18n';
import { navigationPlacement, realmEntryPlacement, visualNeighbor, type ProjectedBuilding } from '@/lib/world-navigation';
import { worldDestinations } from '@/lib/world';

export type BuildingNavigationHandle = { update: (points: ProjectedBuilding[]) => void; move: (direction: 'left' | 'right') => void };
type Props = { selectedId: number; active: boolean; mode: '2d' | '3d'; onSelect: (id: number) => void; worldEntry?: { href: string | null; label: string } | null };
export const BuildingNavigation = forwardRef<BuildingNavigationHandle, Props>(function BuildingNavigation({ selectedId, active, mode, onSelect, worldEntry }, ref) {
 const {t,tr,n,locale,dir,href}=useI18n();

  const root = useRef<HTMLDivElement>(null);
  const left = useRef<HTMLButtonElement>(null), right = useRef<HTMLButtonElement>(null);
  const entry = useRef<HTMLAnchorElement>(null);
  const points = useRef<ProjectedBuilding[]>([]);
  const update = useCallback((next: ProjectedBuilding[]) => {
    points.current = next;
    const container = root.current?.parentElement;
    if (!container || !root.current) return;
    const placement = navigationPlacement(next, selectedId, container.clientWidth, container.clientHeight);
    root.current.dataset.placement = placement.docked ? 'dock' : 'building';
    if (entry.current) {
      const position = realmEntryPlacement(next, selectedId, container.clientWidth, container.clientHeight);
      entry.current.style.left = `${position.x}px`;
      entry.current.style.top = `${position.y}px`;
      entry.current.style.width = `${position.width}px`;
      root.current.dataset.entryPlacement = position.docked ? 'dock' : 'building';
    }
    for (const direction of ['left', 'right'] as const) {
      const button = direction === 'left' ? left.current : right.current;
      if (!button) continue;
      const target = visualNeighbor(next, selectedId, direction);
      button.disabled = target === null;
      button.dataset.targetId = target === null ? '' : String(target);
      button.title = target === null ? t("لا يوجد مبنى في هذا الاتجاه") : worldDestinations.find(destination => destination.surahId === target)?.displayName ?? '';
      button.style.left = `${placement[direction].x}px`;
      button.style.top = `${placement[direction].y}px`;
    }
  }, [selectedId]);
  const move = useCallback((direction: 'left' | 'right') => {
    const target = visualNeighbor(points.current, selectedId, direction);
    if (target !== null) onSelect(target);
  }, [onSelect, selectedId]);
  useImperativeHandle(ref, () => ({ update, move }), [update, move]);
  useEffect(() => {
    if (mode === '3d') { update(points.current); return; }
    const viewport = root.current?.parentElement;
    if (!viewport) return;
    const flat = () => {
      const box = viewport.getBoundingClientRect();
      update([...viewport.querySelectorAll<HTMLButtonElement>('[data-flat-surah]')].map(button => {
        const rect = button.getBoundingClientRect();
        return { surahId: Number(button.dataset.flatSurah), x: (rect.left + rect.right) / 2 - box.left, y: (rect.top + rect.bottom) / 2 - box.top,
          bounds: { left: rect.left - box.left, top: rect.top - box.top, right: rect.right - box.left, bottom: rect.bottom - box.top } };
      }));
    };
    flat(); const observer = new ResizeObserver(flat); observer.observe(viewport);
    return () => observer.disconnect();
  }, [mode, selectedId, active, update]);
  return <div ref={root} className="world-building-navigation" data-testid="building-navigation" data-tour="neighbors" data-selected-id={selectedId} hidden={!active} role="group" aria-label={t("التنقل بين المباني حسب موضعها المرئي")} onKeyDown={event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); event.stopPropagation(); move(event.key === 'ArrowLeft' ? 'left' : 'right'); }
  }}>
    <div className="world-neighbor-band" aria-hidden="true" />
    <button data-ui-sound="handled" ref={left} className="world-neighbor-arrow" type="button" data-neighbor-direction="left" aria-label={t("المبنى المجاور إلى اليسار")} onClick={() => move('left')}><ArrowLeft size={21} /></button>
    <button data-ui-sound="handled" ref={right} className="world-neighbor-arrow" type="button" data-neighbor-direction="right" aria-label={t("المبنى المجاور إلى اليمين")} onClick={() => move('right')}><ArrowRight size={21} /></button>
    {worldEntry?.href && <Link ref={entry} href={worldEntry.href} className="world-context-entry" data-tour="realm-entry">{tr(worldEntry.label)}</Link>}
    <div className="world-neighbor-caption"><strong aria-live="polite">{worldDestinations.find(destination => destination.surahId === selectedId)?.displayName}</strong><small>{t("الجوار بحسب الشاشة · Alt + ← / →")}</small></div>
  </div>;
});
