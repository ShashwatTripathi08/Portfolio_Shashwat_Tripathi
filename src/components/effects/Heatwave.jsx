import { useEffect, useRef } from 'react';
import { getPrefersReducedMotion } from '../../context/CursorContext.jsx';

/* ═══════════════════════════════════════════════════════════════
   HEATWAVE — low-res Canvas 2D heat/light arcs anchored to the
   lower horizon of the Hero.

   - Rendered at ≈64k pixels and upscaled by the browser (soft, cheap)
   - Ramp: #0A0A0C → #18181C → #2D201D → #7A2E14 → #FF5A1F → #F4F3EF
   - Warms and bends around the cursor; click emits a radial ripple
   - Pauses via IntersectionObserver + document visibility
   - Reduced motion → one static frame, no listeners

   Place inside a `relative` hero. It positions itself bottom-anchored.
   ═══════════════════════════════════════════════════════════════ */

const RAMP = ['#0A0A0C', '#18181C', '#2D201D', '#7A2E14', '#FF5A1F', '#F4F3EF'];
const TARGET_PIXELS = 64000;

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function buildLUT() {
  const stops = RAMP.map(hexToRgb);
  const lut = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = (i / 255) * (stops.length - 1);
    const k = Math.min(stops.length - 2, Math.floor(t));
    const f = t - k;
    for (let c = 0; c < 3; c++) {
      lut[i * 3 + c] = stops[k][c] + (stops[k + 1][c] - stops[k][c]) * f;
    }
  }
  return lut;
}

