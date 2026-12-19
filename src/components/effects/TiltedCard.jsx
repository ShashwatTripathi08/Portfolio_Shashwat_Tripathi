import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import { useFinePointer, usePrefersReducedMotion } from '../../context/CursorContext.jsx';

/* ═══════════════════════════════════════════════════════════════
   TILTED CARD — 3D perspective card with glare, floating badge,
   click-to-flip back face (stack + links) and guarded gyro tilt.

   <TiltedCard
     title="…" kicker="L01" badge="HACKATHON" blurb="…"
     imageSrc={cover} stack={[…]} notes="…"
     href="/lab" hrefLabel="Open in Lab ↗"
   />

   - Pointer tilt only on fine pointers (hover: hover) and (pointer: fine)
   - Gyroscope tilt on touch devices (iOS asks permission on first tap)
   - flipOnClick: 180° spring flip; every face is keyboard reachable
   ═══════════════════════════════════════════════════════════════ */

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function isInternal(href) {
  return typeof href === 'string' && href.startsWith('/') && !href.startsWith('//');
}

export default function TiltedCard({
  title,
  kicker,
  badge,
  blurb,
  imageSrc,
  stack = [],
  notes,
  href,
  hrefLabel = 'Open ↗',
  onPrimaryClick,
  secondaryHref,
  secondaryLabel = 'Source ↗',
  flipOnClick = true,
  gyro = true,
  className = '',
}) {
  const fine = useFinePointer();
  const reduced = usePrefersReducedMotion();
  const wrapRef = useRef(null);
  const askedRef = useRef(false);
  const [flipped, setFlipped] = useState(false);
  const [gyroReady, setGyroReady] = useState(false);

  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const sx = useSpring(tiltX, { stiffness: 200, damping: 20 });
  const sy = useSpring(tiltY, { stiffness: 200, damping: 20 });
  const flip = useMotionValue(0);
  const sflip = useSpring(flip, { stiffness: 150, damping: 17 });
  const rotateY = useTransform([sy, sflip], ([a, b]) => a + b);

  const gx = useMotionValue(50);
  const gy = useMotionValue(30);
  const ga = useMotionValue(0);
  const sgx = useSpring(gx, { stiffness: 200, damping: 24 });
  const sgy = useSpring(gy, { stiffness: 200, damping: 24 });
  const sga = useSpring(ga, { stiffness: 160, damping: 22 });
  const glare = useMotionTemplate`radial-gradient(circle at ${sgx}% ${sgy}%, rgba(244,243,239,0.22), rgba(244,243,239,0) 52%)`;

  useEffect(() => {
    flip.set(flipped ? 180 : 0);
  }, [flipped, flip]);

  const onPointerMove = (e) => {
    if (!fine || reduced || e.pointerType === 'touch') return;
    const rect = wrapRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    tiltY.set((nx - 0.5) * 16);
    tiltX.set(-(ny - 0.5) * 14);
    gx.set(nx * 100);
    gy.set(ny * 100);
    ga.set(1);
  };

  const resetTilt = () => {
    tiltX.set(0);
    tiltY.set(0);
    gx.set(50);
    gy.set(30);
    ga.set(0);
  };

  /* guarded gyroscope (touch devices only) */
  useEffect(() => {
    if (!gyro || fine || reduced) return undefined;
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return undefined;
    const needsPermission = typeof window.DeviceOrientationEvent.requestPermission === 'function';
    if (needsPermission && !gyroReady) return undefined;

    const el = wrapRef.current;
    let visible = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
      },
      { threshold: 0.1 }
    );
    if (el) io.observe(el);

    const onOrientation = (e) => {
      if (!visible || e.gamma == null || e.beta == null) return;
      const g = clamp(e.gamma, -30, 30) / 30;
      const b = clamp(e.beta - 45, -30, 30) / 30;
      tiltY.set(g * 10);
      tiltX.set(-b * 10);
      gx.set(50 + g * 40);
      gy.set(40 + b * 40);
      ga.set(0.8);
    };
    window.addEventListener('deviceorientation', onOrientation);
    return () => {
      io.disconnect();
      window.removeEventListener('deviceorientation', onOrientation);
    };
  }, [gyro, fine, reduced, gyroReady, tiltX, tiltY, gx, gy, ga]);

  const toggle = () => {
    if (!flipOnClick) return;
    if (
      gyro &&
      !fine &&
      !askedRef.current &&
      typeof window !== 'undefined' &&
      'DeviceOrientationEvent' in window &&
      typeof window.DeviceOrientationEvent.requestPermission === 'function'
    ) {
      askedRef.current = true;
      window.DeviceOrientationEvent.requestPermission()
        .then((r) => {
          if (r === 'granted') setGyroReady(true);
        })
        .catch(() => {});
    }
    setFlipped((f) => !f);
  };

  const hidden = { backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' };

  const renderLink = (to, label, primary) => {
    const cls = `micro-label inline-flex items-center border px-3 py-2 transition-colors ${
      primary
        ? 'border-ember bg-ember text-obsidian hover:bg-bone hover:border-bone'
        : 'border-hairline text-bone hover:border-ember hover:text-ember'
    }`;
    const common = {
      className: cls,
      tabIndex: flipped ? 0 : -1,
      onClick: (e) => e.stopPropagation(),
      'data-cursor': 'link',
    };
    if (!to) return null;
    if (isInternal(to)) {
      return (
        <Link to={to} {...common}>
          {label}
        </Link>
      );
    }
    const isAnchor = to.startsWith('#');
    return (
      <a href={to} {...common} {...(isAnchor ? {} : { target: '_blank', rel: 'noreferrer noopener' })}>
        {label}
      </a>
    );
  };

  return (
    <div
      ref={wrapRef}
      className={`w-full ${className}`}
      style={{ perspective: 1100 }}
      data-cursor={flipOnClick ? 'flip' : undefined}
      onPointerMove={onPointerMove}
      onPointerLeave={resetTilt}
      onClick={toggle}
    >
      <motion.div
        className="relative aspect-[4/5] w-full"
        style={{ rotateX: sx, rotateY, transformStyle: 'preserve-3d' }}
      >
        {/* ───────── FRONT ───────── */}
        <div
          className="absolute inset-0 flex flex-col border border-hairline bg-graphite"
          style={{ ...hidden, transformStyle: 'preserve-3d' }}
          aria-hidden={flipped}
        >
          <div className="relative min-h-0 flex-1 overflow-hidden">
            {imageSrc && (
              <img src={imageSrc} alt="" draggable={false} className="h-full w-full object-cover" />
            )}
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{ backgroundImage: glare, opacity: sga }}
            />
          </div>
          <div className="space-y-2 border-t border-hairline p-4 md:p-5">
            {kicker && <p className="micro-label text-ember">{kicker}</p>}
            <h3 className="font-display text-xl font-bold leading-[1.05] tracking-[-0.03em] text-bone md:text-2xl">
              {title}
            </h3>
            {blurb && <p className="line-clamp-2 text-sm leading-snug text-ash">{blurb}</p>}
          </div>

          {badge && (
            <div
              className="micro-label absolute right-4 top-4 border border-ember/60 bg-obsidian/85 px-2.5 py-1.5 text-ember backdrop-blur-sm"
              style={{ transform: 'translateZ(60px)' }}
            >
              {badge}
            </div>
          )}

          {flipOnClick && (
            <button
              type="button"
              tabIndex={flipped ? -1 : 0}
              aria-label={`Flip card: ${title}`}
              onClick={(e) => {
                e.stopPropagation();
                toggle();
              }}
              className="micro-label absolute bottom-4 right-4 border border-hairline bg-obsidian/85 px-2.5 py-1.5 text-bone backdrop-blur-sm transition-colors hover:border-ember hover:text-ember"
              style={{ transform: 'translateZ(40px)' }}
            >
              FLIP ↻
            </button>
          )}
        </div>

        {/* ───────── BACK ───────── */}
        <div
          className="absolute inset-0 flex flex-col justify-between border border-hairline bg-lift p-5 md:p-6"
          style={{ ...hidden, transform: 'rotateY(180deg)', transformStyle: 'preserve-3d' }}
          aria-hidden={!flipped}
        >
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ backgroundImage: glare, opacity: sga }}
          />
          <div className="relative space-y-4">
            <div className="flex items-start justify-between gap-3">
              <p className="micro-label text-ember">{kicker || 'BUILD NOTES'}</p>
              {badge && <p className="micro-label">{badge}</p>}
            </div>
            <h3 className="font-display text-lg font-bold leading-[1.05] tracking-[-0.03em] text-bone md:text-xl">
              {title}
            </h3>
            {notes && <p className="text-sm leading-snug text-ash">{notes}</p>}
            {stack.length > 0 && (
              <ul className="flex flex-wrap gap-1.5">
                {stack.map((s) => (
                  <li key={s} className="micro-label border border-hairline px-2 py-1 text-bone">
                    {s}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="relative flex flex-wrap items-center gap-2">
            {onPrimaryClick ? (
              <button
                type="button"
                tabIndex={flipped ? 0 : -1}
                data-cursor="link"
                onClick={(e) => {
                  e.stopPropagation();
                  onPrimaryClick();
                }}
                className="micro-label inline-flex items-center border border-ember bg-ember px-3 py-2 text-obsidian transition-colors hover:border-bone hover:bg-bone"
              >
                {hrefLabel}
              </button>
            ) : (
              renderLink(href, hrefLabel, true)
            )}
            {renderLink(secondaryHref, secondaryLabel, false)}
            <button
              type="button"
              tabIndex={flipped ? 0 : -1}
              aria-label="Flip card back"
              onClick={(e) => {
                e.stopPropagation();
                toggle();
              }}
              className="micro-label ml-auto border border-hairline px-2.5 py-2 text-bone transition-colors hover:border-ember hover:text-ember"
            >
              ↻ BACK
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}