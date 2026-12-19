import { useEffect, useRef } from 'react';
import { getPrefersReducedMotion } from '../../context/CursorContext.jsx';
import { loadImage } from '../../utils/proceduralArt.js';

/* ═══════════════════════════════════════════════════════════════
   HALFTONE REVEAL — angled duotone print dot matrix (Canvas 2D).

   <HalftoneReveal src={cover} alt="…" aspect={16/10} />

   Paper #0A0A0C · Ink #FF5A1F. The cursor swells nearby dots into
   continuous tone and feathers in the full-detail duotone image;
   a click sends an expanding ring of swollen dots across the canvas.

   The rAF loop only runs while the pointer / a ripple is animating
   and the canvas is on screen. At rest it is a single static draw.
   ═══════════════════════════════════════════════════════════════ */

const PAPER = [10, 10, 12];
const INK = [255, 90, 31];
const PAPER_CSS = 'rgb(10,10,12)';
const INK_CSS = 'rgb(255,90,31)';
const TAU = Math.PI * 2;
const RIPPLE_MS = 1300;

export default function HalftoneReveal({
  src,
  alt = '',
  aspect = 16 / 10,
  spacing = 10,
  angle = 32,
  className = '',
  onReady,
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
    let W = 0;
    let H = 0;
    let dpr = 1;
    let sp = spacing;
    let image = null;
    let duo = null;
    let xs = new Float32Array(0);
    let ys = new Float32Array(0);
    let base = new Float32Array(0);
    let count = 0;
    let ready = false;

    const clear = document.createElement('canvas');
    const cctx = clear.getContext('2d');
    const ptr = { x: 0, y: 0, tx: 0, ty: 0, hv: 0, target: 0 };
    const ripples = [];

    function build() {
      if (!image || !W || !H) return;
      const tmp = document.createElement('canvas');
      tmp.width = W;
      tmp.height = H;
      const t = tmp.getContext('2d');
      const s = Math.max(W / image.width, H / image.height);
      const dw = image.width * s;
      const dh = image.height * s;
      t.drawImage(image, (W - dw) / 2, (H - dh) / 2, dw, dh);
      const id = t.getImageData(0, 0, W, H);
      const d = id.data;
      const lum = new Uint8Array(W * H);
      for (let i = 0, p = 0; i < lum.length; i++, p += 4) {
        const l = (0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2]) / 255;
        lum[i] = (l * 255) | 0;
        const k = Math.pow(l, 0.9);
        d[p] = PAPER[0] + (INK[0] - PAPER[0]) * k;
        d[p + 1] = PAPER[1] + (INK[1] - PAPER[1]) * k;
        d[p + 2] = PAPER[2] + (INK[2] - PAPER[2]) * k;
        d[p + 3] = 255;
      }
      duo = document.createElement('canvas');
      duo.width = W;
      duo.height = H;
      duo.getContext('2d').putImageData(id, 0, 0);

      /* angled lattice */
      sp = spacing * dpr;
      const a = (angle * Math.PI) / 180;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const m = Math.ceil(Math.hypot(W, H) / sp / 2) + 2;
      const px = [];
      const py = [];
      const pv = [];
      for (let j = -m; j <= m; j++) {
        for (let i = -m; i <= m; i++) {
          const lx = i * sp;
          const ly = j * sp;
          const x = W / 2 + lx * ca - ly * sa;
          const y = H / 2 + lx * sa + ly * ca;
          if (x < -sp || x > W + sp || y < -sp || y > H + sp) continue;
          const xi = Math.min(W - 1, Math.max(0, x | 0));
          const yi = Math.min(H - 1, Math.max(0, y | 0));
          px.push(x);
          py.push(y);
          pv.push(Math.pow(lum[yi * W + xi] / 255, 0.85));
        }
      }
      xs = Float32Array.from(px);
      ys = Float32Array.from(py);
      base = Float32Array.from(pv);
      count = xs.length;
    }

    function draw(now) {
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = PAPER_CSS;
      ctx.fillRect(0, 0, W, H);
      if (!count) return;

      const R = Math.min(W, H) * 0.2;
      const R2 = R * R;
      const hv = ptr.hv;
      const rp = [];
      for (let i = 0; i < ripples.length; i++) {
        const age = (now - ripples[i].t0) / RIPPLE_MS;
        if (age < 1) rp.push([ripples[i].x, ripples[i].y, age * Math.hypot(W, H) * 0.75, 1 - age]);
      }
      const band = sp * 5;

      ctx.fillStyle = INK_CSS;
      ctx.beginPath();
      for (let k = 0; k < count; k++) {
        const x = xs[k];
        const y = ys[k];
        let f = 0;
        if (hv > 0.005) {
          const dx = x - ptr.x;
          const dy = y - ptr.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < R2) {
            const q = 1 - d2 / R2;
            f = hv * q * q;
          }
        }
        for (let r = 0; r < rp.length; r++) {
          const dx = x - rp[r][0];
          const dy = y - rp[r][1];
          const w = (Math.sqrt(dx * dx + dy * dy) - rp[r][2]) / band;
          const g = Math.exp(-w * w) * rp[r][3];
          if (g > f) f = g;
        }
        let v = base[k];
        if (f > 0) v = Math.min(1, v + f * 0.2);
        const rad = sp * 0.72 * Math.sqrt(v) * (1 + 0.55 * f);
        if (rad > 0.4) {
          ctx.moveTo(x + rad, y);
          ctx.arc(x, y, rad, 0, TAU);
        }
      }
      ctx.fill();

      /* feathered full-detail duotone under the cursor */
      if (hv > 0.02 && duo) {
        const rc = Math.max(8, Math.round(R * 0.8));
        const size = rc * 2;
        if (clear.width !== size) {
          clear.width = size;
          clear.height = size;
        }
        cctx.globalCompositeOperation = 'source-over';
        cctx.clearRect(0, 0, size, size);
        cctx.drawImage(duo, rc - ptr.x, rc - ptr.y);
        cctx.globalCompositeOperation = 'destination-in';
        const g = cctx.createRadialGradient(rc, rc, rc * 0.25, rc, rc, rc);
        g.addColorStop(0, 'rgba(0,0,0,1)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        cctx.fillStyle = g;
        cctx.fillRect(0, 0, size, size);
        ctx.globalAlpha = Math.min(1, hv) * 0.92;
        ctx.drawImage(clear, ptr.x - rc, ptr.y - rc);
        ctx.globalAlpha = 1;
      }
    }

    function frame(now) {
      raf = 0;
      if (!alive || !visible) return;
      ptr.x += (ptr.tx - ptr.x) * 0.25;
      ptr.y += (ptr.ty - ptr.y) * 0.25;
      ptr.hv += (ptr.target - ptr.hv) * 0.12;
      if (ptr.target === 0 && ptr.hv < 0.003) ptr.hv = 0;
      if (ptr.target === 1 && ptr.hv > 0.998) ptr.hv = 1;

      for (let i = ripples.length - 1; i >= 0; i--) {
        if (now - ripples[i].t0 >= RIPPLE_MS) ripples.splice(i, 1);
      }
      draw(now);

      const moving = Math.abs(ptr.tx - ptr.x) > 0.5 || Math.abs(ptr.ty - ptr.y) > 0.5;
      const fading = ptr.target === 0 ? ptr.hv > 0 : ptr.hv < 1;
      if (moving || fading || ripples.length) raf = requestAnimationFrame(frame);
    }

    function kick() {
      if (reduced || raf || !alive || !visible || !ready) return;
      raf = requestAnimationFrame(frame);
    }

    function drawStatic() {
      if (!W) return;
      ptr.hv = 0;
      draw(performance.now());
    }

    function resize() {
      const rect = wrap.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      let w = Math.round(rect.width * dpr);
      if (w > 1600) {
        dpr = (dpr * 1600) / w;
        w = 1600;
      }
      W = w;
      H = Math.round(rect.height * dpr);
      canvas.width = W;
      canvas.height = H;
      build();
      drawStatic();
    }

    const local = (e) => {
      const rect = wrap.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      return {
        x: ((e.clientX - rect.left) / rect.width) * W,
        y: ((e.clientY - rect.top) / rect.height) * H,
      };
    };

    const onEnter = (e) => {
      const pt = local(e);
      if (!pt) return;
      if (ptr.hv === 0) {
        ptr.x = pt.x;
        ptr.y = pt.y;
      }
      ptr.tx = pt.x;
      ptr.ty = pt.y;
      ptr.target = 1;
      kick();
    };
    const onMove = (e) => {
      const pt = local(e);
      if (!pt) return;
      ptr.tx = pt.x;
      ptr.ty = pt.y;
      ptr.target = 1;
      kick();
    };
    const onLeave = () => {
      ptr.target = 0;
      kick();
    };
    const onDown = (e) => {
      const pt = local(e);
      if (!pt) return;
      ptr.tx = pt.x;
      ptr.ty = pt.y;
      if (ptr.hv === 0) {
        ptr.x = pt.x;
        ptr.y = pt.y;
      }
      ptr.target = 1;
      ripples.push({ x: pt.x, y: pt.y, t0: performance.now() });
      if (ripples.length > 4) ripples.shift();
      kick();
    };

    if (!reduced) {
      wrap.addEventListener('pointerenter', onEnter);
      wrap.addEventListener('pointermove', onMove);
      wrap.addEventListener('pointerleave', onLeave);
      wrap.addEventListener('pointercancel', onLeave);
      wrap.addEventListener('pointerdown', onDown);
    }

    const ro = new ResizeObserver(() => {
      if (image) resize();
    });
    ro.observe(wrap);

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) {
          drawStatic();
          if (ptr.target === 1 || ripples.length) kick();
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
        ready = true;
        resize();
        if (onReady) onReady();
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
      wrap.removeEventListener('pointerenter', onEnter);
      wrap.removeEventListener('pointermove', onMove);
      wrap.removeEventListener('pointerleave', onLeave);
      wrap.removeEventListener('pointercancel', onLeave);
      wrap.removeEventListener('pointerdown', onDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, spacing, angle]);

  return (
    <div
      ref={wrapRef}
      role="img"
      aria-label={alt}
      data-cursor="ripple"
      className={`relative w-full overflow-hidden border border-hairline bg-obsidian ${className}`}
      style={{ aspectRatio: aspect, touchAction: 'pan-y' }}
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}