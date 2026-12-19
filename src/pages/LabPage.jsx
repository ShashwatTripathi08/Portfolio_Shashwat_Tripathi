import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowUpRight, Cpu, SlidersHorizontal, X } from 'lucide-react';
import { LAB_EXPERIMENTS, PROFILE, PROJECTS } from '../data/portfolioData.js';
import { getCoverSrc } from '../utils/proceduralArt.js';
import { useFinePointer, usePrefersReducedMotion } from '../context/CursorContext.jsx';
import EncryptedText from '../components/effects/EncryptedText.jsx';
import JellyRadio from '../components/effects/JellyRadio.jsx';
import HalftoneReveal from '../components/effects/HalftoneReveal.jsx';
import DitherVeil from '../components/effects/DitherVeil.jsx';
import MorphSlider from '../components/effects/MorphSlider.jsx';
import ReflectiveCard from '../components/effects/ReflectiveCard.jsx';
import TiltedCard from '../components/effects/TiltedCard.jsx';
import { useSmoothScroll } from '../components/motion/SmoothScroll.jsx';

const EASE_OUT = [0.16, 1, 0.3, 1];

const ENGINES = [
  { value: 'halftone', label: 'Halftone' },
  { value: 'dither', label: 'Dither Veil' },
  { value: 'morph', label: 'Liquid Morph' },
  { value: 'titanium', label: 'Titanium ID' },
];

const ENGINE_META = {
  halftone: {
    code: 'ENG-01 // CANVAS 2D',
    title: 'Duotone Halftone Print Shader',
    instruction: 'Move cursor to swell dots into continuous tone. Click anywhere for an expanding shockwave ring.',
    file: 'src/components/effects/HalftoneReveal.jsx',
  },
  dither: {
    code: 'ENG-02 // CANVAS 2D',
    title: '1-Bit Error-Diffusion Veil',
    instruction: 'Sweep or drag across the plate to burn through to the clean artwork with a Signal Ember rim decay.',
    file: 'src/components/effects/DitherVeil.jsx',
  },
  morph: {
    code: 'ENG-03 // CANVAS 2D',
    title: 'Liquid Slice Displacement Slider',
    instruction: 'Switch plates via PREV / NEXT or swipe horizontally to trigger sinusoidal wave displacement + ember bleed.',
    file: 'src/components/effects/MorphSlider.jsx',
  },
  titanium: {
    code: 'ENG-04 // CSS 3D',
    title: 'Obsidian Titanium Specular Pass',
    instruction: 'Tilt with a fine pointer for specular sheen. Toggle Mirror Mode for an opt-in live webcam reflection.',
    file: 'src/components/effects/ReflectiveCard.jsx',
  },
};

const EXPERIMENT_TO_ENGINE = {
  'lab-03': 'dither',
  'lab-04': 'morph',
  'lab-05': 'halftone',
  'lab-06': 'titanium',
};

const DITHER_MODES = [
  { value: 'floyd', label: 'Floyd-Steinberg' },
  { value: 'bayer', label: 'Ordered Bayer' },
];

const MORPH_DURATIONS = [
  { value: '600', label: '600ms' },
  { value: '950', label: '950ms' },
  { value: '1400', label: '1400ms' },
];

const SPEC_ROWS = [
  {
    id: '01',
    rule: 'Single Active Loop',
    detail: 'Only one heavy Canvas 2D shader mounts inside the sandbox viewport at any moment.',
  },
  {
    id: '02',
    rule: 'IntersectionObserver Pause',
    detail: 'All Canvas rAF loops, marquee scrolling, and opt-in video pause automatically when off-screen.',
  },
  {
    id: '03',
    rule: 'Fine-Pointer Guard',
    detail: 'Custom cursor and pointer tilt physics are gated behind (hover: hover) and (pointer: fine).',
  },
  {
    id: '04',
    rule: 'Reduced Motion Safe',
    detail: 'Every component respects prefers-reduced-motion: reduce with static frames and zero loops.',
  },
  {
    id: '05',
    rule: 'Zero External Asset 404s',
    detail: 'All plates render from proceduralArt.js inline SVGs with zero <foreignObject> tainting.',
  },
];

