import { useEffect, useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { useFinePointer, usePrefersReducedMotion } from '../../context/CursorContext.jsx';

const SPRING = { stiffness: 320, damping: 18, mass: 0.6 };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/**
 * <MagneticButton as="a" href="#work" className="…">Selected Work ↓</MagneticButton>
 * <MagneticButton as={Link} to="/lab" className="…">Open Lab ↗</MagneticButton>
 *
 * - Activates within `radius` px (default 24) of the button's edge.
 * - Outer shell moves fully; inner label moves 40% extra for depth.
 * - Does nothing on touch devices or with prefers-reduced-motion.
 */
export default function MagneticButton({
  as: Tag = 'button',
  children,
  className = '',
  wrapperClassName = '',
  strength = 0.38,
  radius = 24,
  maxShift = 18,
  ...rest
}) {
  const fine = useFinePointer();
  const reduced = usePrefersReducedMotion();

  /* The measured element is NOT transformed, so there is no feedback loop. */
  const shellRef = useRef(null);

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, SPRING);
  const sy = useSpring(y, SPRING);
  const ix = useTransform(sx, (v) => v * 0.4);
  const iy = useTransform(sy, (v) => v * 0.4);

  useEffect(() => {
    if (!fine || reduced) return undefined;
    const el = shellRef.current;
    if (!el) return undefined;

    let rect = el.getBoundingClientRect();
    let dirty = false;
    let active = false;

    const markDirty = () => {
      dirty = true;
    };
    const reset = () => {
      active = false;
      x.set(0);
      y.set(0);
    };
    const onMove = (e) => {
      if (e.pointerType === 'touch') return;
      if (dirty) {
        rect = el.getBoundingClientRect();
        dirty = false;
      }
      const inside =
        e.clientX >= rect.left - radius &&
        e.clientX <= rect.right + radius &&
        e.clientY >= rect.top - radius &&
        e.clientY <= rect.bottom + radius;

      if (inside) {
        const mx = rect.left + rect.width / 2;
        const my = rect.top + rect.height / 2;
        x.set(clamp((e.clientX - mx) * strength, -maxShift, maxShift));
        y.set(clamp((e.clientY - my) * strength, -maxShift, maxShift));
        active = true;
      } else if (active) {
        reset();
      }
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', markDirty, { passive: true });
    window.addEventListener('resize', markDirty);
    window.addEventListener('blur', reset);
    document.documentElement.addEventListener('mouseleave', reset);

    let ro;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(markDirty);
      ro.observe(el);
    }

    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', markDirty);
      window.removeEventListener('resize', markDirty);
      window.removeEventListener('blur', reset);
      document.documentElement.removeEventListener('mouseleave', reset);
      if (ro) ro.disconnect();
      x.set(0);
      y.set(0);
    };
  }, [fine, reduced, strength, radius, maxShift, x, y]);

  const buttonProps = Tag === 'button' && !rest.type ? { type: 'button' } : {};

  return (
    <span ref={shellRef} className={`inline-block ${wrapperClassName}`}>
      <motion.span style={{ x: sx, y: sy, display: 'inline-block' }}>
        <Tag className={className} {...buttonProps} {...rest}>
          <motion.span style={{ x: ix, y: iy, display: 'inline-flex' }} className="items-center gap-2">
            {children}
          </motion.span>
        </Tag>
      </motion.span>
    </span>
  );
}