import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/* ═══════════════════════════════════════════════════════════════
   CURSOR CONTEXT + SHARED ENVIRONMENT HOOKS

   Two ways to drive the custom cursor:
   1) Declarative (preferred, no stuck states):  <div data-cursor="view">
   2) Programmatic (canvas effects):  const { setCursor, resetCursor } = useCursor()
                                      or  <div {...bindCursor('burn')}>

   Variants with pill labels: view · burn · ripple · flip · drag · copy
   Other variants: default · link
   ═══════════════════════════════════════════════════════════════ */

export const CURSOR_LABELS = {
  view: 'VIEW ↗',
  burn: 'BURN',
  ripple: 'RIPPLE',
  flip: 'FLIP ↻',
  drag: 'DRAG ⇄',
  copy: 'COPY',
};

export const FINE_POINTER_QUERY = '(hover: hover) and (pointer: fine)';
export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/* ───────────── environment helpers ───────────── */
export function getMatches(query) {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia(query).matches
  );
}

export const getPrefersReducedMotion = () => getMatches(REDUCED_MOTION_QUERY);
export const getHasFinePointer = () => getMatches(FINE_POINTER_QUERY);

export function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => getMatches(query));

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const mql = window.matchMedia(query);
    const onChange = (e) => setMatches(e.matches);
    setMatches(mql.matches);
    if (mql.addEventListener) mql.addEventListener('change', onChange);
    else mql.addListener(onChange); // Safari < 14
    return () => {
      if (mql.removeEventListener) mql.removeEventListener('change', onChange);
      else mql.removeListener(onChange);
    };
  }, [query]);

  return matches;
}

export const useFinePointer = () => useMediaQuery(FINE_POINTER_QUERY);
export const usePrefersReducedMotion = () => useMediaQuery(REDUCED_MOTION_QUERY);

/* ───────────── context (state and actions split for perf) ─────────────
   Only <CustomCursor/> subscribes to the variant state. Everything else
   uses the stable actions object and never re-renders on hover. */
const noop = () => {};
const DEFAULT_ACTIONS = {
  setCursor: noop,
  resetCursor: noop,
  bindCursor: () => ({}),
};

const CursorStateContext = createContext('default');
const CursorActionsContext = createContext(DEFAULT_ACTIONS);

export function CursorProvider({ children }) {
  const [variant, setVariant] = useState('default');

  const setCursor = useCallback((v) => setVariant(v || 'default'), []);
  const resetCursor = useCallback(() => setVariant('default'), []);

  const bindCursor = useCallback(
    (v) => ({
      onPointerEnter: (e) => {
        if (e.pointerType === 'touch') return;
        setVariant(v || 'default');
      },
      onPointerLeave: () => setVariant('default'),
    }),
    []
  );

  /* never leave the cursor stuck if the tab loses focus mid-hover */
  useEffect(() => {
    const reset = () => setVariant('default');
    window.addEventListener('blur', reset);
    document.addEventListener('visibilitychange', reset);
    return () => {
      window.removeEventListener('blur', reset);
      document.removeEventListener('visibilitychange', reset);
    };
  }, []);

  const actions = useMemo(
    () => ({ setCursor, resetCursor, bindCursor }),
    [setCursor, resetCursor, bindCursor]
  );

  return (
    <CursorActionsContext.Provider value={actions}>
      <CursorStateContext.Provider value={variant}>{children}</CursorStateContext.Provider>
    </CursorActionsContext.Provider>
  );
}

/** Stable actions: { setCursor, resetCursor, bindCursor } */
export function useCursor() {
  return useContext(CursorActionsContext);
}

/** Current programmatic variant (used by CustomCursor) */
export function useCursorVariant() {
  return useContext(CursorStateContext);
}