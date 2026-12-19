import { useId, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/* ═══════════════════════════════════════════════════════════════
   JELLY RADIO — spring-physics pill selector.

   <JellyRadio
     options={['All', 'Web Apps']}           // or [{ value, label }]
     value={value}
     onChange={setValue}
     ariaLabel="Filter projects"
   />

   Selected pill swells, neighbours are nudged outward with elastic
   recoil (stiffness 420 / damping 22). Ember pill + dot slide between
   options via shared layoutId. Full keyboard support (arrow keys).
   ═══════════════════════════════════════════════════════════════ */

const SPRING = { type: 'spring', stiffness: 420, damping: 22 };

export default function JellyRadio({
  options,
  value,
  onChange,
  ariaLabel = 'Options',
  className = '',
}) {
  const uid = useId();
  const reduced = useReducedMotion();
  const refs = useRef([]);

  const opts = options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o));
  const found = opts.findIndex((o) => o.value === value);
  const sel = found === -1 ? 0 : found;
  const transition = reduced ? { duration: 0 } : SPRING;

  const onKeyDown = (e, i) => {
    let next = i;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % opts.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (i - 1 + opts.length) % opts.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = opts.length - 1;
    else return;
    e.preventDefault();
    onChange(opts[next].value);
    const el = refs.current[next];
    if (el) el.focus();
  };

  return (
    <div role="radiogroup" aria-label={ariaLabel} className={`flex flex-wrap items-center gap-2 ${className}`}>
      {opts.map((o, i) => {
        const selected = i === sel;
        const nudge = i === sel - 1 ? -7 : i === sel + 1 ? 7 : 0;
        return (
          <motion.button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => onKeyDown(e, i)}
            animate={{ scale: selected ? 1.07 : 1, x: reduced ? 0 : nudge }}
            whileTap={reduced ? undefined : { scale: selected ? 1.02 : 0.94 }}
            transition={transition}
            className={`relative inline-flex items-center rounded-full border py-2.5 pl-8 pr-5 font-mono text-[0.72rem] uppercase tracking-[0.12em] outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ember focus-visible:ring-offset-2 focus-visible:ring-offset-obsidian ${
              selected
                ? 'border-transparent text-obsidian'
                : 'border-hairline text-ash hover:border-ash hover:text-bone'
            }`}
          >
            {selected && (
              <motion.span
                layoutId={`${uid}-pill`}
                transition={transition}
                className="absolute -inset-px rounded-full bg-ember"
              />
            )}
            {selected && (
              <motion.span
                layoutId={`${uid}-dot`}
                transition={transition}
                className="absolute left-3.5 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-obsidian"
              />
            )}
            <span className="relative z-10 whitespace-nowrap">{o.label}</span>
          </motion.button>
        );
      })}
    </div>
  );
}