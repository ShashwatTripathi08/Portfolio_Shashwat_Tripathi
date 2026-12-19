import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { getPrefersReducedMotion } from '../../context/CursorContext.jsx';
import { useSmoothScroll } from './SmoothScroll.jsx';

/* ═══════════════════════════════════════════════════════════════
   BOOT CURTAIN
   - Counter 00 → 100 (JetBrains Mono) + scanline sweep + glitch jitter
   - Total boot ≈ 1.15s (0.68s count + 0.45s lift)
   - Completion is stored in sessionStorage, so refreshes skip it
   - Skipped entirely under prefers-reduced-motion
   ═══════════════════════════════════════════════════════════════ */

const BOOT_KEY = 'st:booted:v1';

export function hasBooted() {
  try {
    return window.sessionStorage.getItem(BOOT_KEY) === '1';
  } catch {
    return false;
  }
}

function markBooted() {
  try {
    window.sessionStorage.setItem(BOOT_KEY, '1');
  } catch {
    /* storage unavailable (private mode) — fine, loader just shows again */
  }
}

export default function Loader({ onComplete }) {
  const [visible, setVisible] = useState(() => !hasBooted() && !getPrefersReducedMotion());
  const { lenis } = useSmoothScroll();
  const notifiedSkip = useRef(false);

  const progress = useMotionValue(0);
  const counter = useTransform(progress, (v) => String(Math.round(v)).padStart(2, '0'));
  const barScale = useTransform(progress, [0, 100], [0, 1]);

  /* Already booted / reduced motion → tell parent immediately, once. */
  useEffect(() => {
    if (!visible && !notifiedSkip.current) {
      notifiedSkip.current = true;
      if (onComplete) onComplete();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Lock scroll while the curtain is up */
  useEffect(() => {
    if (!visible) return undefined;
    const root = document.documentElement;
    root.classList.add('is-loading');
    return () => root.classList.remove('is-loading');
  }, [visible]);

  useEffect(() => {
    if (!visible || !lenis) return undefined;
    lenis.stop();
    return () => lenis.start();
  }, [visible, lenis]);

  /* Drive the counter */
  useEffect(() => {
    if (!visible) return undefined;
    const controls = animate(progress, 100, {
      duration: 0.68,
      ease: [0.65, 0, 0.35, 1],
      onComplete: () => {
        markBooted();
        setVisible(false);
      },
    });
    return () => controls.stop();
  }, [visible, progress]);

  return (
    <AnimatePresence onExitComplete={() => onComplete && onComplete()}>
      {visible && (
        <motion.div
          key="loader"
          role="status"
          aria-live="polite"
          aria-label="Loading portfolio"
          className="fixed inset-0 z-[9999] flex flex-col justify-between overflow-hidden bg-obsidian text-bone"
          initial={{ y: 0 }}
          animate={{ y: 0 }}
          exit={{ y: '-100%', transition: { duration: 0.45, ease: [0.76, 0, 0.24, 1] } }}
        >
          <div className="scanlines pointer-events-none absolute inset-0 opacity-[0.06]" />
          <div className="scan-sweep" />

          {/* Top rail */}
          <div className="container-studio relative flex items-center justify-between pt-6 md:pt-8">
            <span className="micro-label text-bone">SYS // BOOT SEQUENCE</span>
            <span className="micro-label flex items-center gap-2">
              <span className="inline-block h-1.5 w-1.5 animate-pulse-ember rounded-full bg-ember" />
              MUMBAI, IN
            </span>
          </div>

          {/* Counter + bar */}
          <div className="container-studio relative pb-8 md:pb-12">
            <div className="mb-5 flex items-end justify-between gap-6">
              <p className="micro-label">// INITIALISING INTERFACE</p>
              <p className="micro-label hidden sm:block">SHASHWAT TRIPATHI — PORTFOLIO 2026</p>
            </div>

            <div className="flex items-end gap-2 md:gap-4">
              <motion.span className="glitch-jitter font-mono text-[clamp(5rem,22vw,18rem)] font-medium leading-[0.8] tracking-tighter tabular-nums">
                {counter}
              </motion.span>
              <span className="mb-[0.6em] font-mono text-[clamp(1.5rem,5vw,3.5rem)] leading-none text-ember">
                %
              </span>
            </div>

            <div className="relative mt-6 h-[3px] w-full bg-hairline">
              <motion.div
                className="absolute inset-y-0 left-0 w-full origin-left bg-ember"
                style={{ scaleX: barScale }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}