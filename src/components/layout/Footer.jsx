import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import {
  CONTACT,
  NAV_LINKS,
  PROFILE,
  SOCIAL_LINKS,
  formatISTClock,
} from '../../data/portfolioData.js';
import DepthText from '../effects/DepthText.jsx';
import { useSmoothScroll } from '../motion/SmoothScroll.jsx';

export default function Footer() {
  const location = useLocation();
  const navigate = useNavigate();
  const { scrollToTarget, scrollToTop } = useSmoothScroll();
  const [clock, setClock] = useState(() => formatISTClock());

  useEffect(() => {
    const id = window.setInterval(() => {
      setClock(formatISTClock());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const handleNav = (e, item) => {
    if (!item.hash) return;
    e.preventDefault();
    if (location.pathname === '/') {
      scrollToTarget(item.hash, { offset: -72 });
    } else {
      navigate(`/${item.hash}`);
    }
  };

  return (
    <footer className="relative overflow-hidden border-t border-hairline bg-obsidian pt-16 text-bone md:pt-24">
      <div className="container-studio">
        {/* Top meta grid */}
        <div className="grid grid-cols-1 gap-10 pb-14 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          <div className="space-y-3">
            <p className="micro-label text-ember">// STUDIO INDEX</p>
            <p className="text-sm font-medium text-bone">{PROFILE.name}</p>
            <p className="text-sm leading-relaxed text-ash">{PROFILE.institution}</p>
            <p className="micro-label pt-1">{PROFILE.clubRole}</p>
          </div>

          <div className="space-y-3">
            <p className="micro-label text-ember">// NAVIGATION</p>
            <ul className="space-y-2">
              {NAV_LINKS.map((item) => {
                const target = item.hash ? `${item.to}${item.hash}` : item.to;
                return (
                  <li key={item.label}>
                    <Link
                      to={target}
                      onClick={(e) => handleNav(e, item)}
                      data-cursor="link"
                      className="micro-label text-bone transition-colors hover:text-ember"
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="space-y-3">
            <p className="micro-label text-ember">// CONNECT</p>
            <ul className="space-y-2">
              {SOCIAL_LINKS.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noreferrer noopener"
                    data-cursor="link"
                    className="micro-label text-bone transition-colors hover:text-ember"
                  >
                    {link.label} ↗
                  </a>
                </li>
              ))}
              <li>
                <a
                  href={`mailto:${CONTACT.email}`}
                  data-cursor="link"
                  className="micro-label break-all text-ash transition-colors hover:text-ember"
                >
                  {CONTACT.email}
                </a>
              </li>
            </ul>
          </div>

          <div className="flex flex-col items-start justify-between gap-6">
            <div className="space-y-2">
              <p className="micro-label text-ember">// LOCAL TIME</p>
              <p className="font-mono text-2xl font-medium tracking-tight tabular-nums text-bone">
                {clock}{' '}
                <span className="text-xs tracking-[0.12em] text-ash">{PROFILE.timezoneLabel}</span>
              </p>
              <p className="micro-label flex items-center gap-2">
                <span className="h-1.5 w-1.5 animate-pulse-ember rounded-full bg-ember" />
                {PROFILE.locationShort}
              </p>
            </div>

            <button
              type="button"
              onClick={() => scrollToTop({ immediate: false })}
              data-cursor="link"
              className="micro-label inline-flex items-center gap-2 border border-hairline bg-graphite px-4 py-2.5 text-bone transition-colors hover:border-ember hover:text-ember"
            >
              BACK TO TOP <ArrowUp size={13} />
            </button>
          </div>
        </div>

        {/* Oversized interactive extruded wordmark */}
        <div className="border-t border-hairline pt-8 md:pt-12">
          <DepthText text="SHASHWAT" />
        </div>

        {/* Bottom hairline bar */}
        <div className="flex flex-col items-start justify-between gap-3 border-t border-hairline py-6 sm:flex-row sm:items-center">
          <p className="micro-label">© 2026 {PROFILE.name.toUpperCase()} — BUILT WITH REACT, VITE &amp; CANVAS 2D</p>
          <p className="micro-label text-ember">{PROFILE.badgeId}</p>
        </div>
      </div>
    </footer>
  );
}
