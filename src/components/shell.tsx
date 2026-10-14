'use client';
import {useI18n} from '@/components/i18n';
import Link from '@/components/i18n';
import { usePathname, LanguageSwitcher } from '@/components/i18n';
import { useEffect, useRef, useState } from 'react';
import { SoundControl } from './sound-control';
import './premium.css';
import { playUiSound } from '@/lib/ui-sound';
import { BookOpen, Grid2X2, ShieldCheck, ArrowUpLeft, MoonStar, Orbit, Heart } from 'lucide-react';

export function Shell({ children,readerHref='/surah/1' }: { children: React.ReactNode; readerHref?:string }) {
 const {t,tr,n,locale,dir,href}=useI18n();

  const path = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = shell.current;
    if (!host) return;
    const visibility = () => { host.dataset.supportMotionPaused = String(document.hidden); };
    visibility();
    document.addEventListener('visibilitychange', visibility);
    return () => document.removeEventListener('visibilitychange', visibility);
  }, []);
  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') { setMenuOpen(false); menuButton.current?.focus(); } };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [menuOpen]);
  return <div ref={shell} onClickCapture={event => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target || target.closest('[data-ui-sound="handled"]')) return;
    const control = target.closest('button,a');
    if (control && !control.hasAttribute('disabled')) playUiSound(control.tagName === 'A' ? 'navigate' : 'press');
  }} className={`app-shell${path === '/' ? ' home-layout' : ''}${path === '/' || path === '/sources' || path === '/support' || path.startsWith('/surah/') ? ' premium-layout' : ''}${path.startsWith('/world') ? ' world-layout' : ''}`}>
    <aside className="sidebar">
      <div className="brand-row">
      <Link href="/" className="brand"><span className="brand-icon" aria-hidden="true"><svg viewBox="0 0 64 64" fill="none" focusable="false" data-brand="book-arch"><path d="M14 34V26C14 17 23 11 32 6C41 11 50 17 50 26V34" stroke="currentColor" strokeWidth="4" strokeLinecap="round"/><path d="M8 38C16 35 24 38 30 42V57C24 52 16 50 8 52Z M34 42C40 38 48 35 56 38V52C48 50 40 52 34 57Z" fill="currentColor"/></svg></span><span>QuranVerse<small>{t("مساحة للتدبّر والمعرفة")}</small></span></Link>

      <LanguageSwitcher /><button ref={menuButton} className="mobile-menu-button" aria-expanded={menuOpen} aria-controls="primary-navigation" onClick={() => setMenuOpen(value => !value)}>{t("القائمة")} {menuOpen ? '−' : '+'}</button>
      </div>
      <SoundControl />

      <div className="sidebar-label">{t("رحلتك مع القرآن")}</div>
      <nav id="primary-navigation" className={menuOpen ? 'is-open' : ''} aria-label={t("التنقل الرئيسي")} onClick={() => setMenuOpen(false)} onKeyDown={event => { if (event.key === 'Escape') { setMenuOpen(false); menuButton.current?.focus(); } }}>
        <Link className={`nav-link${path === '/' ? ' active' : ''}`} aria-current={path === '/' ? 'page' : undefined} href="/">{t("الرئيسية")}</Link>
        <Link className={`nav-link${path.startsWith('/world') ? ' active' : ''}`} aria-current={path.startsWith('/world') ? 'page' : undefined} href="/world"><Orbit size={19} /> {t("العالم التفاعلي")} <span>3D</span></Link>
        <Link className="nav-link" href="/#atlas"><Grid2X2 size={19} /> {t("أطلس السور")} <span>{t("١١٤")}</span></Link>
        <Link className={`nav-link${path.startsWith('/surah/') ? ' active' : ''}`} aria-current={path.startsWith('/surah/') ? 'page' : undefined} href={readerHref}><BookOpen size={19} /> {t("القرآن الكريم")}</Link>
        <Link className={`nav-link${path === '/sources' ? ' active' : ''}`} aria-current={path === '/sources' ? 'page' : undefined} href="/sources"><ShieldCheck size={19} /> {t("المصادر والتحقق")}</Link>
        <Link className={`nav-link support-nav support-motion${path === '/support' ? ' active' : ''}`} aria-current={path === '/support' ? 'page' : undefined} href="/support"><span className="support-shimmer" aria-hidden="true"/><Heart className="support-heart" size={17} aria-hidden="true"/> {locale==='ar'?'ادعم المشروع':'Support Us'}</Link>
      </nav>
      <div className="sidebar-note"><MoonStar size={24}/><h3>{t("معرفة تبدأ بالأمانة")}</h3><p>{t("كل نصّ يمر بالمراجعة والتوثيق قبل أن يصل إليك.")}</p><Link href="/sources">{t("منهجية التحقق")} <ArrowUpLeft size={16}/></Link></div>
      <div className="sidebar-footer"><span className="status-dot"/> {t("نسخة أولية محلية")} <small>QuranVerse · 2026</small></div>
    </aside>
    <div className="main-shell"><header className="topbar"><span>{path.startsWith('/world') ? t("عالم QuranVerse الاستكشافي") : t("أطلس القرآن الكريم")}</span><div><span className="version-tag">{t("نسخة تجريبية")}</span><span className="avatar">{t("ق")}</span></div></header><main id="main-content">{children}</main><footer className="page-footer">QuranVerse <span>{t("بُني بعناية، لرحلة معرفة موثوقة.")}</span><Link href="/sources">{t("المصادر وسياسة المحتوى")}</Link><Link href="/support">{t("ادعم المشروع")}</Link></footer></div>
  </div>;
}

