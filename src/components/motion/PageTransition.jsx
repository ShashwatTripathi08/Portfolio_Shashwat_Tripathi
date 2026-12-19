import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { usePrefersReducedMotion } from '../../context/CursorContext.jsx';
import { useSmoothScroll } from './SmoothScroll.jsx';

/* ═══════════════════════════════════════════════════════════════
   STUDIO CURTAIN PAGE TRANSITION  (0.52s total)

   Sequence on a route change:
     0.00–0.26s  Obsidian curtain slides UP and covers the old page
     0.26s       Route swaps underneath, scroll resets to top
     0.26–0.52s  Curtain continues UP and reveals the new page

   Usage (App.jsx, Phase 3):
     <PageTransition>
       {(location) => (
         <Routes location={location}> … </Routes>
       )}
     </PageTransition>
   ═══════════════════════════════════════════════════════════════ */

const HALF = 0.26;
const EASE = [0.76, 0, 0.24, 1];

export function getRouteLabel(location) {
  const { pathname, hash } = location;
  if (pathname === '/' && hash === '#work') return 'WORK';
  if (pathname.startsWith('/work/')) return 'CASE STUDY';
  if (pathname.startsWith('/lab')) return 'VISUAL LAB';
  return 'HOME';
}

export default function PageTransition({ children }) {
  const location = useLocation();
  const reduced = usePrefersReducedMotion();
  const { scrollToTop, scrollToTarget } = useSmoothScroll();

  const [displayLocation, setDisplayLocation] = useState(location);
  const [phase, setPhase] = useState('idle'); // idle | cover | reveal
  const [label, setLabel] = useState('HOME');
  const [target, setTarget] = useState(location.pathname);

  const displayPathRef = useRef(location.pathname);

  useEffect(() => {
    const settle = (loc) => {
      scrollToTop({ immediate: true });
      if (loc.hash) {
        requestAnimationFrame(() =>
          requestAnimationFrame(() => scrollToTarget(loc.hash, { offset: -72 }))
        );
      }
    };

    /* Same route (e.g. #hash change): no curtain, just follow along. */
    if (location.pathname === displayPathRef.current) {
      setDisplayLocation(location);
      if (location.hash) {
        requestAnimationFrame(() => scrollToTarget(location.hash, { offset: -72 }));
      }
      return undefined;
    }

    /* Reduced motion: swap instantly. */
    if (reduced) {
      displayPathRef.current = location.pathname;
      setDisplayLocation(location);
      settle(location);
      return undefined;
    }

    setLabel(getRouteLabel(location));
    setTarget(location.pathname + (location.hash || ''));
    setPhase('cover');

    const swap = window.setTimeout(() => {
      displayPathRef.current = location.pathname;
      setDisplayLocation(location);
      settle(location);
      setPhase('reveal');
    }, HALF * 1000);

    const done = window.setTimeout(() => setPhase('idle'), HALF * 2000 + 60);

    return () => {
      window.clearTimeout(swap);
      window.clearTimeout(done);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location, reduced]);

  return (
    <>
      {typeof children === 'function' ? children(displayLocation) : children}

      <AnimatePresence>
        {phase !== 'idle' && (
          <motion.div
            key="curtain"
            aria-hidden="true"
            className="fixed inset-0 z-[9990] flex items-end overflow-hidden bg-obsidian"
            initial={{ y: '100%' }}
            animate={{ y: phase === 'cover' ? '0%' : '-100%' }}
            transition={{ duration: HALF, ease: EASE }}
          >
            <div className="absolute inset-x-0 top-0 h-[3px] bg-ember" />
            <div className="absolute inset-x-0 bottom-0 h-[3px] bg-ember" />

            <div className="container-studio relative w-full pb-10 md:pb-14">
              <p className="micro-label mb-4">// ROUTING → {target}</p>
              <h2 className="display-xl text-bone">{label}</h2>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}