export default function LabPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const fine = useFinePointer();
  const reduced = usePrefersReducedMotion();
  const { scrollToTarget } = useSmoothScroll();

  /* Available procedural plates for the live shader stage */
  const plates = useMemo(
    () => [
      ...PROJECTS.map((p) => ({
        id: p.slug,
        label: p.shortTitle || p.title,
        year: p.year,
        tag: p.category,
        src: getCoverSrc(p),
      })),
      ...LAB_EXPERIMENTS.map((l) => ({
        id: l.id,
        label: l.shortTitle || l.title,
        year: l.year,
        tag: l.tag,
        src: getCoverSrc(l),
      })),
    ],
    []
  );

  const labTags = useMemo(() => {
    const unique = Array.from(new Set(LAB_EXPERIMENTS.map((l) => l.tag)));
    return ['All', ...unique];
  }, []);

  /* Sandbox state */
  const [engine, setEngine] = useState('halftone');
  const [plateId, setPlateId] = useState(plates[1]?.id || plates[0]?.id);
  const [morphIndex, setMorphIndex] = useState(0);

  /* Halftone controls */
  const [htSpacing, setHtSpacing] = useState(10);
  const [htAngle, setHtAngle] = useState(32);

  /* Dither controls */
  const [ditherMode, setDitherMode] = useState('floyd');
  const [ditherCell, setDitherCell] = useState(3);
  const [ditherBrush, setDitherBrush] = useState(64);

  /* Morph controls */
  const [morphDuration, setMorphDuration] = useState('950');

  /* Archive filter & inspector drawer */
  const [activeTag, setActiveTag] = useState('All');
  const [inspected, setInspected] = useState(null);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = `Visual Lab — ${PROFILE.name}`;
    return () => {
      document.title = prevTitle;
    };
  }, []);

  /* Deep-link handling from HomePage FlexCarousel (/lab?exp=lab-XX) */
  useEffect(() => {
    const expId = searchParams.get('exp');
    if (!expId) return;
    const found = LAB_EXPERIMENTS.find((l) => l.id === expId);
    if (!found) return;
    const mappedEngine = EXPERIMENT_TO_ENGINE[expId];
    if (mappedEngine) {
      setEngine(mappedEngine);
      setPlateId(expId);
      requestAnimationFrame(() => scrollToTarget('#sandbox', { offset: -72 }));
    } else {
      setInspected(found);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  /* Escape key closes inspector drawer */
  useEffect(() => {
    if (!inspected) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setInspected(null);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [inspected]);

  const activePlate = plates.find((p) => p.id === plateId) || plates[0];
  const engineMeta = ENGINE_META[engine];

  const filteredExperiments = useMemo(() => {
    if (activeTag === 'All') return LAB_EXPERIMENTS;
    return LAB_EXPERIMENTS.filter((l) => l.tag === activeTag);
  }, [activeTag]);

  const morphSlides = useMemo(
    () =>
      plates.slice(0, 6).map((p) => ({
        src: p.src,
        year: p.year,
        tag: p.tag,
        label: p.label,
      })),
    [plates]
  );

  const handleOpenExperiment = (exp) => {
    const mapped = EXPERIMENT_TO_ENGINE[exp.id];
    if (mapped) {
      setEngine(mapped);
      setPlateId(exp.id);
      setSearchParams({ exp: exp.id }, { replace: true });
      scrollToTarget('#sandbox', { offset: -72 });
    } else {
      setInspected(exp);
    }
  };

  const reveal = reduced
    ? { initial: false, animate: { opacity: 1, y: 0 } }
    : {
        initial: { opacity: 0, y: 24 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.12 },
        transition: { duration: 0.6, ease: EASE_OUT },
      };

  return (
    <div className="bg-obsidian pt-[72px] text-bone">
      {/* ═══════════════════════ HERO ═══════════════════════ */}
      <section className="border-b border-hairline pb-16 pt-12 md:pb-20 md:pt-16">
        <div className="container-studio">
          <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
            <Link
              to="/"
              data-cursor="link"
              className="micro-label inline-flex items-center gap-2 text-bone transition-colors hover:text-ember"
            >
              <ArrowLeft size={14} /> BACK TO HOME
            </Link>
            <EncryptedText
              text={`// VISUAL LAB · 0${LAB_EXPERIMENTS.length} EXPERIMENTS`}
              trigger="mount"
              duration={750}
              className="micro-label text-ember"
            />
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
            <div className="space-y-5 lg:col-span-8">
              <h1 className="display-xl text-bone">
                VISUAL
                <br />
                <span className="text-ember">LAB.</span>
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-ash md:text-lg">
                An interactive workbench for Canvas 2D shaders, error-diffusion dither engines,
                dot-matrix hardware studies, and CSS 3D optical passes. Every experiment runs
                dependency-free and pauses automatically off-screen.
              </p>
            </div>

            {/* Live environment readout */}
            <div className="grid grid-cols-2 gap-px border border-hairline bg-hairline lg:col-span-4">
              <div className="bg-graphite p-4">
                <p className="micro-label text-[10px]">POINTER</p>
                <p className="mt-1 font-mono text-xs font-medium text-bone">
                  {fine ? 'FINE / DESKTOP' : 'TOUCH / COARSE'}
                </p>
              </div>
              <div className="bg-graphite p-4">
                <p className="micro-label text-[10px]">MOTION</p>
                <p className="mt-1 font-mono text-xs font-medium text-bone">
                  {reduced ? 'REDUCED' : 'FULL PHYSICS'}
                </p>
              </div>
              <div className="bg-graphite p-4">
                <p className="micro-label text-[10px]">ACTIVE CANVAS</p>
                <p className="mt-1 font-mono text-xs font-medium text-ember">
                  {engine === 'titanium' ? '0 (CSS 3D)' : '1 ENGINE'}
                </p>
              </div>
              <div className="bg-graphite p-4">
                <p className="micro-label text-[10px]">EXPERIMENTS</p>
                <p className="mt-1 font-mono text-xs font-medium text-bone">
                  0{LAB_EXPERIMENTS.length} LOGGED
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════ INTERACTIVE SANDBOX ═══════════════════════ */}
      <section
        id="sandbox"
        className="scroll-mt-[72px] border-b border-hairline py-16 md:py-24"
      >
        <div className="container-studio space-y-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-2">
              <p className="micro-label text-ember flex items-center gap-2">
                <Cpu size={13} /> // INTERACTIVE SANDBOX
              </p>
              <h2 className="display-md uppercase text-bone">LIVE SHADER BENCH</h2>
            </div>

            <JellyRadio
              options={ENGINES}
              value={engine}
              onChange={(next) => {
                setEngine(next);
                if (next === 'morph') setMorphIndex(0);
              }}
              ariaLabel="Select interactive shader engine"
            />
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            {/* Stage */}
            <div className="space-y-4 lg:col-span-8">
              {engine === 'halftone' && (
                <HalftoneReveal
                  src={activePlate.src}
                  alt={`${activePlate.label} — halftone shader preview`}
                  aspect={16 / 10}
                  spacing={htSpacing}
                  angle={htAngle}
                />
              )}

              {engine === 'dither' && (
                <DitherVeil
                  src={activePlate.src}
                  alt={`${activePlate.label} — 1-bit dither veil preview`}
                  aspect={16 / 10}
                  mode={ditherMode}
                  cellSize={ditherCell}
                  brushRadius={ditherBrush}
                />
              )}

              {engine === 'morph' && (
                <MorphSlider
                  slides={morphSlides}
                  index={morphIndex}
                  onIndexChange={setMorphIndex}
                  duration={Number(morphDuration)}
                  aspect={16 / 10}
                />
              )}

              {engine === 'titanium' && (
                <div className="flex min-h-[460px] items-center justify-center border border-hairline bg-graphite/50 px-6 py-12">
                  <ReflectiveCard />
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border border-hairline bg-graphite px-4 py-3">
                <span className="micro-label text-[11px] text-bone">{engineMeta.code}</span>
                <span className="micro-label text-[11px] text-ash">{engineMeta.file}</span>
              </div>
            </div>

            {/* Control Inspector */}
            <aside className="space-y-6 border border-hairline bg-graphite p-6 lg:col-span-4">
              <div className="space-y-2 border-b border-hairline pb-5">
                <p className="micro-label flex items-center gap-2 text-ember">
                  <SlidersHorizontal size={13} /> CONTROLS
                </p>
                <h3 className="font-display text-xl font-bold tracking-[-0.03em] text-bone">
                  {engineMeta.title}
                </h3>
                <p className="text-sm leading-relaxed text-ash">{engineMeta.instruction}</p>
              </div>

              {/* Halftone parameters */}
              {engine === 'halftone' && (
                <div className="space-y-5">
                  <label className="block space-y-2">
                    <span className="flex items-center justify-between">
                      <span className="micro-label text-bone">DOT SPACING</span>
                      <span className="micro-label text-ember">{htSpacing}PX</span>
                    </span>
                    <input
                      type="range"
                      min="6"
                      max="18"
                      step="1"
                      value={htSpacing}
                      onChange={(e) => setHtSpacing(Number(e.target.value))}
                      className="w-full accent-ember"
                    />
                  </label>
                  <label className="block space-y-2">
                    <span className="flex items-center justify-between">
                      <span className="micro-label text-bone">SCREEN ANGLE</span>
                      <span className="micro-label text-ember">{htAngle}°</span>
                    </span>
                    <input
                      type="range"
                      min="0"
                      max="75"
                      step="1"
                      value={htAngle}
                      onChange={(e) => setHtAngle(Number(e.target.value))}
                      className="w-full accent-ember"
                    />
                  </label>
                </div>
              )}

              {/* Dither parameters */}
              {engine === 'dither' && (
                <div className="space-y-5">
                  <div className="space-y-2.5">
                    <p className="micro-label text-bone">QUANTIZATION MODE</p>
                    <JellyRadio
                      options={DITHER_MODES}
                      value={ditherMode}
                      onChange={setDitherMode}
                      ariaLabel="Select dither quantization mode"
                    />
                  </div>
                  <label className="block space-y-2">
                    <span className="flex items-center justify-between">
                      <span className="micro-label text-bone">CELL SIZE</span>
                      <span className="micro-label text-ember">{ditherCell}PX</span>
                    </span>
                    <input
                      type="range"
                      min="2"
                      max="6"
                      step="1"
                      value={ditherCell}
                      onChange={(e) => setDitherCell(Number(e.target.value))}
                      className="w-full accent-ember"
                    />
                  </label>
                  <label className="block space-y-2">
                    <span className="flex items-center justify-between">
                      <span className="micro-label text-bone">BURN RADIUS</span>
                      <span className="micro-label text-ember">{ditherBrush}PX</span>
                    </span>
                    <input
                      type="range"
                      min="28"
                      max="110"
                      step="2"
                      value={ditherBrush}
                      onChange={(e) => setDitherBrush(Number(e.target.value))}
                      className="w-full accent-ember"
                    />
                  </label>
                </div>
              )}

              {/* Morph parameters */}
              {engine === 'morph' && (
                <div className="space-y-3">
                  <p className="micro-label text-bone">TRANSITION DURATION</p>
                  <JellyRadio
                    options={MORPH_DURATIONS}
                    value={morphDuration}
                    onChange={setMorphDuration}
                    ariaLabel="Select morph transition duration"
                  />
                  <p className="text-xs leading-relaxed text-ash pt-1">
                    Renders horizontal wave displacement with an additive Signal Ember chromatic
                    bleed across the active plate pair.
                  </p>
                </div>
              )}

              {/* Titanium note */}
              {engine === 'titanium' && (
                <p className="text-sm leading-relaxed text-ash">
                  Uses layered CSS linear gradients, brushed grain texture, etched grid lines, and
                  strictly opt-in <span className="font-mono text-bone">getUserMedia</span> webcam
                  reflection that pauses immediately when scrolled out of view.
                </p>
              )}

              {/* Plate picker (for Halftone & Dither) */}
              {(engine === 'halftone' || engine === 'dither') && (
                <div className="space-y-3 border-t border-hairline pt-5">
                  <p className="micro-label text-bone">SOURCE PLATE</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {plates.slice(0, 8).map((p) => {
                      const active = p.id === plateId;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setPlateId(p.id)}
                          data-cursor="link"
                          className={`truncate border px-2.5 py-2 text-left font-mono text-[10.5px] uppercase tracking-[0.06em] transition-colors ${
                            active
                              ? 'border-ember bg-ember text-obsidian'
                              : 'border-hairline bg-obsidian text-ash hover:border-ash hover:text-bone'
                          }`}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </aside>
          </div>
        </div>
      </section>

      {/* ═══════════════════════ TILTED CARD ARCHIVE ═══════════════════════ */}
      <section className="border-b border-hairline py-20 md:py-28">
        <div className="container-studio space-y-12">
          <motion.div
            {...reveal}
            className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between"
          >
            <div className="space-y-3">
              <EncryptedText
                text="// 3D ARCHIVE · CLICK ANY CARD TO FLIP"
                trigger="inView"
                className="micro-label text-ember"
              />
              <h2 className="display-lg text-bone">EXPERIMENT LOG</h2>
            </div>

            <JellyRadio
              options={labTags}
              value={activeTag}
              onChange={setActiveTag}
              ariaLabel="Filter lab experiments by tag"
            />
          </motion.div>

          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {filteredExperiments.map((exp) => {
              const hasEngine = Boolean(EXPERIMENT_TO_ENGINE[exp.id]);
              return (
                <TiltedCard
                  key={exp.id}
                  kicker={`${exp.index} // ${exp.year}`}
                  badge={exp.tag}
                  title={exp.shortTitle || exp.title}
                  blurb={exp.blurb}
                  notes={exp.notes}
                  stack={exp.stack}
                  imageSrc={getCoverSrc(exp)}
                  hrefLabel={hasEngine ? 'LOAD IN SANDBOX ↑' : 'INSPECT NOTES ↗'}
                  onPrimaryClick={() => handleOpenExperiment(exp)}
                />
              );
            })}
          </div>
        </div>
      </section>

      {/* ═══════════════════════ ENGINEERING INVARIANTS ═══════════════════════ */}
      <section className="py-20 md:py-24">
        <div className="container-studio space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="micro-label text-ember">// CRAFT &amp; PERFORMANCE RULES</p>
              <h2 className="display-md uppercase text-bone">HOW THESE STAY FAST</h2>
            </div>
            <Link
              to="/#work"
              data-cursor="link"
              className="micro-label inline-flex items-center gap-2 text-bone transition-colors hover:text-ember"
            >
              VIEW CASE STUDIES <ArrowUpRight size={14} />
            </Link>
          </div>

          <div className="divide-y divide-hairline border-y border-hairline">
            {SPEC_ROWS.map((row) => (
              <div
                key={row.id}
                className="grid grid-cols-1 gap-2 py-5 sm:grid-cols-12 sm:items-baseline sm:gap-6"
              >
                <span className="micro-label text-ember sm:col-span-1">{row.id}</span>
                <span className="font-mono text-sm font-medium text-bone sm:col-span-4">
                  {row.rule}
                </span>
                <span className="text-sm leading-relaxed text-ash sm:col-span-7">
                  {row.detail}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════ INSPECTOR DRAWER (non-shader experiments) ═══════════════════════ */}
      <AnimatePresence>
        {inspected && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={inspected.title}
            className="fixed inset-0 z-[500] flex items-center justify-center bg-obsidian/85 p-4 backdrop-blur-md md:p-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setInspected(null)}
          >
            <motion.div
              className="w-full max-w-3xl overflow-hidden border border-hairline bg-graphite"
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={{ duration: 0.28, ease: EASE_OUT }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-hairline bg-obsidian">
                <img
                  src={getCoverSrc(inspected)}
                  alt={inspected.title}
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setInspected(null)}
                  aria-label="Close inspector"
                  data-cursor="link"
                  className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center border border-hairline bg-obsidian/85 text-bone backdrop-blur-sm transition-colors hover:border-ember hover:text-ember"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-5 p-6 md:p-8">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <span className="micro-label text-ember">{inspected.index}</span>
                  <span className="micro-label border border-hairline px-2 py-0.5 text-bone">
                    {inspected.tag}
                  </span>
                  <span className="micro-label">{inspected.year}</span>
                </div>

                <h3 className="display-md text-bone">{inspected.title}</h3>
                <p className="text-sm leading-relaxed text-ash md:text-base">{inspected.blurb}</p>
                {inspected.notes && (
                  <p className="border-l-2 border-ember pl-4 text-sm leading-relaxed text-bone/90">
                    {inspected.notes}
                  </p>
                )}

                <div className="flex flex-wrap gap-2 pt-2">
                  {inspected.stack.map((tech) => (
                    <span
                      key={tech}
                      className="micro-label border border-hairline bg-obsidian px-2.5 py-1 text-bone"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
