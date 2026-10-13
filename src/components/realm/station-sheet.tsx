'use client';
import {useI18n} from '@/components/i18n';

import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { X } from 'lucide-react';

/** Browser modal provides focus containment and inert background without a second UI toolkit. */
export function StationSheet({ open, onClose, onCollapse, returnFocus, children }: {
  open: boolean; onClose: () => void; onCollapse?: () => void; returnFocus: RefObject<HTMLButtonElement | null>; children: ReactNode;
}) {
 const {t,tr,n,locale,dir,href}=useI18n();

  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!open || !element) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    element.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      element.close();
      document.body.style.overflow = previousOverflow;
      // A pointer selection on canvas may leave body focused. Use the explicit reopen control then.
      if (previousFocus?.isConnected && previousFocus !== document.body && !element.contains(previousFocus)) previousFocus.focus({ preventScroll: true });
      else returnFocus.current?.focus({ preventScroll: true });
    };
  }, [open, returnFocus]);
  return <dialog ref={dialog} className="station-sheet" aria-label={t("معرفة المحطة")} onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => { if (event.target === event.currentTarget) onClose(); }} onKeyDown={event => {
    if (event.key !== 'Tab') return;
    const controls = [...event.currentTarget.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),[tabindex="0"]')].filter(element => element.getClientRects().length > 0);
    const first = controls[0], last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }}>
    <div className="station-sheet-handle" aria-hidden="true"/>
    <button type="button" className="station-sheet-close" data-ui-sound="handled" aria-label={t("إغلاق معرفة المحطة")} autoFocus onClick={onClose}><X size={18}/> {t("العودة إلى المشهد")}</button>
    {onCollapse && <button type="button" className="station-sheet-collapse" data-ui-sound="handled" onClick={onCollapse}>{t("تصغير إلى معاينة المحطة")}</button>}
    {children}
  </dialog>;
}
