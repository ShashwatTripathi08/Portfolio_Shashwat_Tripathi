import { useEffect, useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { useFinePointer, usePrefersReducedMotion } from '../../context/CursorContext.jsx';

/* ═══════════════════════════════════════════════════════════════
   DEPTH TEXT — oversized 3D extruded wordmark.

   <DepthText text="SHASHWAT" />

   16 stacked text planes: an outlined Editorial Bone front face over
   depth layers graded Signal Ember → Obsidian. Layers shift with the
   pointer and compress flat on hover. Spring-driven (no rAF loop), so
   nothing runs while the pointer is idle.
   ═══════════════════════════════════════════════════════════════ */

const LAYERS = 16;
const EMBER = [255, 90, 31];
const OBSIDIAN = [10, 10, 12];

function layerColor(d) {
  const t = (d - 1) / (LAYERS - 1);
  const c = EMBER.map((v, i) => Math.round(v + (OBSIDIAN[i] - v) * Math.pow(t, 0.8)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

const faceStyle = {
  fontFamily: 'var(--font-display)',
  fontWeight: 800,
  fontSize: 'clamp(2.6rem, 15.5vw, 18rem)',
  letterSpacing: '-0.03em',
  lineHeight: 0.85,
  textTransform: 'uppercase',
  whiteSpace: 'nowrap',
};

function DepthLayer({ d, ox, oy, depth, unit, text }) {
  const x = useTransform([ox, depth, unit], ([o, dp, u]) => o * dp * u * d);
  const y = useTransform([oy, depth, unit], ([o, dp, u]) => o * dp * u * d);
  return (
    <motion.span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 select-none"
      style={{ ...faceStyle, color: layerColor(d), x, y }}
    >
      {text}
    </motion.span>
  );
}

export default function DepthText({ text = 'SHASHWAT', className = '' }) {
  const fine = useFinePointer();
  const reduced = usePrefersReducedMotion();
  const wrapRef = useRef(null);

  const oxRaw = useMotionValue(0.25);
  const oyRaw = useMotionValue(0.55);
  const depthRaw = useMotionValue(1);
  const unit = useMotionValue(3);
  const ox = useSpring(oxRaw, { stiffness: 120, damping: 18 });
  const oy = useSpring(oyRaw, { stiffness: 120, damping: 18 });
  const depth = useSpring(depthRaw, { stiffness: 140, damping: 20 });

  /* extrusion step scales with the wordmark width */
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => {
      unit.set(Math.max(1.2, entry.contentRect.width / 420));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [unit]);

  const interactive = fine && !reduced;

  const onPointerMove = (e) => {
    if (!interactive || e.pointerType === 'touch') return;
    const rect = wrapRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    oxRaw.set(Math.max(-1, Math.min(1, (0.5 - nx) * 2)) * 0.9 + 0.1);
    oyRaw.set(Math.max(-1, Math.min(1, (0.5 - ny) * 2)) * 0.7 + 0.35);
  };

  const onPointerEnter = (e) => {
    if (!interactive || e.pointerType === 'touch') return;
    depthRaw.set(0.14);
  };

  const onPointerLeave = () => {
    depthRaw.set(1);
    oxRaw.set(0.25);
    oyRaw.set(0.55);
  };

  const layers = [];
  for (let d = LAYERS - 1; d >= 1; d--) {
    layers.push(<DepthLayer key={d} d={d} ox={ox} oy={oy} depth={depth} unit={unit} text={text} />);
  }

  return (
    <div
      ref={wrapRef}
      role="img"
      aria-label={text}
      className={`relative w-full overflow-hidden pb-[0.12em] ${className}`}
      style={{ ...faceStyle, color: 'transparent' }}
      onPointerMove={onPointerMove}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
    >
      {layers}
      {/* outlined bone front face (in-flow, sizes the container) */}
      <span
        aria-hidden="true"
        className="relative block select-none"
        style={{ color: 'transparent', WebkitTextStroke: '1.5px #F4F3EF' }}
      >
        {text}
      </span>
    </div>
  );
}