import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { getPrefersReducedMotion } from '../../context/CursorContext.jsx';
import { loadImage } from '../../utils/proceduralArt.js';

/* ═══════════════════════════════════════════════════════════════
   MORPH SLIDER — liquid displacement image switcher (Canvas 2D).

   <MorphSlider
     slides={[{ src, year, tag, label }]}
     index={i}                    // optional: controlled
     onIndexChange={setI}
   />

   Transition = sinusoidal slice displacement + ember chromatic bleed
   + cross-dissolve. The rAF loop only runs DURING a transition and
   only while on screen. Idle state is a single static draw.
   Supports external index control, PREV / NEXT and touch swipe.
   ═══════════════════════════════════════════════════════════════ */

const pad = (n) => String(n).padStart(3, '0');
const easeInOutCubic = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

export default function MorphSlider({
  slides,
  index,
  onIndexChange,
  aspect = 16 / 10,
  duration = 950,
  className = '',
}) {
  const controlled = typeof index === 'number';
  const [inner, setInner] = useState(0);
  const total = slides.length;
  const current = controlled ? index : inner;

  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const currentRef = useRef(current);
  currentRef.current = current;
  const swipeRef = useRef(null);

  const srcKey = slides.map((s) => s.src).join('|');

  const setIndex = (i) => {
    if (!total) return;
    const n = ((i % total) + total) % total;
    if (onIndexChange) onIndexChange(n);
    if (!controlled) setInner(n);
  };

  /* ───────────── engine ───────────── */
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap || !total) return undefined;
    const ctx = canvas.getContext('2d');
    const reduced = getPrefersReducedMotion();

    let alive = true;
    let visible = true;
    let raf = 0;
    let W = 0;
    let H = 0;
    let dpr = 1;
    let imgs = new Array(total).fill(null);
    let covers = new Array(total).fill(null);
    let shown = currentRef.current;
    let anim = null;
    const tintA = document.createElement('canvas');
    const tintB = document.createElement('canvas');

    function makeCover(img) {
      if (!W || !H) return null;
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const g = c.getContext('2d');
      const s = Math.max(W / img.width, H / img.height);
      const dw = img.width * s;
      const dh = img.height * s;
      g.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
      return c;
    }

    function buildCovers() {
      covers = imgs.map((im) => (im ? makeCover(im) : null));
    }

    function tint(src, dst) {
      dst.width = W;
      dst.height = H;
      const g = dst.getContext('2d');
      g.globalCompositeOperation = 'source-over';
      g.drawImage(src, 0, 0);
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = '#FF5A1F';
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(src, 0, 0);
      g.globalCompositeOperation = 'source-over';
    }

    function drawIdle() {
      if (!W || !H) return;
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#0A0A0C';
      ctx.fillRect(0, 0, W, H);
      const cv = covers[shown];
      if (cv && cv.width > 0 && cv.height > 0) ctx.drawImage(cv, 0, 0);
    }

    function drawTransition(p) {
      const A = covers[anim.from];
      const B = covers[anim.to];
      if (!A || !B) return;
      const e = easeInOutCubic(p);
      const bump = Math.sin(p * Math.PI);
      const amp = W * 0.07 * bump;
      const pd = amp;
      const sh = Math.max(2, Math.round(4 * dpr));

      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#0A0A0C';
      ctx.fillRect(0, 0, W, H);

      const slice = (img, dx, y, step, alpha) => {
        const hh = Math.min(step, H - y);
        if (hh <= 0) return;
        ctx.globalAlpha = alpha;
        ctx.drawImage(img, 0, y, W, hh, dx - pd, y, W + pd * 2, hh);
      };

      const waveA = (y) => Math.sin((y / H) * Math.PI * 7 + e * Math.PI * 3) * amp * e;
      const waveB = (y) => -Math.sin((y / H) * Math.PI * 7 + e * Math.PI * 3 + 1.4) * amp * (1 - e);

      for (let y = 0; y < H; y += sh) slice(A, waveA(y), y, sh, 1);
      for (let y = 0; y < H; y += sh) slice(B, waveB(y), y, sh, e);

      if (bump > 0.05) {
        const bleed = W * 0.012 * bump;
        const sh2 = sh * 2;
        ctx.globalCompositeOperation = 'screen';
        for (let y = 0; y < H; y += sh2) slice(tintA, waveA(y) + bleed, y, sh2, 0.34 * bump * (1 - e));
        for (let y = 0; y < H; y += sh2) slice(tintB, waveB(y) - bleed, y, sh2, 0.34 * bump * e);
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.globalAlpha = 1;
    }

    function loop(now) {
      raf = 0;
      if (!alive || !anim || !visible) return;
      const p = Math.min(1, (now - anim.t0) / duration);
      drawTransition(p);
      if (p >= 1) {
        shown = anim.to;
        anim = null;
        drawIdle();
      } else {
        raf = requestAnimationFrame(loop);
      }
    }

    function ensureLoop() {
      if (!raf && anim && visible && alive) raf = requestAnimationFrame(loop);
    }

    function goTo(i) {
      if (anim) {
        shown = anim.to;
        anim = null;
      }
      if (i === shown) {
        drawIdle();
        return;
      }
      if (reduced || !covers[i] || !covers[shown]) {
        shown = i;
        drawIdle();
        return;
      }
      anim = { from: shown, to: i, t0: performance.now() };
      tint(covers[anim.from], tintA);
      tint(covers[anim.to], tintB);
      ensureLoop();
    }

    function resize() {
      const rect = wrap.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      let w = Math.round(rect.width * dpr);
      if (w > 1280) {
        dpr = (dpr * 1280) / w;
        w = 1280;
      }
      W = w;
      H = Math.round(rect.height * dpr);
      canvas.width = W;
      canvas.height = H;
      buildCovers();
      if (anim) {
        if (covers[anim.from] && covers[anim.to]) {
          tint(covers[anim.from], tintA);
          tint(covers[anim.to], tintB);
        } else {
          shown = anim.to;
          anim = null;
        }
      }
      if (!anim) drawIdle();
    }

    engineRef.current = { goTo };
    resize();

    Promise.allSettled(slides.map((s) => loadImage(s.src))).then((results) => {
      if (!alive) return;
      imgs = results.map((r) => (r.status === 'fulfilled' ? r.value : null));
      buildCovers();
      shown = currentRef.current;
      anim = null;
      drawIdle();
    });

    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) {
          if (anim) ensureLoop();
          else drawIdle();
        } else {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      },
      { threshold: 0.01 }
    );
    io.observe(wrap);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [srcKey, duration, total]);

  useEffect(() => {
    if (engineRef.current) engineRef.current.goTo(current);
  }, [current]);

  /* ───────────── swipe ───────────── */
  const onPointerDown = (e) => {
    swipeRef.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e) => {
    const s = swipeRef.current;
    swipeRef.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.2) setIndex(current + (dx < 0 ? 1 : -1));
  };

  const slide = slides[current] || {};

  return (
    <div
      ref={wrapRef}
      role="region"
      aria-roledescription="carousel"
      aria-label="Selected work"
      className={`relative w-full overflow-hidden border border-hairline bg-graphite ${className}`}
      style={{ aspectRatio: aspect, touchAction: 'pan-y' }}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        swipeRef.current = null;
      }}
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={slide.label || 'Project cover'}
        className="absolute inset-0 h-full w-full"
      />

      {/* corner metadata */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-4 md:p-5">
        <span className="micro-label bg-obsidian/70 px-2 py-1 text-bone backdrop-blur-sm">
          {pad(current + 1)} / {pad(total)}
        </span>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={slide.year}
            className="micro-label bg-obsidian/70 px-2 py-1 backdrop-blur-sm"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.18 }}
          >
            {slide.year}
          </motion.span>
        </AnimatePresence>
      </div>

      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 md:p-5">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={slide.tag}
            className="micro-label pointer-events-none bg-obsidian/70 px-2 py-1 text-ember backdrop-blur-sm"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
          >
            {slide.tag}
          </motion.span>
        </AnimatePresence>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIndex(current - 1)}
            aria-label="Previous project"
            className="micro-label border border-hairline bg-obsidian/80 px-3 py-2 text-bone backdrop-blur-sm transition-colors hover:border-ember hover:text-ember"
          >
            ← PREV
          </button>
          <button
            type="button"
            onClick={() => setIndex(current + 1)}
            aria-label="Next project"
            className="micro-label border border-hairline bg-obsidian/80 px-3 py-2 text-bone backdrop-blur-sm transition-colors hover:border-ember hover:text-ember"
          >
            NEXT →
          </button>
        </div>
      </div>
    </div>
  );
}