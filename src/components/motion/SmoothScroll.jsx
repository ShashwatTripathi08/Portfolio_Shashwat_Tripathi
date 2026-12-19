import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import Lenis from 'lenis';
import { getPrefersReducedMotion, usePrefersReducedMotion } from '../../context/CursorContext.jsx';

/* ═══════════════════════════════════════════════════════════════
   SMOOTH SCROLL (Lenis) + scroll API

   const { lenis, scrollToTop, scrollToTarget } = useSmoothScroll();
   scrollToTarget('#work', { offset: -72 });

   Route-change scroll reset is triggered by <PageTransition/> at the
   exact moment the curtain fully covers the screen (so the old page
   never visibly jumps). This component supplies scrollToTop for that.
   Falls back to native scrolling under prefers-reduced-motion.
   ═══════════════════════════════════════════════════════════════ */

function nativeScrollToTarget(target, { offset = 0 } = {}) {
  if (typeof window === 'undefined') return false;
  const behavior = getPrefersReducedMotion() ? 'auto' : 'smooth';
  if (typeof target === 'number') {
    window.scrollTo({ top: target + offset, behavior });
    return true;
  }
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (!el) return false;
  const top = el.getBoundingClientRect().top + window.scrollY + offset;
  window.scrollTo({ top, behavior });
  return true;
}

const FALLBACK = {
  lenis: null,
  scrollToTop: () => {
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
  },
  scrollToTarget: nativeScrollToTarget,
};

const ScrollContext = createContext(FALLBACK);

export function useSmoothScroll() {
  return useContext(ScrollContext);
}

export default function SmoothScroll({ children }) {
  const reduced = usePrefersReducedMotion();
  const [lenis, setLenis] = useState(null);
  const lenisRef = useRef(null);

  /* We control scroll restoration ourselves (curtain handles resets). */
  useEffect(() => {
    if (typeof window === 'undefined' || !('scrollRestoration' in window.history)) return undefined;
    const prev = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => {
      window.history.scrollRestoration = prev;
    };
  }, []);

  useEffect(() => {
    if (reduced) {
      lenisRef.current = null;
      setLenis(null);
      return undefined;
    }

    const instance = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.95,
    });
    lenisRef.current = instance;
    setLenis(instance);

    let rafId = 0;
    const raf = (time) => {
      instance.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      instance.destroy();
      lenisRef.current = null;
    };
  }, [reduced]);

  const scrollToTop = useCallback(({ immediate = true } = {}) => {
    const l = lenisRef.current;
    if (l) l.scrollTo(0, { immediate, force: true });
    else window.scrollTo(0, 0);
  }, []);

  const scrollToTarget = useCallback((target, { offset = 0, immediate = false, duration } = {}) => {
    const l = lenisRef.current;
    if (!l) return nativeScrollToTarget(target, { offset });

    if (typeof target === 'number') {
      l.scrollTo(target, { offset, immediate, duration });
      return true;
    }
    const el = typeof target === 'string' ? document.querySelector(target) : target;
    if (!el) return false;
    l.scrollTo(el, { offset, immediate, duration });
    return true;
  }, []);

  const value = useMemo(
    () => ({ lenis, scrollToTop, scrollToTarget }),
    [lenis, scrollToTop, scrollToTarget]
  );

  return <ScrollContext.Provider value={value}>{children}</ScrollContext.Provider>;
}