export default function Heatwave({ className = '', opacity = 0.48, intensity = 0.92 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const wrap = canvas.parentElement;
    const ctx = canvas.getContext('2d', { alpha: false });
    const reduced = getPrefersReducedMotion();
    const finePointer =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    const lut = buildLUT();
    let alive = true;
    let visible = true;
    let raf = 0;
    let lw = 0;
    let lh = 0;
    let img = null;
    let data = null;
    const t0 = performance.now();

    const pointer = { x: 0.5, y: 0.7, tx: 0.5, ty: 0.7, a: 0, target: 0 };
    const ripples = [];

    let seed = 2463534242;
    const rnd = () => {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      return (seed >>> 0) / 4294967296;
    };

    function resize() {
      const rect = wrap.getBoundingClientRect();
      const cw = Math.max(1, rect.width);
      const ch = Math.max(1, rect.height);
      const s = Math.min(1, Math.sqrt(TARGET_PIXELS / (cw * ch)));
      lw = Math.max(48, Math.round(cw * s));
      lh = Math.max(32, Math.round(ch * s));
      canvas.width = lw;
      canvas.height = lh;
      img = ctx.createImageData(lw, lh);
      data = img.data;
    }

    function render(t) {
      if (!data) return;
      const aspect = lw / lh;
      const { x: px, y: py, a: pa } = pointer;

      const rp = [];
      for (let i = ripples.length - 1; i >= 0; i--) {
        const age = t - ripples[i].t0;
        if (age >= 1.8) ripples.splice(i, 1);
      }
      for (let i = 0; i < ripples.length; i++) {
        const r = ripples[i];
        const age = t - r.t0;
        rp.push([r.x, r.y, age * 0.75, Math.max(0, 1 - age / 1.8)]);
      }

      let p = 0;
      for (let y = 0; y < lh; y++) {
        const b = y / (lh - 1);
        const fall = Math.pow(b, 1.7);
        const glow = Math.pow(b, 3.2);
        for (let x = 0; x < lw; x++) {
          const nx = x / (lw - 1);
          const wx = nx * aspect;
          let warp =
            Math.sin(wx * 3.1 + t * 0.35 + b * 4.0) * 0.06 +
            Math.sin(wx * 7.3 - t * 0.5 + b * 9.0) * 0.025;
          let add = 0;

          if (pa > 0.002) {
            const dx = (nx - px) * aspect;
            const dy = b - py;
            const lens = Math.exp(-(dx * dx + dy * dy) * 14) * pa;
            warp += (nx - px) * lens * 0.35;
            add += lens * 0.3 * (0.4 + fall);
          }
          for (let k = 0; k < rp.length; k++) {
            const r = rp[k];
            const dx = (nx - r[0]) * aspect;
            const dy = b - r[1];
            const w = (Math.sqrt(dx * dx + dy * dy) - r[2]) * 16;
            const e = Math.exp(-w * w) * r[3];
            add += e * 0.5;
            warp += e * 0.02;
          }

          const phase = (b + warp) * 22 - t * 1.1 + Math.sin(wx * 2.2 + t * 0.2) * 1.5;
          const band = 0.5 + 0.5 * Math.sin(phase);
          let heat = (fall * (0.35 + 0.4 * band) + glow * 0.45 + add) * intensity;
          heat += (rnd() - 0.5) * 0.045; // animated film grain

          const idx = (heat <= 0 ? 0 : heat >= 1 ? 255 : (heat * 255) | 0) * 3;
          data[p] = lut[idx];
          data[p + 1] = lut[idx + 1];
          data[p + 2] = lut[idx + 2];
          data[p + 3] = 255;
          p += 4;
        }
      }
      ctx.putImageData(img, 0, 0);
    }

    function frame(now) {
      raf = 0;
      if (!alive || !visible || document.hidden) return;
      pointer.x += (pointer.tx - pointer.x) * 0.12;
      pointer.y += (pointer.ty - pointer.y) * 0.12;
      pointer.a += (pointer.target - pointer.a) * 0.08;
      render((now - t0) / 1000);
      raf = requestAnimationFrame(frame);
    }

    function start() {
      if (reduced || raf || !alive || !visible || document.hidden) return;
      raf = requestAnimationFrame(frame);
    }

    function stop() {
      cancelAnimationFrame(raf);
      raf = 0;
    }

    resize();
    render(2.5);

    /* Pointer: warm + bend (fine pointers only), ripple on click (all) */
    const toLocal = (e) => {
      const rect = canvas.getBoundingClientRect();
      return {
        nx: (e.clientX - rect.left) / rect.width,
        ny: (e.clientY - rect.top) / rect.height,
      };
    };

    const onMove = (e) => {
      if (!visible || e.pointerType === 'touch') return;
      const { nx, ny } = toLocal(e);
      const inside = nx > -0.1 && nx < 1.1 && ny > -0.2 && ny < 1.1;
      pointer.target = inside ? 1 : 0;
      if (inside) {
        pointer.tx = Math.min(1, Math.max(0, nx));
        pointer.ty = Math.min(1, Math.max(0, ny));
      }
    };

    const onDown = (e) => {
      if (!visible) return;
      if (e.target instanceof Element && e.target.closest('a, button, input, textarea, select, [data-no-ripple]')) return;
      const { nx, ny } = toLocal(e);
      if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return;
      ripples.push({ x: nx, y: ny, t0: (performance.now() - t0) / 1000 });
      if (ripples.length > 4) ripples.shift();
    };

    const onLeave = () => {
      pointer.target = 0;
    };

    if (!reduced) {
      if (finePointer) {
        window.addEventListener('pointermove', onMove, { passive: true });
        document.documentElement.addEventListener('mouseleave', onLeave);
      }
      window.addEventListener('pointerdown', onDown, { passive: true });
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) start();
        else stop();
      },
      { threshold: 0.01 }
    );
    io.observe(wrap);

    const ro = new ResizeObserver(() => {
      resize();
      render((performance.now() - t0) / 1000);
    });
    ro.observe(wrap);

    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };
    document.addEventListener('visibilitychange', onVisibility);

    start();

    return () => {
      alive = false;
      stop();
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      document.documentElement.removeEventListener('mouseleave', onLeave);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [intensity]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 bottom-0 h-[64%] ${className}`}
      style={{
        WebkitMaskImage: 'linear-gradient(to top, #000 55%, transparent 100%)',
        maskImage: 'linear-gradient(to top, #000 55%, transparent 100%)',
      }}
    >
      <canvas ref={canvasRef} className="block h-full w-full" style={{ opacity }} />
    </div>
  );
}