import { useCallback, useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import { useFinePointer, usePrefersReducedMotion } from '../../context/CursorContext.jsx';
import { PROFILE } from '../../data/portfolioData.js';

/* ═══════════════════════════════════════════════════════════════
   REFLECTIVE CARD — dark-titanium Builder ID pass.

   - Real 3D pointer tilt (rotateX / rotateY) with springs
   - Moving specular glare + brushed-metal sweep + etched micro-grid
   - OPT-IN "Mirror Mode": webcam reflection via getUserMedia ONLY
     after the visitor clicks the toggle. Never prompts on load.
     Permission denial / missing camera handled with a clean status.
   ═══════════════════════════════════════════════════════════════ */

const SPRING = { stiffness: 170, damping: 16 };

const MESSAGES = {
  idle: 'OPT-IN · CAMERA STAYS OFF UNTIL YOU CLICK',
  requesting: 'REQUESTING CAMERA…',
  on: 'LIVE REFLECTION · NOTHING IS RECORDED',
  denied: 'CAMERA ACCESS DENIED — MIRROR MODE UNAVAILABLE',
  unsupported: 'CAMERA UNSUPPORTED IN THIS BROWSER OR CONTEXT',
  nocamera: 'NO CAMERA FOUND ON THIS DEVICE',
  error: 'COULD NOT START THE CAMERA',
};

const BARCODE = Array.from({ length: 44 }, (_, i) => ((i * 7 + 3) % 5) + 1);

function Monogram() {
  return (
    <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden="true">
      <circle cx="60" cy="60" r="54" fill="none" stroke="#FF5A1F" strokeWidth="3" />
      <circle cx="60" cy="60" r="44" fill="none" stroke="#F4F3EF" strokeOpacity="0.18" strokeWidth="1" strokeDasharray="2 6" />
      <path
        d="M78 40H50a14 14 0 0 0 0 28h20a14 14 0 0 1 0 28H42"
        fill="none"
        stroke="#F4F3EF"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <circle cx="86" cy="92" r="4" fill="#FF5A1F" />
    </svg>
  );
}

export default function ReflectiveCard({ className = '' }) {
  const fine = useFinePointer();
  const reduced = usePrefersReducedMotion();

  const wrapRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const mountedRef = useRef(true);
  const [status, setStatus] = useState('idle');
  const [stream, setStream] = useState(null);

  /* tilt + glare motion values */
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const rotateX = useSpring(tiltX, SPRING);
  const rotateY = useSpring(tiltY, SPRING);
  const gx = useMotionValue(30);
  const gy = useMotionValue(25);
  const ga = useMotionValue(0);
  const sgx = useSpring(gx, { stiffness: 200, damping: 24 });
  const sgy = useSpring(gy, { stiffness: 200, damping: 24 });
  const sga = useSpring(ga, { stiffness: 160, damping: 22 });

  const glare = useMotionTemplate`radial-gradient(circle at ${sgx}% ${sgy}%, rgba(244,243,239,0.30), rgba(244,243,239,0) 46%)`;
  const sweepLo = useTransform(sgx, (v) => v - 16);
  const sweepHi = useTransform(sgx, (v) => v + 16);
  const sweep = useMotionTemplate`linear-gradient(112deg, rgba(244,243,239,0) ${sweepLo}%, rgba(244,243,239,0.2) ${sgx}%, rgba(244,243,239,0) ${sweepHi}%)`;

  const onPointerMove = (e) => {
    if (!fine || reduced || e.pointerType === 'touch') return;
    const rect = wrapRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    tiltY.set((nx - 0.5) * 18);
    tiltX.set(-(ny - 0.5) * 16);
    gx.set(nx * 100);
    gy.set(ny * 100);
    ga.set(1);
  };

  const onPointerLeave = () => {
    tiltX.set(0);
    tiltY.set(0);
    gx.set(30);
    gy.set(25);
    ga.set(0);
  };

  /* ───────────── camera (strictly opt-in) ───────────── */
  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setStream(null);
  }, []);

  const toggleMirror = async () => {
    if (status === 'on') {
      stopStream();
      setStatus('idle');
      return;
    }
    if (status === 'requesting') return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setStatus('unsupported');
      return;
    }
    setStatus('requesting');
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 800 } },
        audio: false,
      });
      if (!mountedRef.current) {
        s.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = s;
      setStream(s);
      setStatus('on');
    } catch (err) {
      if (!mountedRef.current) return;
      const name = err && err.name;
      if (name === 'NotAllowedError' || name === 'SecurityError') setStatus('denied');
      else if (name === 'NotFoundError' || name === 'OverconstrainedError') setStatus('nocamera');
      else setStatus('error');
    }
  };

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (stream) {
      v.srcObject = stream;
      const p = v.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } else {
      v.srcObject = null;
    }
  }, [stream]);

  /* pause the video when the card scrolls out of view */
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || !stream) return undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        const v = videoRef.current;
        if (!v) return;
        if (entry.isIntersecting) {
          const p = v.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } else {
          v.pause();
        }
      },
      { threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [stream]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopStream();
    };
  }, [stopStream]);

  const on = status === 'on';

  return (
    <div className={`flex w-full flex-col items-center gap-4 ${className}`}>
      <div
        ref={wrapRef}
        className="w-full max-w-[340px]"
        style={{ perspective: 1100 }}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
      >
        <motion.div
          className="relative aspect-[5/7] w-full"
          style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
        >
          {/* metal body */}
          <div
            className="absolute inset-0 overflow-hidden rounded-[28px] border border-white/10 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.85)]"
            style={{
              background: 'linear-gradient(145deg, #2a2a31 0%, #17171b 45%, #26262c 100%)',
              boxShadow:
                'inset 0 1px 0 rgba(244,243,239,0.25), inset 0 0 0 1px rgba(244,243,239,0.04), 0 30px 80px -20px rgba(0,0,0,0.85)',
            }}
          >
            {/* brushed grain */}
            <div
              className="absolute inset-0"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, rgba(244,243,239,0.035) 0 1px, transparent 1px 3px), repeating-linear-gradient(0deg, rgba(244,243,239,0.02) 0 1px, transparent 1px 2px)',
              }}
            />
            {/* etched micro-grid */}
            <div
              className="absolute inset-0 opacity-70"
              style={{
                backgroundImage:
                  'linear-gradient(rgba(244,243,239,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(244,243,239,0.05) 1px, transparent 1px)',
                backgroundSize: '24px 24px',
              }}
            />
            {/* mirror reflection (only has a stream after opt-in) */}
            <video
              ref={videoRef}
              muted
              playsInline
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover transition-opacity duration-500"
              style={{
                transform: 'scaleX(-1)',
                filter: 'grayscale(1) contrast(1.15) brightness(0.75) blur(5px)',
                mixBlendMode: 'screen',
                opacity: on ? 0.34 : 0,
              }}
            />
            {/* specular layers */}
            <motion.div className="absolute inset-0" style={{ backgroundImage: sweep, opacity: 0.55 }} />
            <motion.div className="absolute inset-0" style={{ backgroundImage: glare, opacity: sga }} />
          </div>

          {/* content floats above the body for parallax depth */}
          <div
            className="pointer-events-none absolute inset-0 flex flex-col justify-between p-7"
            style={{ transform: 'translateZ(36px)' }}
          >
            <div className="flex items-start justify-between">
              <div className="h-3 w-16 rounded-full border border-white/10 bg-obsidian/80" />
              <span className="micro-label text-bone">TCET · ISTE</span>
            </div>

            <div>
              <div className="mb-6 h-20 w-20">
                <Monogram />
              </div>
              <h3 className="font-display text-[1.7rem] font-extrabold uppercase leading-[0.95] tracking-[-0.03em] text-bone">
                {PROFILE.name.split(' ')[0]}
                <br />
                {PROFILE.name.split(' ')[1]}
              </h3>
              <p className="micro-label mt-3 text-bone">CSE · AI &amp; ML</p>
              <div className="mt-5 space-y-1.5">
                <p className="micro-label text-ember">ID // {PROFILE.badgeId}</p>
                <p className="micro-label flex items-center gap-2">
                  <span className="inline-block h-1.5 w-1.5 animate-pulse-ember rounded-full bg-ember" />
                  STATUS: {PROFILE.badgeStatus}
                </p>
              </div>
            </div>

            <svg viewBox="0 0 220 34" className="h-8 w-full" preserveAspectRatio="none" aria-hidden="true">
              {BARCODE.map((w, i) => (
                <rect
                  key={i}
                  x={i * 5}
                  y="0"
                  width={Math.min(4, w * 0.9)}
                  height="34"
                  fill="#F4F3EF"
                  fillOpacity={i % 2 ? 0.55 : 0.8}
                />
              ))}
            </svg>
          </div>
        </motion.div>
      </div>

      {/* Mirror Mode toggle (opt-in) */}
      <button
        type="button"
        onClick={toggleMirror}
        aria-pressed={on}
        data-cursor="link"
        className="micro-label inline-flex items-center gap-3 rounded-full border border-hairline px-4 py-2 text-bone transition-colors hover:border-ember"
      >
        <span className={`h-1.5 w-1.5 rounded-full ${on ? 'animate-pulse-ember bg-ember' : 'bg-ash'}`} />
        MIRROR MODE: {on ? 'ON' : 'OFF'}
      </button>
      <p role="status" className="micro-label min-h-[1.4em] text-center">
        {MESSAGES[status]}
      </p>
    </div>
  );
}