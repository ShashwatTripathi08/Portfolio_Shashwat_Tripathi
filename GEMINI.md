# PORTFOLIO RULES — SHASHWAT TRIPATHI (OBSIDIAN STUDIO & SIGNAL EMBER)

## Design System
- Canvas Background: #0A0A0C (Deep Obsidian)
- Surface Cards / Panels: #141417 (Brushed Graphite), Hover: #1C1C21
- Hairline Borders: #26262C (1px solid)
- Primary Ink: #F4F3EF (Editorial Bone)
- Muted Ink: #8E8E98 (Architectural Ash)
- Single Signature Accent: #FF5A1F (Signal Ember)
- Heatwave Ramp: ['#0A0A0C', '#18181C', '#2D201D', '#7A2E14', '#FF5A1F', '#F4F3EF']
- Typography (Google Fonts): `Syne` (700/800, display, -0.03em tracking), `Inter` (400/500/600, body), `JetBrains Mono` (400/500, uppercase metadata/indices).
- Rules: NO purple/cyan neon gradients, NO generic glowing SaaS cards, NO skill progress bars, NO Lorem Ipsum, NO missing local `/images/...` 404 paths (use `src/utils/proceduralArt.js` as default artwork).

## Tech Stack
- Vite 6 + React 18.3 + Tailwind CSS v4 (`@tailwindcss/vite`, `@import "tailwindcss";`) + Framer Motion 11 + React Router DOM 6 + Lucide React + Lenis.
- Keep all code as `.jsx` and `.js` files. Keep all 10 visual/interactive effects self-contained inside `src/components/effects/`.

## Performance & Mobile/iPad Rules
- Never run two heavy Canvas/WebGL loops visibly in the same viewport at the same time.
- Pause all Canvas/WebGL `requestAnimationFrame` loops when off-screen using `IntersectionObserver`.
- Guard all desktop custom cursor and hover physics with `(hover: hover) and (pointer: fine)` so touchscreens stay smooth.
- Respect `prefers-reduced-motion: reduce`.

## Architecture & Build Phases
- Routes: `/` (HomePage), `/work/:slug` (CaseStudyPage), `/lab` (LabPage).
- Data source of truth: `src/data/portfolioData.js`
- Phase 1 (Done): Foundation, `portfolioData.js`, `proceduralArt.js`, `CursorContext.jsx`, and `src/components/motion/`.
- Phase 2: All 10 files in `src/components/effects/` (`EncryptedText`, `Heatwave`, `JellyRadio`, `MorphSlider`, `HalftoneReveal`, `ReflectiveCard`, `DitherVeil`, `TiltedCard`, `FlexCarousel`, `DepthText`).
- Phase 3: `src/components/layout/Navbar.jsx`, `Footer.jsx`, `src/pages/HomePage.jsx`, `src/main.jsx`, `src/App.jsx`.
- Phase 4: `src/pages/CaseStudyPage.jsx`, `src/pages/LabPage.jsx`, final `src/App.jsx` wiring, and `npm run build` verification.