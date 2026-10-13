'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/** Content is visible by default, including unsupported browsers and reduced motion. */
export function HomeReveal({ children, className = 'home-experience' }: { children: ReactNode; className?: string }) {
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!container.current || typeof IntersectionObserver === 'undefined') return;
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    let observer: IntersectionObserver | undefined;
    const observe = () => {
      observer?.disconnect();
      if (preference.matches) return;
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add('home-revealed');
          observer?.unobserve(entry.target);
        }
      }, { threshold: .12 });
      // Animate marketing text only. Verification states and religious passages stay static.
      const targets = '.feature-tile h3, .feature-tile p, .home-map-section h2, .home-start h2, .home-start li strong, .home-journey h2, .surah-card, .home-index-strip';
      container.current?.querySelectorAll<HTMLElement>(targets).forEach((element,index) => {
        if (element.classList.contains('home-revealed')) return;
        element.style.setProperty('--home-reveal-delay', `${(index % 4) * 45}ms`);
        observer?.observe(element);
      });
    };
    observe();
    preference.addEventListener('change', observe);
    return () => {observer?.disconnect();preference.removeEventListener('change', observe);};
  }, []);
  return <div ref={container} className={className}>{children}</div>;
}
