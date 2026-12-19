import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, animate, motion, useMotionValue } from 'framer-motion';
import { usePrefersReducedMotion } from '../../context/CursorContext.jsx';
import { getCoverSrc } from '../../utils/proceduralArt.js';

/* ═══════════════════════════════════════════════════════════════
   FLEX CAROUSEL — infinite liquid-edge gallery strip.

   <FlexCarousel items={LAB_EXPERIMENTS} focusOnClick />

   - Infinite marquee (rAF) that PAUSES when off-screen, while a tile
     is focused, and under prefers-reduced-motion
   - Drag to scrub with inertia (touch-action: pan-y keeps page scroll)
   - focusOnClick: pauses the strip, parts neighbours outward, centres
     and expands the tile with caption + Lab link. Esc / background /
     close button to release.
   - Frosted refraction masks on the left and right edges
   ═══════════════════════════════════════════════════════════════ */

const GAP = 20;
const MARGIN = 28;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export default function FlexCarousel({
  items,
  focusOnClick = true,
  speed = 42,
  className = '',
}) {
  const reduced = usePrefersReducedMotion();
  const wrapRef = useRef(null);
  const [cw, setCw] = useState(1200);
  const [focused, setFocused] = useState(null);

  const n = items.length;
  const small = cw < 640;
  const baseW = small ? Math.round(cw * 0.72) : Math.round(clamp(cw * 0.26, 260, 360));
  const tileH = Math.round(baseW * (small ? 1.15 : 1.2));
  const focusW = small ? Math.round(cw * 0.88) : Math.round(Math.min(cw * 0.86, 820));
  const setW = n * (baseW + GAP);
  const copies = Math.max(3, Math.ceil(cw / Math.max(1, setW)) + 2);

  const list = useMemo(
    () => Array.from({ length: copies * n }, (_, k) => ({ item: items[k % n], k })),
    [items, copies, n]
  );

  const x = useMotionValue(0);
  const setWRef = useRef(setW);
  const focusedRef = useRef(null);
  const visibleRef = useRef(true);
  const draggingRef = useRef(false);
  const speedRef = useRef(-speed);
  const dragRef = useRef(null);
  const suppressRef = useRef(false);
  const kickRef = useRef(() => {});
  setWRef.current = setW;

  /* container width */
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => setCw(Math.round(entry.contentRect.width) || 1200));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* marquee loop (pauses off-screen / focused / reduced) */
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    let raf = 0;
    let last = 0;
    let alive = true;
    const base = -speed;

    const wrapX = (v) => {
      const sw = setWRef.current;
      if (sw <= 0) return v;
      let nx = v;
      while (nx < -sw) nx += sw;
      while (nx > 0) nx -= sw;
      return nx;
    };

    const tick = (now) => {
      raf = 0;
      if (!alive || !visibleRef.current || focusedRef.current !== null || reduced) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!draggingRef.current) {
        speedRef.current += (base - speedRef.current) * Math.min(1, dt * 2.5);
        x.set(wrapX(x.get() + speedRef.current * dt));
      } else {
        x.set(wrapX(x.get()));
      }
      raf = requestAnimationFrame(tick);
    };

    const kick = () => {
      if (raf || !alive || !visibleRef.current || focusedRef.current !== null || reduced) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    kickRef.current = kick;

    const io = new IntersectionObserver(
      ([entry]) => {
        visibleRef.current = entry.isIntersecting;
        if (entry.isIntersecting) kick();
        else {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      },
      { threshold: 0.01 }
    );
    io.observe(el);
    kick();

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      kickRef.current = () => {};
    };
  }, [reduced, speed, x]);

  /* focus: centre the tile, pause loop; release: resume loop */
  useEffect(() => {
    focusedRef.current = focused;
    if (focused === null) {
      kickRef.current();
      return undefined;
    }
    const offset = focused * (baseW + GAP) + MARGIN;
    const target = cw / 2 + setW - offset - focusW / 2;
    const controls = animate(x, target, { type: 'spring', stiffness: 140, damping: 24 });
    return () => controls.stop();
  }, [focused, baseW, cw, focusW, setW, x]);

  useEffect(() => {
    if (focused === null) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setFocused(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focused]);

  /* drag with inertia */
  const onPointerDown = (e) => {
    if (focusedRef.current !== null) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const d = {
      startX: e.clientX,
      startXv: x.get(),
      lastX: e.clientX,
      lastT: performance.now(),
      vx: 0,
      moved: 0,
    };
    dragRef.current = d;
    draggingRef.current = true;
    speedRef.current = 0;

    const onMove = (ev) => {
      const dx = ev.clientX - d.startX;
      d.moved = Math.max(d.moved, Math.abs(dx));
      const now = performance.now();
      const dt = Math.max(1, now - d.lastT) / 1000;
      d.vx = d.vx * 0.7 + ((ev.clientX - d.lastX) / dt) * 0.3;
      d.lastX = ev.clientX;
      d.lastT = now;
      x.set(d.startXv + dx);
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      draggingRef.current = false;
      speedRef.current = clamp(d.vx, -1600, 1600);
      if (d.moved > 6) {
        suppressRef.current = true;
        window.setTimeout(() => {
          suppressRef.current = false;
        }, 60);
      }
      dragRef.current = null;
      kickRef.current();
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const onTileClick = (k) => {
    if (!focusOnClick || suppressRef.current) return;
    setFocused((f) => (f === k ? null : k));
  };

  return (
    <div
      ref={wrapRef}
      data-cursor="drag"
      className={`relative w-full select-none overflow-hidden py-2 ${className}`}
      style={{ touchAction: 'pan-y' }}
      onPointerDown={onPointerDown}
    >
      <motion.div
        className="flex w-max items-stretch"
        style={{ x, marginLeft: -setW, gap: GAP }}
        onClick={(e) => {
          if (e.target === e.currentTarget) setFocused(null);
        }}
      >
        {list.map(({ item, k }) => {
          const isFocus = focused === k;
          const dim = focused !== null && !isFocus;
          const primary = k >= n && k < n * 2;
          return (
            <motion.article
              key={k}
              aria-hidden={primary ? undefined : true}
              className="relative shrink-0 overflow-hidden border border-hairline bg-graphite"
              style={{ height: tileH }}
              initial={false}
              animate={{
                width: isFocus ? focusW : baseW,
                marginLeft: isFocus ? MARGIN : 0,
                marginRight: isFocus ? MARGIN : 0,
                opacity: dim ? 0.45 : 1,
              }}
              transition={{ type: 'spring', stiffness: 170, damping: 26 }}
            >
              <img
                src={getCoverSrc(item)}
                alt=""
                draggable={false}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/30 to-transparent" />

              <button
                type="button"
                tabIndex={primary ? 0 : -1}
                aria-expanded={isFocus}
                aria-label={`${isFocus ? 'Collapse' : 'Focus'} ${item.title}`}
                onClick={() => onTileClick(k)}
                className="absolute inset-0 z-0 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ember"
              />

              <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-4">
                <span className="micro-label bg-obsidian/75 px-2 py-1 text-bone backdrop-blur-sm">
                  {item.index}
                </span>
                {item.tag && (
                  <span className="micro-label bg-obsidian/75 px-2 py-1 text-ember backdrop-blur-sm">
                    {item.tag}
                  </span>
                )}
              </div>

              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 p-4 md:p-5">
                <h3 className="font-display text-lg font-bold leading-[1.05] tracking-[-0.03em] text-bone md:text-xl">
                  {item.shortTitle || item.title}
                </h3>
                <AnimatePresence initial={false}>
                  {isFocus && (
                    <motion.div
                      className="pointer-events-auto mt-3 space-y-4"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0, transition: { delay: 0.12, duration: 0.25 } }}
                      exit={{ opacity: 0, y: 8, transition: { duration: 0.12 } }}
                    >
                      <p className="max-w-xl text-sm leading-snug text-ash">{item.blurb}</p>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={item.id ? `/lab?exp=${item.id}` : item.link || '/lab'}
                          data-cursor="link"
                          className="micro-label border border-ember bg-ember px-3 py-2 text-obsidian transition-colors hover:border-bone hover:bg-bone"
                        >
                          OPEN IN LAB ↗
                        </Link>
                        <button
                          type="button"
                          data-cursor="link"
                          onClick={() => setFocused(null)}
                          className="micro-label border border-hairline bg-obsidian/70 px-3 py-2 text-bone transition-colors hover:border-ember hover:text-ember"
                        >
                          CLOSE ✕
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.article>
          );
        })}
      </motion.div>

      {/* frosted refraction edges */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-20 w-14 backdrop-blur-md md:w-40"
        style={{
          background: 'linear-gradient(to right, rgba(10,10,12,0.92), rgba(10,10,12,0))',
          WebkitMaskImage: 'linear-gradient(to right, #000 40%, transparent)',
          maskImage: 'linear-gradient(to right, #000 40%, transparent)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-20 w-14 backdrop-blur-md md:w-40"
        style={{
          background: 'linear-gradient(to left, rgba(10,10,12,0.92), rgba(10,10,12,0))',
          WebkitMaskImage: 'linear-gradient(to left, #000 40%, transparent)',
          maskImage: 'linear-gradient(to left, #000 40%, transparent)',
        }}
      />
    </div>
  );
}