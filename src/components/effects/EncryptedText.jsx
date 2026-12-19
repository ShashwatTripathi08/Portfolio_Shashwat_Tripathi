import { useCallback, useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';
import { getPrefersReducedMotion, usePrefersReducedMotion } from '../../context/CursorContext.jsx';

/* ═══════════════════════════════════════════════════════════════
   ENCRYPTED TEXT — glyph scramble that resolves left → right.

   <EncryptedText text="// CSE · AI & ML — MUMBAI, IN" trigger="inView" />
   trigger: 'mount' | 'inView' | 'hover'
   Use strictly for micro-labels, eyebrows and numbered tags.
   ═══════════════════════════════════════════════════════════════ */

const DEFAULT_GLYPHS = '!@#$%^&*01/_—';

function build(text, progress, glyphs) {
  const chars = Array.from(text);
  const revealed = Math.floor(progress * chars.length);
  let out = '';
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === ' ' || i < revealed) out += ch;
    else out += glyphs[Math.floor(Math.random() * glyphs.length)];
  }
  return out;
}

export default function EncryptedText({
  text,
  as: Tag = 'span',
  trigger = 'inView',
  duration = 900,
  delay = 0,
  scrambleOnHover = true,
  glyphs = DEFAULT_GLYPHS,
  className = '',
  ...rest
}) {
  const reduced = usePrefersReducedMotion();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '0px 0px -8% 0px' });

  const [display, setDisplay] = useState(() =>
    trigger === 'hover' || getPrefersReducedMotion() ? text : build(text, 0, glyphs)
  );

  const rafRef = useRef(0);
  const timerRef = useRef(0);
  const runningRef = useRef(false);

  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    window.clearTimeout(timerRef.current);
    runningRef.current = false;
  }, []);

  const run = useCallback(
    (wait = 0) => {
      stop();
      if (reduced) {
        setDisplay(text);
        return;
      }
      const start = () => {
        const t0 = performance.now();
        let last = -100;
        runningRef.current = true;
        const tick = (now) => {
          const p = Math.min(1, (now - t0) / duration);
          if (now - last >= 45 || p === 1) {
            last = now;
            setDisplay(build(text, p, glyphs));
          }
          if (p < 1) rafRef.current = requestAnimationFrame(tick);
          else runningRef.current = false;
        };
        rafRef.current = requestAnimationFrame(tick);
      };
      if (wait > 0) timerRef.current = window.setTimeout(start, wait);
      else start();
    },
    [text, duration, glyphs, reduced, stop]
  );

  useEffect(() => {
    if (trigger === 'mount') run(delay);
  }, [trigger, run, delay]);

  useEffect(() => {
    if (trigger === 'inView' && inView) run(delay);
  }, [trigger, inView, run, delay]);

  useEffect(() => {
    if (trigger === 'hover' || reduced) setDisplay(text);
  }, [trigger, reduced, text]);

  useEffect(() => stop, [stop]);

  const onPointerEnter = (e) => {
    if (e.pointerType === 'touch') return;
    if (!(scrambleOnHover || trigger === 'hover')) return;
    if (trigger === 'inView' && !inView) return;
    if (!runningRef.current) run(0);
  };

  return (
    <Tag ref={ref} className={className} aria-label={text} onPointerEnter={onPointerEnter} {...rest}>
      <span aria-hidden="true">{display}</span>
    </Tag>
  );
}