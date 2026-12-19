import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { NAV_LINKS, PROFILE } from '../../data/portfolioData.js';
import { useSmoothScroll } from '../motion/SmoothScroll.jsx';

export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { scrollToTarget, scrollToTop } = useSmoothScroll();

  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* Close mobile drawer on route change */
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.hash]);

  /* Close drawer on Escape and lock background scroll while open */
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const handleNavClick = (e, item) => {
    setMenuOpen(false);
    if (item.hash) {
      e.preventDefault();
      if (location.pathname === '/') {
        scrollToTarget(item.hash, { offset: -72 });
      } else {
        navigate(`/${item.hash}`);
      }
    }
  };

  const handleBrandClick = (e) => {
    setMenuOpen(false);
    if (location.pathname === '/') {
      e.preventDefault();
      scrollToTop({ immediate: false });
    }
  };

  const isActive = (item) => {
    if (!item.hash) return location.pathname === item.to;
    if (item.hash === '#work' && location.pathname.startsWith('/work/')) return true;
    return location.pathname === '/' && location.hash === item.hash;
  };

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-[200] transition-[background-color,border-color,backdrop-filter] duration-300 ${
          scrolled || menuOpen
            ? 'border-b border-hairline bg-obsidian/85 backdrop-blur-md'
            : 'border-b border-transparent bg-transparent'
        }`}
      >
        <div className="container-studio flex h-[72px] items-center justify-between gap-4">
          {/* Brand mark */}
          <Link
            to="/"
            onClick={handleBrandClick}
            data-cursor="link"
            className="font-display text-lg font-extrabold tracking-[-0.04em] text-bone transition-colors hover:text-ember sm:text-xl"
          >
            {PROFILE.mark}
          </Link>

          {/* Desktop nav */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-8 md:flex">
            {NAV_LINKS.map((item) => {
              const active = isActive(item);
              const target = item.hash ? `${item.to}${item.hash}` : item.to;
              return (
                <Link
                  key={item.label}
                  to={target}
                  onClick={(e) => handleNavClick(e, item)}
                  data-cursor="link"
                  aria-current={active ? 'page' : undefined}
                  className={`micro-label relative py-1 transition-colors hover:text-bone ${
                    active ? 'text-bone' : 'text-ash'
                  }`}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="nav-active-dot"
                      className="absolute -bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-ember"
                      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Status badge (desktop) */}
          <div className="hidden items-center gap-2.5 border border-hairline bg-graphite/70 px-3 py-1.5 backdrop-blur-sm lg:flex">
            <span className="h-1.5 w-1.5 animate-pulse-ember rounded-full bg-ember" />
            <span className="micro-label text-[10.5px] text-bone">{PROFILE.statusShort}</span>
          </div>

          {/* Mobile toggle */}
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            data-cursor="link"
            className="inline-flex h-10 w-10 items-center justify-center border border-hairline bg-graphite text-bone transition-colors hover:border-ember hover:text-ember md:hidden"
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className="fixed inset-0 z-[190] flex flex-col justify-between bg-obsidian pt-[72px] md:hidden"
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          >
            <nav className="container-studio flex flex-1 flex-col justify-center gap-2">
              {NAV_LINKS.map((item, i) => {
                const target = item.hash ? `${item.to}${item.hash}` : item.to;
                return (
                  <motion.div
                    key={item.label}
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 + i * 0.05, duration: 0.25 }}
                  >
                    <Link
                      to={target}
                      onClick={(e) => handleNavClick(e, item)}
                      className="group flex items-baseline justify-between border-b border-hairline py-5"
                    >
                      <span className="display-md uppercase text-bone transition-colors group-hover:text-ember">
                        {item.label}
                      </span>
                      <span className="micro-label text-ember">0{i + 1}</span>
                    </Link>
                  </motion.div>
                );
              })}
            </nav>

            <div className="container-studio border-t border-hairline py-6">
              <div className="flex items-center justify-between gap-4">
                <span className="micro-label flex items-center gap-2 text-bone">
                  <span className="h-1.5 w-1.5 animate-pulse-ember rounded-full bg-ember" />
                  {PROFILE.statusShort}
                </span>
                <span className="micro-label">{PROFILE.locationShort}</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
