import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion';
import {
  CURSOR_LABELS,
  useCursorVariant,
  useFinePointer,
  usePrefersReducedMotion,
} from '../../context/CursorContext.jsx';

/* Resolves which variant the pointer is over using data-cursor="…"
   or generic interactive elements. Stateless = no stuck cursors. */
function resolveTarget(target) {
  if (!(target instanceof Element)) return 'default';
  const tagged = target.closest('[data-cursor]');
  if (tagged) return tagged.getAttribute('data-cursor') || 'link';
  if (target.closest('a[href], button, [role="button"], input, textarea, select, label, summary')) {
    return 'link';
  }
  return 'default';
}

export default function CustomCursor() {
  const fine = useFinePointer();
  const reduced = usePrefersReducedMotion();
  const ctxVariant = useCursorVariant();

  const [domVariant, setDomVariant] = useState('default');
  const [visible, setVisible] = useState(false);
  const [pressed, setPressed] = useState(false);
  const seen = useRef(false);

  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const spring = reduced
    ? { stiffness: 1000, damping: 60, mass: 0.2 }
    : { stiffness: 420, damping: 34, mass: 0.5 };
  const rx = useSpring(x, spring);
  const ry = useSpring(y, spring);

  useEffect(() => {
    if (!fine) return undefined;
    const root = document.documentElement;
    root.classList.add('has-custom-cursor');

    const onMove = (e) => {
      if (e.pointerType === 'touch') return;
      x.set(e.clientX);
      y.set(e.clientY);
      if (!seen.current) {
        seen.current = true;
        rx.jump(e.clientX);
        ry.jump(e.clientY);
      }
      setVisible((v) => (v ? v : true));
    };
    const onOver = (e) => {
      if (e.pointerType === 'touch') return;
      setDomVariant(resolveTarget(e.target));
    };
    const onDown = () => setPressed(true);
    const onUp = () => setPressed(false);
    const onLeave = () => setVisible(false);
    const onEnter = () => setVisible(true);

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerover', onOver, { passive: true });
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('blur', onUp);
    root.addEventListener('mouseleave', onLeave);
    root.addEventListener('mouseenter', onEnter);

    return () => {
      root.classList.remove('has-custom-cursor');
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerover', onOver);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('blur', onUp);
      root.removeEventListener('mouseleave', onLeave);
      root.removeEventListener('mouseenter', onEnter);
    };
  }, [fine, x, y, rx, ry]);

  if (!fine) return null;

  const variant = ctxVariant !== 'default' ? ctxVariant : domVariant;
  const label = CURSOR_LABELS[variant];
  const isLink = variant === 'link';

  const ringTarget = label
    ? {
        width: Math.round(label.length * 9.2 + 38),
        height: 34,
        backgroundColor: 'rgba(255, 90, 31, 1)',
        borderColor: 'rgba(255, 90, 31, 1)',
      }
    : isLink
    ? {
        width: 58,
        height: 58,
        backgroundColor: 'rgba(255, 90, 31, 0.12)',
        borderColor: 'rgba(255, 90, 31, 0.95)',
      }
    : {
        width: 34,
        height: 34,
        backgroundColor: 'rgba(244, 243, 239, 0)',
        borderColor: 'rgba(244, 243, 239, 0.55)',
      };

  return (
    <div aria-hidden="true" className="pointer-events-none fixed left-0 top-0 z-[9999]">
      {/* Trailing ring / pill */}
      <motion.div style={{ x: rx, y: ry }} className="fixed left-0 top-0">
        <div className="-translate-x-1/2 -translate-y-1/2">
          <motion.div
            className="flex items-center justify-center overflow-hidden rounded-full border"
            initial={false}
            animate={{
              ...ringTarget,
              scale: pressed ? 0.86 : 1,
              opacity: visible ? 1 : 0,
            }}
            transition={{
              type: 'spring',
              stiffness: 380,
              damping: 30,
              opacity: { duration: 0.15 },
            }}
          >
            <AnimatePresence initial={false} mode="wait">
              {label && (
                <motion.span
                  key={label}
                  className="whitespace-nowrap font-mono text-[10.5px] font-medium tracking-[0.12em] text-obsidian"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.14 }}
                >
                  {label}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </motion.div>

      {/* Precise ember dot (follows the pointer 1:1) */}
      <motion.div style={{ x, y }} className="fixed left-0 top-0">
        <div className="-translate-x-1/2 -translate-y-1/2">
          <motion.div
            className="h-[6px] w-[6px] rounded-full bg-ember"
            initial={false}
            animate={{ scale: label ? 0 : isLink ? 0.5 : 1, opacity: visible ? 1 : 0 }}
            transition={{ duration: 0.16 }}
          />
        </div>
      </motion.div>
    </div>
  );
}