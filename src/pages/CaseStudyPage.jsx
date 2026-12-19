import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Code2,
  ExternalLink,
  Layers,
  Lock,
} from 'lucide-react';
import {
  CONTACT,
  PROFILE,
  PROJECTS,
  getNextProject,
  getPrevProject,
  getProjectBySlug,
} from '../data/portfolioData.js';
import { getCoverSrc } from '../utils/proceduralArt.js';
import { usePrefersReducedMotion } from '../context/CursorContext.jsx';
import EncryptedText from '../components/effects/EncryptedText.jsx';
import HalftoneReveal from '../components/effects/HalftoneReveal.jsx';
import JellyRadio from '../components/effects/JellyRadio.jsx';
import MagneticButton from '../components/motion/MagneticButton.jsx';

const EASE_OUT = [0.16, 1, 0.3, 1];

const VIEW_MODES = [
  { value: 'halftone', label: 'Halftone Shader' },
  { value: 'blueprint', label: 'Clean Blueprint' },
];

/* Real, project-specific architecture pipelines derived from portfolioData.js */
const ARCHITECTURE_FLOWS = {
  'tcet-iste-webapp': [
    { step: '01', label: 'Data Layer', detail: 'Typed chapter, domain & event rosters' },
    { step: '02', label: 'Motion Shell', detail: 'Framer Motion + Lenis smooth routes' },
    { step: '03', label: 'Member Utilities', detail: 'SGPA converter, AICTE tracker & pass' },
    { step: '04', label: 'Edge Deploy', detail: 'Continuous Vercel previews & production' },
  ],
  'heisenbug-ai': [
    { step: '01', label: 'PDF Ingest', detail: 'Scanned lab manuals & photocopied code' },
    { step: '02', label: 'OCR Separation', detail: 'Gemini prompt stage isolates raw text' },
    { step: '03', label: 'Syntax Repair', detail: 'C & Java cleanup with structured output' },
    { step: '04', label: 'Widget UI', detail: 'Streamlit + Nothing OS dot-matrix layer' },
  ],
  'watertank-sim': [
    { step: '01', label: 'Parameters', detail: 'Water depth, geometry & wind load inputs' },
    { step: '02', label: 'Statics Engine', detail: 'Hydrostatic pressure & overturning math' },
    { step: '03', label: 'Canvas Vectors', detail: 'Real-time force triangles & centroids' },
    { step: '04', label: 'Stability Readout', detail: 'Instant safety factor visual feedback' },
  ],
  'ac-stem-automation': [
    { step: '01', label: 'Sheet Validation', detail: 'Schema formulas catch typos & casing' },
    { step: '02', label: 'Merge Tags', detail: 'Dynamic Google Slides template binding' },
    { step: '03', label: 'Staging Dry-Run', detail: 'Alignment check before mass dispatch' },
    { step: '04', label: 'Batch Delivery', detail: 'AutoCrat / Apps Script PDF & email' },
  ],
};

function isExternalLiveUrl(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url);
}

