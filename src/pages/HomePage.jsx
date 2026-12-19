import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowUpRight, Check, Copy, Mail } from 'lucide-react';
import {
  ABOUT,
  CAPABILITIES,
  CATEGORIES,
  CONTACT,
  CONTACT_TOPICS,
  HERO,
  LAB_EXPERIMENTS,
  PORTRAIT_URL,
  PROFILE,
  PROJECTS,
  SOCIAL_LINKS,
  buildMailto,
  filterProjects,
} from '../data/portfolioData.js';
import { getCoverSrc, getPortraitSrc } from '../utils/proceduralArt.js';
import { useFinePointer, usePrefersReducedMotion } from '../context/CursorContext.jsx';
import EncryptedText from '../components/effects/EncryptedText.jsx';
import Heatwave from '../components/effects/Heatwave.jsx';
import JellyRadio from '../components/effects/JellyRadio.jsx';
import MorphSlider from '../components/effects/MorphSlider.jsx';
import DitherVeil from '../components/effects/DitherVeil.jsx';
import ReflectiveCard from '../components/effects/ReflectiveCard.jsx';
import FlexCarousel from '../components/effects/FlexCarousel.jsx';
import MagneticButton from '../components/motion/MagneticButton.jsx';
import { useSmoothScroll } from '../components/motion/SmoothScroll.jsx';

const EASE_OUT = [0.16, 1, 0.3, 1];

