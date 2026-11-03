'use client';
/* global MutationObserver, IntersectionObserver */
import { useEffect, useRef, type ReactNode } from 'react';

/** Progressive enhancement: content stays visible if motion or observers are unavailable. */
export function PublicMotion({ children, route }: { children: ReactNode; route: string }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = root.current;
    if (!node || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    const selector = 'section:not(.cinematic-intro):not(.home-hero):not(.process-scroll-journey), .public-detail-row, .process-stage, .process-zigzag-step, .public-equipment-row, .existing-work';
    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.classList.add('is-revealed'); reveal.unobserve(entry.target);
      }
    }, { threshold: 0.06, rootMargin: '0px 0px -24px 0px' });
    function register() {
      node!.querySelectorAll<HTMLElement>(selector).forEach(element => {
        if (element.dataset.motionReady) return;
        element.dataset.motionReady = 'true';
        // Never conceal content already on screen, including anchor destinations.
        if (element.getBoundingClientRect().top < window.innerHeight) element.classList.add('is-revealed');
        else { element.classList.add('scroll-reveal'); reveal.observe(element); }
      });
    }
    register();
    const changes = new MutationObserver(register);
    changes.observe(node, { childList: true, subtree: true });
    return () => { reveal.disconnect(); changes.disconnect(); node.querySelectorAll('.scroll-reveal').forEach(element => element.classList.add('is-revealed')); };
  }, [route]);
  return <div ref={root} className="public-motion">{children}</div>;
}