function NotFoundCaseStudy({ slug }) {
  return (
    <section className="min-h-[80vh] pt-[72px]">
      <div className="container-studio py-24 md:py-32">
        <div className="max-w-3xl space-y-6">
          <p className="micro-label text-ember">// 404 — CASE STUDY NOT FOUND</p>
          <h1 className="display-lg text-bone">
            NO BUILD MATCHED
            <br />
            <span className="text-ember">{slug ? slug.toUpperCase() : 'UNKNOWN'}</span>
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-ash">
            That slug does not exist in the portfolio index. Choose one of the shipped flagship
            builds below or return to the main overview.
          </p>
          <div className="pt-2">
            <MagneticButton
              as={Link}
              to="/"
              data-cursor="link"
              className="micro-label inline-flex items-center gap-2 border border-ember bg-ember px-5 py-3.5 text-obsidian transition-colors hover:border-bone hover:bg-bone"
            >
              <ArrowLeft size={14} /> BACK TO HOME
            </MagneticButton>
          </div>
        </div>

        <div className="mt-16 grid grid-cols-1 gap-px border border-hairline bg-hairline sm:grid-cols-2 lg:grid-cols-4">
          {PROJECTS.map((p) => (
            <Link
              key={p.slug}
              to={`/work/${p.slug}`}
              data-cursor="view"
              className="group flex flex-col justify-between gap-4 bg-obsidian p-6 transition-colors hover:bg-graphite"
            >
              <span className="micro-label text-ember">
                {p.index} // {p.year}
              </span>
              <div className="space-y-2">
                <h2 className="font-display text-xl font-bold tracking-[-0.03em] text-bone transition-colors group-hover:text-ember">
                  {p.shortTitle || p.title}
                </h2>
                <p className="micro-label">{p.category}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function CaseStudyPage() {
  const { slug } = useParams();
  const reduced = usePrefersReducedMotion();

  const project = useMemo(() => getProjectBySlug(slug), [slug]);
  const prevProject = useMemo(() => (project ? getPrevProject(slug) : null), [project, slug]);
  const nextProject = useMemo(() => (project ? getNextProject(slug) : null), [project, slug]);

  const [viewMode, setViewMode] = useState('halftone');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setViewMode('halftone');
    setNotice('');
  }, [slug]);

  useEffect(() => {
    const prevTitle = document.title;
    if (project) {
      document.title = `${project.shortTitle || project.title} — ${PROFILE.name}`;
    } else {
      document.title = `Case Study Not Found — ${PROFILE.name}`;
    }
    return () => {
      document.title = prevTitle;
    };
  }, [project]);

  if (!project) {
    return <NotFoundCaseStudy slug={slug} />;
  }

  const coverSrc = getCoverSrc(project);
  const hasLiveUrl = isExternalLiveUrl(project.liveUrl);
  const hasRepoUrl = isExternalLiveUrl(project.repoUrl);
  const flow = ARCHITECTURE_FLOWS[project.slug] || [];

  const reveal = reduced
    ? { initial: false, animate: { opacity: 1, y: 0 } }
    : {
        initial: { opacity: 0, y: 24 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.12 },
        transition: { duration: 0.6, ease: EASE_OUT },
      };

  return (
    <article className="bg-obsidian pt-[72px] text-bone">
      {/* ═══════════════════════ HERO ═══════════════════════ */}
      <section className="border-b border-hairline pb-16 pt-12 md:pb-24 md:pt-16">
        <div className="container-studio">
          <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
            <Link
              to="/#work"
              data-cursor="link"
              className="micro-label inline-flex items-center gap-2 text-bone transition-colors hover:text-ember"
            >
              <ArrowLeft size={14} /> BACK TO WORK
            </Link>

            <EncryptedText
              text={`${project.index} // ${project.category} · ${project.year}`}
              trigger="mount"
              duration={750}
              className="micro-label text-ember"
            />
          </div>

          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end">
            <div className="space-y-6 lg:col-span-8">
              <div className="inline-flex items-center gap-2.5 border border-hairline bg-graphite px-3 py-1.5">
                <span className="h-1.5 w-1.5 animate-pulse-ember rounded-full bg-ember" />
                <span className="micro-label text-[10.5px] text-bone">{project.status}</span>
              </div>

              <h1 className="display-lg text-bone">{project.title}</h1>

              <p className="max-w-2xl text-base leading-relaxed text-ash md:text-xl">
                {project.tagline}
              </p>
            </div>

            <div className="flex flex-col items-start gap-3 lg:col-span-4 lg:items-end">
              <div className="flex flex-wrap items-center gap-3 lg:justify-end">
                {hasLiveUrl ? (
                  <MagneticButton
                    as="a"
                    href={project.liveUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    data-cursor="link"
                    className="micro-label inline-flex items-center gap-2 border border-ember bg-ember px-5 py-3.5 text-obsidian transition-colors hover:border-bone hover:bg-bone"
                  >
                    LIVE DEPLOYMENT <ExternalLink size={14} />
                  </MagneticButton>
                ) : (
                  <button
                    type="button"
                    data-cursor="link"
                    onClick={() =>
                      setNotice(
                        `Live demo link for ${project.shortTitle || project.title} is available on request.`
                      )
                    }
                    className="micro-label inline-flex items-center gap-2 border border-ember bg-ember px-5 py-3.5 text-obsidian transition-colors hover:border-bone hover:bg-bone"
                  >
                    DEMO ON REQUEST <ArrowUpRight size={14} />
                  </button>
                )}

                {hasRepoUrl ? (
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    data-cursor="link"
                    className="micro-label inline-flex items-center gap-2 border border-hairline bg-graphite px-5 py-3.5 text-bone transition-colors hover:border-ember hover:text-ember"
                  >
                    <Code2 size={14} /> SOURCE ↗
                  </a>
                ) : (
                  <a
                    href={`mailto:${CONTACT.email}?subject=${encodeURIComponent(
                      `Source / walkthrough request — ${project.title}`
                    )}`}
                    data-cursor="link"
                    className="micro-label inline-flex items-center gap-2 border border-hairline bg-graphite px-5 py-3.5 text-ash transition-colors hover:border-ember hover:text-bone"
                  >
                    <Lock size={13} /> SOURCE: ON REQUEST
                  </a>
                )}
              </div>

              {notice && (
                <p role="status" className="micro-label text-[11px] text-ember lg:text-right">
                  {notice}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════ INTERACTIVE COVER PLATE ═══════════════════════ */}
      <section className="border-b border-hairline py-14 md:py-20">
        <div className="container-studio space-y-6">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <p className="micro-label text-ember">// VISUAL PLATE {project.index}</p>
              <p className="micro-label text-[11px]">
                {viewMode === 'halftone'
                  ? 'MOVE TO SWELL DOTS · CLICK FOR SHOCKWAVE RIPPLE'
                  : 'CLEAN ARCHITECTURAL SVG BLUEPRINT'}
              </p>
            </div>

            <JellyRadio
              options={VIEW_MODES}
              value={viewMode}
              onChange={setViewMode}
              ariaLabel="Switch visual plate mode"
            />
          </div>

          {viewMode === 'halftone' ? (
            <HalftoneReveal
              src={coverSrc}
              alt={`${project.title} — duotone halftone print reveal`}
              aspect={16 / 10}
              spacing={10}
              angle={32}
            />
          ) : (
            <div
              className="relative w-full overflow-hidden border border-hairline bg-graphite"
              style={{ aspectRatio: 16 / 10 }}
            >
              <img
                src={coverSrc}
                alt={`${project.title} architectural blueprint`}
                className="h-full w-full object-cover"
              />
            </div>
          )}
        </div>
      </section>

      {/* ═══════════════════════ SPEC LEDGER & METRICS ═══════════════════════ */}
      <section className="border-b border-hairline py-16 md:py-20">
        <div className="container-studio space-y-12">
          <motion.dl
            {...reveal}
            className="grid grid-cols-1 gap-px border border-hairline bg-hairline sm:grid-cols-2 lg:grid-cols-4"
          >
            <div className="space-y-2 bg-obsidian p-6">
              <dt className="micro-label text-ember">ROLE</dt>
              <dd className="text-sm leading-relaxed text-bone">{project.role}</dd>
            </div>
            <div className="space-y-2 bg-obsidian p-6">
              <dt className="micro-label text-ember">TIMELINE</dt>
              <dd className="text-sm leading-relaxed text-bone">{project.timeline}</dd>
            </div>
            <div className="space-y-2 bg-obsidian p-6">
              <dt className="micro-label text-ember">CATEGORY</dt>
              <dd className="text-sm leading-relaxed text-bone">{project.category}</dd>
            </div>
            <div className="space-y-2 bg-obsidian p-6">
              <dt className="micro-label text-ember">STATUS</dt>
              <dd className="text-sm leading-relaxed text-bone">{project.status}</dd>
            </div>
          </motion.dl>

          {/* Metrics & Stack */}
          <motion.div {...reveal} className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <p className="micro-label text-ember">// KEY OUTCOMES &amp; SIGNALS</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {project.metrics.map((metric, i) => (
                  <div
                    key={metric}
                    className="flex items-start justify-between gap-4 border border-hairline bg-graphite p-5"
                  >
                    <span className="font-mono text-sm font-medium text-bone">{metric}</span>
                    <span className="micro-label shrink-0 text-ember">0{i + 1}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4 lg:col-span-5">
              <p className="micro-label text-ember flex items-center gap-2">
                <Layers size={13} /> // TECH STACK
              </p>
              <ul className="flex flex-wrap gap-2">
                {project.stack.map((tech) => (
                  <li
                    key={tech}
                    className="micro-label border border-hairline bg-graphite px-3 py-2 text-bone"
                  >
                    {tech}
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ═══════════════════════ EDITORIAL BREAKDOWN ═══════════════════════ */}
      <section className="border-b border-hairline py-20 md:py-28">
        <div className="container-studio space-y-20">
          {/* 01 Problem */}
          <motion.div {...reveal} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <EncryptedText
                text="01 // THE PROBLEM"
                trigger="inView"
                className="micro-label text-ember"
              />
              <h2 className="display-md mt-3 uppercase text-bone">CONTEXT &amp; FRICTION</h2>
            </div>
            <div className="lg:col-span-8">
              <p className="max-w-3xl text-base leading-relaxed text-ash md:text-lg">
                {project.problem}
              </p>
            </div>
          </motion.div>

          {/* 02 Architecture */}
          <motion.div
            {...reveal}
            className="grid grid-cols-1 gap-8 border-t border-hairline pt-16 lg:grid-cols-12"
          >
            <div className="lg:col-span-4">
              <EncryptedText
                text="02 // SYSTEM ARCHITECTURE"
                trigger="inView"
                className="micro-label text-ember"
              />
              <h2 className="display-md mt-3 uppercase text-bone">HOW IT&apos;S BUILT</h2>
            </div>

            <div className="space-y-8 lg:col-span-8">
              <p className="max-w-3xl text-base leading-relaxed text-ash md:text-lg">
                {project.architecture}
              </p>

              {flow.length > 0 && (
                <div className="grid grid-cols-1 gap-px border border-hairline bg-hairline sm:grid-cols-2 xl:grid-cols-4">
                  {flow.map((node, i) => (
                    <div
                      key={node.step}
                      className="flex flex-col justify-between gap-4 bg-graphite p-5 transition-colors hover:bg-lift"
                    >
                      <div className="flex items-center justify-between">
                        <span className="micro-label text-ember">{node.step}</span>
                        {i < flow.length - 1 && (
                          <ArrowRight size={13} className="hidden text-ash xl:inline" />
                        )}
                      </div>
                      <div className="space-y-1.5">
                        <h3 className="font-display text-lg font-bold tracking-[-0.03em] text-bone">
                          {node.label}
                        </h3>
                        <p className="text-xs leading-relaxed text-ash">{node.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>

          {/* 03 Key Decisions */}
          <motion.div
            {...reveal}
            className="grid grid-cols-1 gap-8 border-t border-hairline pt-16 lg:grid-cols-12"
          >
            <div className="lg:col-span-4">
              <EncryptedText
                text="03 // ENGINEERING DECISIONS"
                trigger="inView"
                className="micro-label text-ember"
              />
              <h2 className="display-md mt-3 uppercase text-bone">TRADE-OFFS &amp; CALLS</h2>
            </div>

            <div className="divide-y divide-hairline border-y border-hairline lg:col-span-8">
              {project.decisions.map((decision, i) => (
                <div
                  key={i}
                  className="grid grid-cols-1 gap-3 py-6 sm:grid-cols-12 sm:items-baseline sm:gap-6"
                >
                  <span className="micro-label text-ember sm:col-span-2">0{i + 1}</span>
                  <p className="text-base leading-relaxed text-bone/90 sm:col-span-10">
                    {decision}
                  </p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ═══════════════════════ PREV / NEXT CASE STUDY ═══════════════════════ */}
      <section className="py-16 md:py-24">
        <div className="container-studio space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="micro-label text-ember">// CONTINUE EXPLORING</p>
            <Link
              to="/lab"
              data-cursor="link"
              className="micro-label text-bone transition-colors hover:text-ember"
            >
              OR VISIT THE VISUAL LAB ↗
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {prevProject && (
              <Link
                to={`/work/${prevProject.slug}`}
                data-cursor="view"
                className="group grid grid-cols-1 overflow-hidden border border-hairline bg-graphite transition-colors hover:border-ember sm:grid-cols-12"
              >
                <div className="overflow-hidden sm:col-span-5">
                  <img
                    src={getCoverSrc(prevProject)}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-col justify-between gap-4 p-6 sm:col-span-7">
                  <span className="micro-label flex items-center gap-2 text-ash">
                    <ArrowLeft size={13} className="text-ember" /> PREVIOUS · {prevProject.index}
                  </span>
                  <div className="space-y-1">
                    <h3 className="font-display text-2xl font-bold tracking-[-0.03em] text-bone transition-colors group-hover:text-ember">
                      {prevProject.shortTitle || prevProject.title}
                    </h3>
                    <p className="micro-label">{prevProject.category}</p>
                  </div>
                </div>
              </Link>
            )}

            {nextProject && (
              <Link
                to={`/work/${nextProject.slug}`}
                data-cursor="view"
                className="group grid grid-cols-1 overflow-hidden border border-hairline bg-graphite transition-colors hover:border-ember sm:grid-cols-12"
              >
                <div className="flex flex-col justify-between gap-4 p-6 sm:col-span-7 sm:text-right">
                  <span className="micro-label flex items-center gap-2 text-ash sm:justify-end">
                    NEXT · {nextProject.index} <ArrowRight size={13} className="text-ember" />
                  </span>
                  <div className="space-y-1">
                    <h3 className="font-display text-2xl font-bold tracking-[-0.03em] text-bone transition-colors group-hover:text-ember">
                      {nextProject.shortTitle || nextProject.title}
                    </h3>
                    <p className="micro-label">{nextProject.category}</p>
                  </div>
                </div>
                <div className="order-first overflow-hidden sm:order-last sm:col-span-5">
                  <img
                    src={getCoverSrc(nextProject)}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
              </Link>
            )}
          </div>
        </div>
      </section>
    </article>
  );
}