export default function HomePage({ booted = true }) {
  const fine = useFinePointer();
  const reduced = usePrefersReducedMotion();
  const { scrollToTarget } = useSmoothScroll();

  /* Selected Work filter & slider state */
  const [category, setCategory] = useState('All');
  const [slideIndex, setSlideIndex] = useState(0);

  /* Contact topic & clipboard state */
  const [topic, setTopic] = useState(CONTACT_TOPICS[0].id);
  const [copied, setCopied] = useState(false);

  const filteredProjects = useMemo(() => filterProjects(category), [category]);
  const safeIndex = Math.min(slideIndex, Math.max(0, filteredProjects.length - 1));
  const activeProject = filteredProjects[safeIndex] || PROJECTS[0];

  const slides = useMemo(
    () =>
      filteredProjects.map((p) => ({
        src: getCoverSrc(p),
        year: p.year,
        tag: p.category,
        label: p.title,
      })),
    [filteredProjects]
  );

  const portraitSrc = useMemo(() => getPortraitSrc(PORTRAIT_URL), []);
  const topicOptions = useMemo(
    () => CONTACT_TOPICS.map((t) => ({ value: t.id, label: t.label })),
    []
  );
  const activeTopic = useMemo(
    () => CONTACT_TOPICS.find((t) => t.id === topic) || CONTACT_TOPICS[0],
    [topic]
  );

  const handleCategoryChange = (nextCategory) => {
    setCategory(nextCategory);
    setSlideIndex(0);
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      /* Fallback when clipboard API is restricted */
      const input = document.createElement('input');
      input.value = CONTACT.email;
      document.body.appendChild(input);
      input.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2200);
      } catch {
        /* no-op */
      }
      document.body.removeChild(input);
    }
  };

  const reveal = reduced
    ? { initial: false, animate: { opacity: 1, y: 0 } }
    : {
        initial: { opacity: 0, y: 28 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.15 },
        transition: { duration: 0.65, ease: EASE_OUT },
      };

  return (
    <div className="bg-obsidian text-bone">
      {/* ═══════════════════════ 00 // HERO ═══════════════════════ */}
      <section className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden border-b border-hairline pt-[72px]">
        <Heatwave opacity={0.5} intensity={0.94} />

        {/* Top subtle meta strip */}
        <div className="container-studio relative z-10 flex flex-wrap items-center justify-between gap-4 pt-10 md:pt-14">
          <EncryptedText
            text={HERO.eyebrow}
            trigger={booted ? 'mount' : 'hover'}
            duration={850}
            className="micro-label text-ember"
          />
          <span className="micro-label hidden sm:inline">
            {PROFILE.badgeId} · {PROFILE.locationShort}
          </span>
        </div>

        {/* Center display headline */}
        <div className="container-studio relative z-10 my-auto py-14 md:py-16">
          <h1 className="display-xl max-w-[14ch] text-bone">
            {HERO.headline.map((line, i) => (
              <span key={line} className="block overflow-hidden pb-[0.04em]">
                <motion.span
                  className={`block ${i === HERO.headline.length - 1 ? 'text-ember' : ''}`}
                  initial={reduced ? false : { y: '105%', opacity: 0 }}
                  animate={
                    booted || reduced
                      ? { y: '0%', opacity: 1 }
                      : { y: '105%', opacity: 0 }
                  }
                  transition={{
                    duration: 0.75,
                    delay: reduced ? 0 : i * 0.09,
                    ease: EASE_OUT,
                  }}
                >
                  {line}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.div
            className="mt-8 flex flex-col items-start justify-between gap-8 md:mt-10 md:flex-row md:items-end"
            initial={reduced ? false : { opacity: 0, y: 18 }}
            animate={booted || reduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
            transition={{ duration: 0.65, delay: reduced ? 0 : 0.32, ease: EASE_OUT }}
          >
            <p className="max-w-xl text-base leading-relaxed text-ash md:text-lg">
              {HERO.subcopy}
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <MagneticButton
                as="button"
                type="button"
                onClick={() => scrollToTarget('#work', { offset: -72 })}
                data-cursor="link"
                className="micro-label inline-flex items-center gap-2 border border-ember bg-ember px-5 py-3.5 text-obsidian transition-colors hover:border-bone hover:bg-bone"
              >
                SELECTED WORK <ArrowDown size={14} />
              </MagneticButton>
              <MagneticButton
                as={Link}
                to="/lab"
                data-cursor="link"
                className="micro-label inline-flex items-center gap-2 border border-hairline bg-obsidian/70 px-5 py-3.5 text-bone backdrop-blur-sm transition-colors hover:border-ember hover:text-ember"
              >
                OPEN LAB <ArrowUpRight size={14} />
              </MagneticButton>
            </div>
          </motion.div>
        </div>

        {/* Bottom horizon rail */}
        <div className="container-studio relative z-10 flex flex-wrap items-center justify-between gap-4 border-t border-hairline/70 py-5">
          <span className="micro-label text-bone">{PROFILE.institution}</span>
          <span className="micro-label flex items-center gap-2 text-bone">
            <span className="h-1.5 w-1.5 animate-pulse-ember rounded-full bg-ember" />
            SCROLL TO EXPLORE
          </span>
        </div>
      </section>

      {/* ═══════════════════════ 01 // SELECTED WORK ═══════════════════════ */}
      <section
        id="work"
        className="scroll-mt-[72px] border-b border-hairline py-24 md:py-32 lg:py-36"
      >
        <div className="container-studio">
          <motion.div {...reveal} className="mb-12 flex flex-col gap-6 md:mb-16 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-4">
              <EncryptedText
                text="01 // SELECTED WORK"
                trigger="inView"
                className="micro-label text-ember"
              />
              <h2 className="display-lg text-bone">FLAGSHIP BUILDS</h2>
            </div>

            <JellyRadio
              options={CATEGORIES}
              value={category}
              onChange={handleCategoryChange}
              ariaLabel="Filter projects by category"
            />
          </motion.div>

          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
            {/* Left: MorphSlider + active caption bar */}
            <motion.div {...reveal} className="space-y-5 lg:col-span-7">
              <MorphSlider
                slides={slides}
                index={safeIndex}
                onIndexChange={setSlideIndex}
                aspect={16 / 10}
              />

              {activeProject && (
                <div className="flex flex-col justify-between gap-5 border border-hairline bg-graphite p-5 sm:flex-row sm:items-end md:p-6">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="micro-label text-ember">{activeProject.index}</span>
                      <span className="micro-label">{activeProject.status}</span>
                    </div>
                    <h3 className="font-display text-2xl font-bold tracking-[-0.03em] text-bone">
                      {activeProject.title}
                    </h3>
                    <p className="max-w-lg text-sm leading-relaxed text-ash">
                      {activeProject.tagline}
                    </p>
                  </div>

                  <Link
                    to={`/work/${activeProject.slug}`}
                    data-cursor="view"
                    className="micro-label inline-flex shrink-0 items-center gap-2 border border-ember bg-ember px-4 py-3 text-obsidian transition-colors hover:border-bone hover:bg-bone"
                  >
                    CASE STUDY <ArrowUpRight size={14} />
                  </Link>
                </div>
              )}
            </motion.div>

            {/* Right: Architectural project index */}
            <motion.div {...reveal} className="border-t border-hairline lg:col-span-5">
              {filteredProjects.map((project, i) => {
                const isActive = i === safeIndex;
                return (
                  <article
                    key={project.slug}
                    className={`group border-b border-hairline transition-colors ${
                      isActive ? 'bg-graphite' : 'bg-transparent hover:bg-graphite/60'
                    }`}
                    onPointerEnter={(e) => {
                      if (!fine || e.pointerType === 'touch') return;
                      setSlideIndex(i);
                    }}
                  >
                    <Link
                      to={`/work/${project.slug}`}
                      data-cursor="view"
                      onFocus={() => setSlideIndex(i)}
                      className="flex flex-col gap-3 p-5 md:p-6"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <span
                          className={`micro-label ${isActive ? 'text-ember' : 'text-ash'}`}
                        >
                          {project.index} // {project.category}
                        </span>
                        <span className="micro-label flex items-center gap-1.5 text-bone">
                          {project.year}
                          <ArrowUpRight
                            size={13}
                            className={`transition-transform duration-200 ${
                              isActive
                                ? 'translate-x-0.5 -translate-y-0.5 text-ember'
                                : 'text-ash group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ember'
                            }`}
                          />
                        </span>
                      </div>

                      <h3 className="font-display text-xl font-bold leading-tight tracking-[-0.03em] text-bone transition-colors group-hover:text-ember md:text-2xl">
                        {project.shortTitle || project.title}
                      </h3>

                      <p className="line-clamp-2 text-sm leading-relaxed text-ash">
                        {project.tagline}
                      </p>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {project.stack.slice(0, 4).map((tech) => (
                          <span
                            key={tech}
                            className="micro-label border border-hairline px-2 py-0.5 text-[10.5px] text-bone/80"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </Link>
                  </article>
                );
              })}

              <div className="pt-6">
                <p className="micro-label">
                  SHOWING {filteredProjects.length} OF {PROJECTS.length} PROJECTS — HOVER TO MORPH, CLICK FOR CASE STUDY
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════ 02 // ABOUT & APPROACH ═══════════════════════ */}
      <section
        id="about"
        className="scroll-mt-[72px] border-b border-hairline py-24 md:py-32 lg:py-36"
      >
        <div className="container-studio">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
            {/* Left narrative column */}
            <motion.div {...reveal} className="space-y-8 lg:col-span-5">
              <div className="space-y-4">
                <EncryptedText
                  text={ABOUT.eyebrow}
                  trigger="inView"
                  className="micro-label text-ember"
                />
                <h2 className="display-md uppercase text-bone">
                  INTERFACE AS AN ENGINEERING PROBLEM.
                </h2>
              </div>

              <div className="space-y-5 text-base leading-relaxed text-ash md:text-[1.0625rem]">
                {ABOUT.paragraphs.map((paragraph, i) => (
                  <p key={i}>{paragraph}</p>
                ))}
              </div>

              <dl className="grid grid-cols-1 gap-4 border-t border-hairline pt-6 sm:grid-cols-2">
                <div className="space-y-1">
                  <dt className="micro-label text-ember">DEGREE</dt>
                  <dd className="text-sm text-bone">B.Tech CSE (AI &amp; ML)</dd>
                </div>
                <div className="space-y-1">
                  <dt className="micro-label text-ember">INSTITUTION</dt>
                  <dd className="text-sm text-bone">TCET, Mumbai</dd>
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <dt className="micro-label text-ember">COMMITTEE</dt>
                  <dd className="text-sm text-bone">{PROFILE.clubRole}</dd>
                </div>
              </dl>
            </motion.div>

            {/* Right interactive studio artifacts */}
            <motion.div
              {...reveal}
              className="grid grid-cols-1 items-start gap-8 sm:grid-cols-2 lg:col-span-7"
            >
              <div className="space-y-3">
                <DitherVeil
                  src={portraitSrc}
                  alt={`1-bit dithered studio portrait of ${PROFILE.name}`}
                  aspect={4 / 5}
                />
                <p className="micro-label flex items-center justify-between gap-2">
                  <span>FIG 01 // 1-BIT DITHER PORTRAIT</span>
                  <span className="text-ember">HOVER TO BURN</span>
                </p>
              </div>

              <div className="flex flex-col items-center sm:pt-6">
                <ReflectiveCard />
              </div>
            </motion.div>
          </div>

          {/* 3 numbered capability rows (no progress bars) */}
          <motion.div {...reveal} className="mt-20 border-t border-hairline pt-12 md:mt-24 md:pt-16">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
              <p className="micro-label text-ember">// CAPABILITIES</p>
              <p className="micro-label">03 CORE DISCIPLINES</p>
            </div>

            <div className="divide-y divide-hairline border-y border-hairline">
              {CAPABILITIES.map((cap) => (
                <div
                  key={cap.index}
                  className="grid grid-cols-1 gap-4 py-8 transition-colors hover:bg-graphite/40 md:grid-cols-12 md:items-baseline md:gap-8 md:px-4"
                >
                  <span className="micro-label text-ember md:col-span-2">{cap.index}</span>
                  <h3 className="font-display text-2xl font-bold tracking-[-0.03em] text-bone md:col-span-4 md:text-[1.7rem]">
                    {cap.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-ash md:col-span-6 md:text-base">
                    {cap.body}
                  </p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ═══════════════════════ 03 // VISUAL LAB PREVIEW ═══════════════════════ */}
      <section
        id="lab"
        className="scroll-mt-[72px] border-b border-hairline py-24 md:py-32 lg:py-36"
      >
        <div className="container-studio">
          <motion.div
            {...reveal}
            className="mb-12 flex flex-col items-start justify-between gap-6 md:mb-16 md:flex-row md:items-end"
          >
            <div className="space-y-4">
              <EncryptedText
                text="03 // VISUAL LAB"
                trigger="inView"
                className="micro-label text-ember"
              />
              <h2 className="display-lg text-bone">EXPERIMENTS</h2>
              <p className="max-w-xl text-base leading-relaxed text-ash">
                Interactive studies in Canvas 2D shaders, dither engines, dot-matrix UI widgets,
                and hackathon prototypes. Drag the strip or click any frame to inspect.
              </p>
            </div>

            <MagneticButton
              as={Link}
              to="/lab"
              data-cursor="link"
              className="micro-label inline-flex items-center gap-2 border border-ember bg-ember px-5 py-3.5 text-obsidian transition-colors hover:border-bone hover:bg-bone"
            >
              EXPLORE FULL LAB <ArrowUpRight size={14} />
            </MagneticButton>
          </motion.div>
        </div>

        <FlexCarousel items={LAB_EXPERIMENTS} focusOnClick speed={38} />
      </section>

      {/* ═══════════════════════ 04 // CONTACT ═══════════════════════ */}
      <section
        id="contact"
        className="scroll-mt-[72px] py-24 md:py-32 lg:py-36"
      >
        <div className="container-studio">
          <motion.div {...reveal} className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-end">
            <div className="space-y-6 lg:col-span-8">
              <EncryptedText
                text="04 // CONTACT"
                trigger="inView"
                className="micro-label text-ember"
              />
              <h2 className="display-lg text-bone">
                LET&apos;S BUILD
                <br />
                SOMETHING <span className="text-ember">SHARP.</span>
              </h2>
              <p className="max-w-xl text-base leading-relaxed text-ash md:text-lg">
                Pick a topic to pre-fill a message, or copy the address directly. Open to
                hackathons, creative frontend builds, and AI tooling collaborations.
              </p>

              <div className="pt-2">
                <JellyRadio
                  options={topicOptions}
                  value={topic}
                  onChange={setTopic}
                  ariaLabel="Select contact topic"
                />
              </div>
            </div>

            <div className="space-y-4 border border-hairline bg-graphite p-6 lg:col-span-4 md:p-8">
              <p className="micro-label text-ember">// {activeTopic.label.toUpperCase()} INQUIRY</p>
              <p className="text-sm leading-relaxed text-ash">{activeTopic.message}</p>

              <div className="flex flex-col gap-3 pt-2">
                <MagneticButton
                  as="a"
                  href={buildMailto(topic)}
                  data-cursor="link"
                  wrapperClassName="w-full"
                  className="micro-label flex w-full items-center justify-center gap-2 border border-ember bg-ember px-5 py-3.5 text-obsidian transition-colors hover:border-bone hover:bg-bone"
                >
                  <Mail size={14} /> SEND EMAIL <ArrowUpRight size={14} />
                </MagneticButton>

                <button
                  type="button"
                  onClick={handleCopyEmail}
                  data-cursor="copy"
                  className="micro-label flex w-full items-center justify-center gap-2 border border-hairline bg-obsidian px-4 py-3.5 text-bone transition-colors hover:border-ember hover:text-ember"
                >
                  {copied ? (
                    <>
                      <Check size={14} className="shrink-0 text-ember" /> COPIED TO CLIPBOARD
                    </>
                  ) : (
                    <>
                      <Copy size={14} className="shrink-0" /> COPY EMAIL ADDRESS
                    </>
                  )}
                </button>
                <p className="micro-label break-all text-center text-[10.5px] text-ash">
                  {CONTACT.email}
                </p>
              </div>

              <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-hairline pt-5">
                {SOCIAL_LINKS.map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    target="_blank"
                    rel="noreferrer noopener"
                    data-cursor="link"
                    className="micro-label text-bone transition-colors hover:text-ember"
                  >
                    {link.label} ↗
                  </a>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
