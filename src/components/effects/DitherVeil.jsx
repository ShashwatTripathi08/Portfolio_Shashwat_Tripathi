import { useEffect, useRef } from 'react';
import { getPrefersReducedMotion } from '../../context/CursorContext.jsx';
import { loadImage } from '../../utils/proceduralArt.js';

/* ═══════════════════════════════════════════════════════════════
   DITHER VEIL — 1-bit error-diffusion portrait (Canvas 2D).

   <DitherVeil src={portrait} alt="…" aspect={4/5} />

   - Floyd-Steinberg (or ordered Bayer) dither is computed ONCE per
     size, ink #0A0A0C on paper #F4F3EF.
   - Hover / drag burns through the veil to the clean image, with a
     glowing #FF5A1F rim, then the dither cells knit back together in
     random order over ~knitMs.
   - rAF only runs while cells are burning and the canvas is visible.
   ═══════════════════════════════════════════════════════════════ */

const INK = [10, 10, 12];
const PAPER = [244, 243, 239];
const EMBER = [255, 90, 31];
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export default function DitherVeil({
  src,
  alt = '',
  aspect = 4 / 5,
  cellSize = 3,
  brushRadius = 64,
  knitMs = 900,
  mode = 'floyd', // 'floyd' | 'bayer'
  className = '',
}) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas || !src) return undefined;
    const ctx = canvas.getContext('2d');
    const reduced = getPrefersReducedMotion();

    let alive = true;
    let visible = true;
    let raf = 0;
    let lastT = 0;
    let image = null;
    let W = 0;
    let H = 0;
    let dpr = 1;
    let cs = cellSize;
    let mw = 0;
    let mh = 0;
    let mask = new Float32Array(0);
    let tau = new Float32Array(0);
    let burnImg = null;
    let rimImg = null;
    let showClean = false;
    let last = null;

    const clean = document.createElement('canvas');
    const dither = document.createElement('canvas');
    const tmp = document.createElement('canvas');
    const burn = document.createElement('canvas');
    const rim = document.createElement('canvas');

    function floyd(lum, w, h) {
      const out = new Uint8ClampedArray(w * h * 4);
      const buf = Float32Array.from(lum);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          const old = buf[i];
          const nw = old < 0.5 ? 0 : 1;
          const err = old - nw;
          if (x + 1 < w) buf[i + 1] += (err * 7) / 16;
          if (y + 1 < h) {
            if (x > 0) buf[i + w - 1] += (err * 3) / 16;
            buf[i + w] += (err * 5) / 16;
            if (x + 1 < w) buf[i + w + 1] += err / 16;
          }
          const c = nw ? PAPER : INK;
          const p = i * 4;
          out[p] = c[0];
          out[p + 1] = c[1];
          out[p + 2] = c[2];
          out[p + 3] = 255;
        }
      }
      return out;
    }

    function bayer(lum, w, h) {
      const out = new Uint8ClampedArray(w * h * 4);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          const th = (BAYER4[(y % 4) * 4 + (x % 4)] + 0.5) / 16;
          const c = lum[i] > th ? PAPER : INK;
          const p = i * 4;
          out[p] = c[0];
          out[p + 1] = c[1];
          out[p + 2] = c[2];
          out[p + 3] = 255;
        }
      }
      return out;
    }

    function build() {
      if (!image || !W) return;
      clean.width = W;
      clean.height = H;
      const c = clean.getContext('2d');
      const s = Math.max(W / image.width, H / image.height);
      const dw = image.width * s;
      const dh = image.height * s;
      c.drawImage(image, (W - dw) / 2, (H - dh) / 2, dw, dh);

      cs = Math.max(2, Math.round(cellSize * dpr));
      mw = Math.ceil(W / cs);
      mh = Math.ceil(H / cs);

      const small = document.createElement('canvas');
      small.width = mw;
      small.height = mh;
      const sctx = small.getContext('2d');
      sctx.imageSmoothingEnabled = true;
      sctx.drawImage(clean, 0, 0, mw, mh);
      const px = sctx.getImageData(0, 0, mw, mh).data;
      const lum = new Float32Array(mw * mh);
      for (let i = 0, p = 0; i < lum.length; i++, p += 4) {
        const l = (0.299 * px[p] + 0.587 * px[p + 1] + 0.114 * px[p + 2]) / 255;
        lum[i] = Math.min(1, Math.max(0, (l - 0.5) * 1.25 + 0.52));
      }

      const out = mode === 'bayer' ? bayer(lum, mw, mh) : floyd(lum, mw, mh);
      dither.width = mw;
      dither.height = mh;
      dither.getContext('2d').putImageData(new ImageData(out, mw, mh), 0, 0);

      tmp.width = W;
      tmp.height = H;
      burn.width = mw;
      burn.height = mh;
      rim.width = mw;
      rim.height = mh;
      burnImg = new ImageData(mw, mh);
      rimImg = new ImageData(mw, mh);
      for (let p = 0; p < rimImg.data.length; p += 4) {
        rimImg.data[p] = EMBER[0];
        rimImg.data[p + 1] = EMBER[1];
        rimImg.data[p + 2] = EMBER[2];
      }
      mask = new Float32Array(mw * mh);
      tau = new Float32Array(mw * mh);
      for (let i = 0; i < tau.length; i++) tau[i] = Math.random() * 0.8;
    }

    function drawDither() {
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.imageSmoothingEnabled = false;
      if (dither.width) ctx.drawImage(dither, 0, 0, W, H);
      else {
        ctx.fillStyle = '#0A0A0C';
        ctx.fillRect(0, 0, W, H);
      }
    }

    function compose() {
      drawDither();
      const t = tmp.getContext('2d');
      t.globalCompositeOperation = 'source-over';
      t.clearRect(0, 0, W, H);
      t.drawImage(clean, 0, 0);
      t.globalCompositeOperation = 'destination-in';
      t.imageSmoothingEnabled = false;
      t.drawImage(burn, 0, 0, W, H);
      t.globalCompositeOperation = 'source-over';
      ctx.drawImage(tmp, 0, 0);
      ctx.drawImage(rim, 0, 0, W, H);
    }

    function stamp(cx, cy) {
      const rc = (brushRadius * dpr) / cs;
      const x0 = Math.max(0, Math.floor(cx - rc));
      const x1 = Math.min(mw - 1, Math.ceil(cx + rc));
      const y0 = Math.max(0, Math.floor(cy - rc));
      const y1 = Math.min(mh - 1, Math.ceil(cy + rc));
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const d = Math.hypot(x - cx, y - cy) / rc;
          if (d >= 1) continue;
          const v = Math.min(1, 1.15 * Math.pow(1 - d * d, 0.7));
          const i = y * mw + x;
          if (v > mask[i]) mask[i] = v;
        }
      }
    }

    function stampLine(ax, ay, bx, by) {
      const rc = (brushRadius * dpr) / cs;
      const dist = Math.hypot(bx - ax, by - ay);
      const steps = Math.max(1, Math.ceil(dist / (rc * 0.4)));
      for (let s = 1; s <= steps; s++) {
        const k = s / steps;
        stamp(ax + (bx - ax) * k, ay + (by - ay) * k);
      }
    }

    function frame(now) {
      raf = 0;
      if (!alive || !visible) return;
      const dt = Math.min(0.05, (now - lastT) / 1000 || 0.016);
      lastT = now;
      const decay = dt / (knitMs / 1000);
      const bd = burnImg.data;
      const rd = rimImg.data;
      let active = false;
      for (let i = 0, p = 3; i < mask.length; i++, p += 4) {
        let m = mask[i];
        if (m > 0) {
          m -= decay;
          if (m < 0) m = 0;
          mask[i] = m;
          if (m > 0) active = true;
        }
        const t = m - tau[i];
        if (m > 0 && t > 0.16) {
          bd[p] = 255;
          rd[p] = 0;
        } else if (m > 0 && t > 0) {
          bd[p] = 0;
          rd[p] = 255;
        } else {
          bd[p] = 0;
          rd[p] = 0;
        }
      }
      burn.getContext('2d').putImageData(burnImg, 0, 0);
      rim.getContext('2d').putImageData(rimImg, 0, 0);
      compose();
      if (active) raf = requestAnimationFrame(frame);
      else drawDither();
    }

    function kick() {
      if (reduced || raf || !alive || !visible || !burnImg) return;
      lastT = performance.now();
      raf = requestAnimationFrame(frame);
    }

    function resize() {
      const rect = wrap.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      let w = Math.round(rect.width * dpr);
      if (w > 1400) {
        dpr = (dpr * 1400) / w;
        w = 1400;
      }
      W = w;
      H = Math.round(rect.height * dpr);
      canvas.width = W;
      canvas.height = H;
      build();
      if (showClean) ctx.drawImage(clean, 0, 0);
      else drawDither();
    }

    const cellPos = (e) => {
      const rect = wrap.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      return {
        x: ((e.clientX - rect.left) / rect.width) * mw,
        y: ((e.clientY - rect.top) / rect.height) * mh,
      };
    };

    const onMove = (e) => {
      if (!burnImg) return;
      const p = cellPos(e);
      if (!p) return;
      if (last) stampLine(last.x, last.y, p.x, p.y);
      else stamp(p.x, p.y);
      last = p;
      kick();
    };
    const onDown = (e) => {
      if (!burnImg) return;
      const p = cellPos(e);
      if (!p) return;
      stamp(p.x, p.y);
      last = p;
      kick();
    };
    const onLeave = () => {
      last = null;
    };

    /* reduced motion: static dither, clean image while hovered (no animation) */
    const onEnterStatic = () => {
      showClean = true;
      if (clean.width > 0 && clean.height > 0) ctx.drawImage(clean, 0, 0);
    };
    const onLeaveStatic = () => {
      showClean = false;
      drawDither();
    };

    if (reduced) {
      wrap.addEventListener('pointerenter', onEnterStatic);
      wrap.addEventListener('pointerleave', onLeaveStatic);
    } else {
      wrap.addEventListener('pointermove', onMove);
      wrap.addEventListener('pointerdown', onDown);
      wrap.addEventListener('pointerleave', onLeave);
      wrap.addEventListener('pointercancel', onLeave);
    }

    const ro = new ResizeObserver(() => {
      if (image) resize();
    });
    ro.observe(wrap);

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) {
          drawDither();
          kick();
        } else {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      },
      { threshold: 0.01 }
    );
    io.observe(wrap);

    loadImage(src)
      .then((img) => {
        if (!alive) return;
        image = img;
        resize();
      })
      .catch(() => {
        if (!alive) return;
        resize();
      });

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      wrap.removeEventListener('pointermove', onMove);
      wrap.removeEventListener('pointerdown', onDown);
      wrap.removeEventListener('pointerleave', onLeave);
      wrap.removeEventListener('pointercancel', onLeave);
      wrap.removeEventListener('pointerenter', onEnterStatic);
      wrap.removeEventListener('pointerleave', onLeaveStatic);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, cellSize, brushRadius, knitMs, mode]);

  return (
    <div
      ref={wrapRef}
      role="img"
      aria-label={alt}
      data-cursor="burn"
      className={`relative w-full overflow-hidden border border-hairline bg-obsidian ${className}`}
      style={{ aspectRatio: aspect, touchAction: 'pan-y' }}
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}