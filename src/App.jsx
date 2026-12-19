import { Component, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { CursorProvider } from './context/CursorContext.jsx';
import SmoothScroll from './components/motion/SmoothScroll.jsx';
import Loader from './components/motion/Loader.jsx';
import CustomCursor from './components/motion/CustomCursor.jsx';
import PageTransition from './components/motion/PageTransition.jsx';
import Navbar from './components/layout/Navbar.jsx';
import Footer from './components/layout/Footer.jsx';
import HomePage from './pages/HomePage.jsx';
import CaseStudyPage from './pages/CaseStudyPage.jsx';
import LabPage from './pages/LabPage.jsx';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.error('Portfolio runtime error:', error);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-obsidian px-6 text-center text-bone">
          <div className="max-w-lg space-y-5 border border-hairline bg-graphite p-8 md:p-10">
            <p className="micro-label text-ember">// RUNTIME RECOVERY</p>
            <h1 className="display-md uppercase text-bone">SOMETHING BROKE.</h1>
            <p className="text-sm leading-relaxed text-ash">
              An unexpected error interrupted rendering. Reload the page to restore the studio
              interface cleanly.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="micro-label border border-ember bg-ember px-5 py-3 text-obsidian transition-colors hover:border-bone hover:bg-bone"
            >
              RELOAD PORTFOLIO
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [booted, setBooted] = useState(false);

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <CursorProvider>
          <SmoothScroll>
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[10000] focus:border focus:border-ember focus:bg-obsidian focus:px-4 focus:py-2 focus:font-mono focus:text-xs focus:uppercase focus:tracking-[0.12em] focus:text-bone"
            >
              Skip to content
            </a>

            <Loader onComplete={() => setBooted(true)} />
            <CustomCursor />
            <Navbar />

            <PageTransition>
              {(location) => (
                <div className="flex min-h-screen flex-col bg-obsidian text-bone">
                  <main id="main-content" className="flex-1">
                    <Routes location={location}>
                      <Route path="/" element={<HomePage booted={booted} />} />
                      <Route path="/work/:slug" element={<CaseStudyPage />} />
                      <Route path="/lab" element={<LabPage />} />
                      <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                  </main>
                  <Footer />
                </div>
              )}
            </PageTransition>
          </SmoothScroll>
        </CursorProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
