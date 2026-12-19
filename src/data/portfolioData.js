/* ═══════════════════════════════════════════════════════════════
   SHASHWAT TRIPATHI — PORTFOLIO DATA LAYER (2026)
   Single source of truth. Every page/component reads from here.

   ✏️  QUICK EDITS
   - Contact links: edit the CONTACT block directly below (1 line each).
   - Real cover images: set `coverUrl` on any project / lab experiment
     to any image URL. When null, proceduralArt.js generates the artwork.
   - Real portrait: set PORTRAIT_URL to an image URL.
   ═══════════════════════════════════════════════════════════════ */

/* ─────────────── EDITABLE CONTACT CONSTANTS ─────────────── */
export const CONTACT = {
  email: 'shashwattripathi.dev@gmail.com', // ← replace with preferred email
  github: 'https://github.com/shashwattripathi', // ← replace with exact GitHub handle
  linkedin: 'https://linkedin.com/in/shashwattripathi', // ← replace with exact LinkedIn URL
  x: 'https://x.com/shashwattripathi', // ← replace with exact X handle (set '' to hide)
  instagram: 'https://instagram.com/shashwattripathi', // ← replace with exact handle (set '' to hide)
};

/* Optional: real studio portrait URL (null = procedural artwork) */
export const PORTRAIT_URL = null;

/* ─────────────── PROFILE ─────────────── */
export const PROFILE = {
  name: 'Shashwat Tripathi',
  mark: 'SHASHWAT.',
  tagline: 'B.Tech CSE (AI & ML) · Interactive Web & AI Builder',
  institution: 'Thakur College of Engineering & Technology (TCET), Mumbai',
  clubRole: 'Technical Working Committee · TCET-ISTE (2026–27)',
  location: 'Mumbai, India',
  locationShort: 'MUMBAI, IN',
  timezone: 'Asia/Kolkata',
  timezoneLabel: 'IST',
  status: 'AVAILABLE FOR HACKATHONS & COLLABS',
  statusShort: 'AVAILABLE',
  badgeId: 'ST-2026-AIML',
  badgeStatus: 'BUILDING',
};

/* ─────────────── NAVIGATION ─────────────── */
export const NAV_LINKS = [
  { label: 'Work', to: '/', hash: '#work' },
  { label: 'About', to: '/', hash: '#about' },
  { label: 'Lab', to: '/lab', hash: '' },
  { label: 'Contact', to: '/', hash: '#contact' },
];

/* ─────────────── HERO & ABOUT COPY ─────────────── */
export const HERO = {
  eyebrow: '// CSE · AI & ML — BUILDING INTERACTIVE WEB & AI SYSTEMS',
  headline: ['DESIGNING SYSTEMS', 'THAT FEEL', 'ENGINEERED.'],
  subcopy:
    'First-year AI & ML engineering student in Mumbai. I build kinetic interfaces, agentic tools, and engineering simulations, then ship them under real deadlines.',
};

export const ABOUT = {
  eyebrow: '02 // ABOUT & APPROACH',
  paragraphs: [
    "I'm a first-year B.Tech student in Computer Science & Engineering (AI & ML) at TCET, Mumbai, and I treat the interface as an engineering problem. Scroll, hover and transition timing are physics I tune by hand, not defaults I accept.",
    'Outside lectures I serve on the Technical Working Committee of TCET-ISTE, building the chapter\'s web platform and automating its events. Hackathons keep me honest: ship the idea, measure it, then sharpen it.',
  ],
};

/* ─────────────── CATEGORIES (JellyRadio filter) ─────────────── */
export const CATEGORIES = ['All', 'Web Apps', 'AI & Agents', 'Simulations', 'Automation'];

/* ─────────────── FLAGSHIP PROJECTS ───────────────
   repoUrl: null → the case study page shows "ON REQUEST".
   Set it to a GitHub URL when you want a public source link. */
export const PROJECTS = [
  {
    index: '001',
    slug: 'tcet-iste-webapp',
    title: 'TCET-ISTE Student Chapter Web Platform',
    shortTitle: 'TCET-ISTE Platform',
    category: 'Web Apps',
    year: '2026',
    timeline: '2026 — Ongoing',
    status: 'LIVE ON VERCEL',
    liveUrl: 'https://iste-webapp.vercel.app',
    repoUrl: null,
    tagline:
      'Kinetic multi-page student chapter platform serving 2,040+ members across 7 technical domains.',
    stack: ['React', 'Vite', 'Tailwind CSS', 'Framer Motion', 'Lenis', 'Vercel'],
    role: 'Lead Frontend & Motion Builder (TCET-ISTE Technical Committee)',
    metrics: [
      '6 Dedicated Routes',
      '2,040+ Chapter Members',
      '7 Domain Blueprints',
      'Interactive Member Portal',
    ],
    problem:
      'Student chapter websites are typically static brochure templates with broken mobile navigation and buried event information. TCET-ISTE needed an editorial, tactile hub capable of showcasing 7 domains, live flagship events like AC-STEM 9.0 and MULTICON-W, student utilities, and a digital membership portal.',
    architecture:
      'Engineered a modular React + Vite multi-page application with shared-layout Framer Motion navigation, custom SVG brand vectors, smooth Lenis scrolling, interactive student utilities (SGPA converter & AICTE tracker), and a holographic 3D member pass preview deployed continuously on Vercel.',
    decisions: [
      'Separated content into a single typed data layer so future committee batches can update rosters in minutes.',
      'Guarded desktop-only cursor physics behind fine-pointer media queries for lag-free campus mobile traffic.',
      'Iterated directly with Domain Heads to tighten typography hierarchy, brand vector legibility, and live event countdowns.',
    ],
    artVariant: 'iste',
    coverUrl: null,
  },
  {
    index: '002',
    slug: 'heisenbug-ai',
    title: 'Heisenbug AI',
    shortTitle: 'Heisenbug AI',
    category: 'AI & Agents',
    year: '2026',
    timeline: 'Hackathon sprint · 2026',
    status: 'HACKATHON BUILD',
    liveUrl: '#heisenbug-demo',
    repoUrl: null,
    tagline:
      'Nothing OS-inspired agentic web app that extracts, repairs, and structures messy C & Java code from scanned PDFs.',
    stack: ['Python', 'Streamlit', 'Google Gemini API', 'Prompt Pipelines', 'Custom CSS'],
    role: 'Co-Creator, System Prompt Architect & UI Designer (Ziro Agentic AI Hackathon 2026)',
    metrics: [
      'Ziro Agentic AI Hackathon 2026',
      'Scanned PDF → Clean Code',
      'C & Java Syntax Repair',
      'Nothing OS Widget Aesthetic',
    ],
    problem:
      'Engineering students constantly receive scanned PDF lab manuals and handwritten/photocopied C and Java assignments full of OCR artifacts, broken indentation, and missing semicolons that fail to compile when copied.',
    architecture:
      'Built a document de-clutter agent pipeline combining structured Gemini API extraction prompts with Streamlit state management, wrapped inside a minimalist, monochrome widget-driven interface inspired by Nothing OS.',
    decisions: [
      'Engineered deterministic prompt guardrails to separate raw OCR extraction from syntax repair and explanation.',
      'Handled API timeouts, rate limits, and multi-page PDF chunking cleanly so users never hit blank failure states.',
      'Designed a high-contrast dot-matrix inspired UI that stands apart from default Streamlit apps.',
    ],
    artVariant: 'heisenbug',
    coverUrl: null,
  },
  {
    index: '003',
    slug: 'watertank-sim',
    title: 'Overhead Watertank Structural Simulator',
    shortTitle: 'Watertank Simulator',
    category: 'Simulations',
    year: '2026',
    timeline: 'Innovative Examination · 2026',
    status: 'DEPLOYED · GITHUB PAGES',
    liveUrl: '#watertank-sim',
    repoUrl: null,
    tagline:
      'Interactive Engineering Mechanics simulation visualizing hydrostatic wall pressure, wind loads, and structural stability.',
    stack: [
      'HTML5 Canvas',
      'JavaScript',
      'CSS3',
      'Engineering Mechanics Physics',
      'GitHub Pages',
    ],
    role: 'Solo Developer & Simulation Architect (TCET Innovative Examination — Group 3)',
    metrics: [
      'Real-Time Physics Canvas',
      'Dynamic Hydrostatic Vectors',
      'Wind Load Sliders',
      'Zero-Dependency Web Build',
    ],
    problem:
      'Static textbook free-body diagrams make it difficult to intuit how water height, tank geometry, and lateral wind forces interact to shift overturning moments and base pressure distributions.',
    architecture:
      'Built a zero-dependency interactive browser simulation (`IE_EM_Overhead_Watertank_Sim`) calculating triangular hydrostatic pressure profiles, resultant force centroids, and wind overturning moments in real time as parameters change.',
    decisions: [
      'Rendered dynamic pressure distribution triangles and stability indicators directly on Canvas for instant visual feedback during live oral exams.',
      'Kept the entire app lightweight and self-contained for instant loading via GitHub Pages on classroom projectors and iPads.',
    ],
    artVariant: 'watertank',
    coverUrl: null,
  },
  {
    index: '004',
    slug: 'ac-stem-automation',
    title: 'AC-STEM 9.0 Automated Certificate Pipeline',
    shortTitle: 'AC-STEM Pipeline',
    category: 'Automation',
    year: '2026',
    timeline: 'Event cycle · Dec 2026',
    status: 'PRODUCTION WORKFLOW',
    liveUrl: '#ac-stem-workflow',
    repoUrl: null,
    tagline:
      'Zero-touch certificate generation and personalized email delivery pipeline engineered for TCET-ISTE AC-STEM 9.0.',
    stack: [
      'Google Apps Script',
      'Google Sheets',
      'Google Slides API',
      'AutoCrat',
      'Workflow Design',
    ],
    role: 'Automation Engineer (TCET-ISTE Technical Domain)',
    metrics: [
      '100s of Certificates Automated',
      'Zero Manual PDF Exports',
      'Live Event Demo · Dec 12, 2026',
      'Error-Checked Mail Dispatch',
    ],
    problem:
      'Post-event certificate distribution across college technical events routinely takes days of error-prone manual editing, causing misspelled participant names and delayed delivery.',
    architecture:
      'Architected an end-to-end Google Workspace automation connecting registration spreadsheets, dynamic merge-tag Google Slides templates, and AutoCrat / Apps Script triggers for automated PDF rendering and personalized email dispatch.',
    decisions: [
      'Normalized registration sheet schemas with validation formulas to catch casing and email typos before batch runs.',
      'Built a dry-run staging queue so committee heads could verify PDF alignment before firing mass emails.',
    ],
    artVariant: 'acstem',
    coverUrl: null,
  },
];

/* ─────────────── VISUAL LAB EXPERIMENTS (6) ─────────────── */
export const LAB_EXPERIMENTS = [
  {
    id: 'lab-01',
    index: 'L01',
    title: 'Voice-First Prototype (Scaler × WisprFlow Hackathon)',
    shortTitle: 'Voice-First Prototype',
    tag: 'HACKATHON',
    year: '2026',
    blurb:
      'Rapid voice-controlled workflow prototype built during the Nov 2026 hackathon.',
    notes:
      'Speech goes in, structured actions come out. Built against a hard clock to test how far a voice-first flow can replace form-filling.',
    stack: ['JavaScript', 'Web Speech', 'Rapid Prototyping'],
    link: '/lab',
    artVariant: 'voice',
    coverUrl: null,
  },
  {
    id: 'lab-02',
    index: 'L02',
    title: 'Nothing OS Widget Study',
    shortTitle: 'Nothing OS Widget Study',
    tag: 'UI STUDY',
    year: '2026',
    blurb:
      'Monochrome dot-matrix UI micro-components exploring tactile hardware aesthetics on the web.',
    notes:
      'A set of dot-matrix widgets (clock, bars, waveform) that reuse one grid primitive. The same visual language drives the Heisenbug AI interface.',
    stack: ['CSS', 'SVG', 'Dot-Matrix Grid'],
    link: '/lab',
    artVariant: 'nothing',
    coverUrl: null,
  },
  {
    id: 'lab-03',
    index: 'L03',
    title: '1-Bit Floyd-Steinberg Dither Engine',
    shortTitle: '1-Bit Dither Engine',
    tag: 'CANVAS',
    year: '2026',
    blurb:
      'Real-time Canvas error-diffusion shader with pointer burn-through and ember rim decay.',
    notes:
      'Error diffusion runs once and is cached. The pointer burns a hole through the 1-bit veil, then the dither knits back together over about 900ms.',
    stack: ['Canvas 2D', 'Floyd-Steinberg', 'Pointer Events'],
    link: '/lab',
    artVariant: 'dither',
    coverUrl: null,
  },
  {
    id: 'lab-04',
    index: 'L04',
    title: 'Liquid Displacement Image Morph',
    shortTitle: 'Liquid Image Morph',
    tag: 'CANVAS',
    year: '2026',
    blurb:
      'Custom Canvas wave-displacement transition system built without bloated WebGL frameworks.',
    notes:
      'Sinusoidal slice displacement plus an ember chromatic bleed. It has no dependencies and pauses itself when scrolled off screen.',
    stack: ['Canvas 2D', 'Displacement Maps', 'IntersectionObserver'],
    link: '/lab',
    artVariant: 'liquid',
    coverUrl: null,
  },
  {
    id: 'lab-05',
    index: 'L05',
    title: 'Duotone Halftone Print Shader',
    shortTitle: 'Duotone Halftone',
    tag: 'CANVAS',
    year: '2026',
    blurb:
      'Angled editorial print dot matrix reacting dynamically to cursor proximity and click shockwaves.',
    notes:
      'An angled dot lattice sampled from the source image. Dots swell near the cursor, and a click sends a ring of enlarged dots across the canvas.',
    stack: ['Canvas 2D', 'Halftone', 'Duotone'],
    link: '/lab',
    artVariant: 'halftone',
    coverUrl: null,
  },
  {
    id: 'lab-06',
    index: 'L06',
    title: 'Obsidian Titanium Specular Card',
    shortTitle: 'Titanium Specular Card',
    tag: 'CSS 3D',
    year: '2026',
    blurb:
      'CSS 3D perspective + specular light sweep + opt-in webcam mirror shader study.',
    notes:
      'Pointer-driven rotateX/rotateY with a moving brushed-metal glare. Mirror Mode only requests the camera after an explicit click.',
    stack: ['CSS 3D', 'Framer Motion', 'getUserMedia'],
    link: '/lab',
    artVariant: 'titanium',
    coverUrl: null,
  },
];

/* ─────────────── CAPABILITIES (3 numbered rows) ─────────────── */
export const CAPABILITIES = [
  {
    index: '01',
    title: 'Interactive Frontend & Motion Engineering',
    body: 'React, Vite, Tailwind CSS, Framer Motion, Lenis, Canvas 2D — crafting responsive interfaces where scroll, hover, and transitions feel physical rather than static.',
  },
  {
    index: '02',
    title: 'AI Workflows & Agentic Tooling',
    body: 'Python, Google Gemini API, Streamlit, prompt architecture, and workspace automations that turn messy real-world inputs into clean, usable outputs.',
  },
  {
    index: '03',
    title: 'Rapid Engineering Prototypes',
    body: 'Shipping functional interactive simulations, hackathon MVPs, and club web infrastructure cleanly under tight deadlines.',
  },
];

/* ─────────────── CONTACT TOPICS (JellyRadio → mailto) ─────────────── */
export const CONTACT_TOPICS = [
  {
    id: 'collaborate',
    label: 'Collaborate',
    subject: "Let's build something together",
    message:
      "Hi Shashwat, I'd like to collaborate on a project. Here's what I have in mind:",
  },
  {
    id: 'hackathon',
    label: 'Hackathon',
    subject: 'Hackathon team-up',
    message:
      "Hi Shashwat, I'm putting a team together for a hackathon and would love to have you on board. Details:",
  },
  {
    id: 'freelance',
    label: 'Freelance',
    subject: 'Freelance / project inquiry',
    message:
      'Hi Shashwat, I have a project that could use your frontend and motion skills. Scope and timeline:',
  },
  {
    id: 'hi',
    label: 'Say Hi',
    subject: 'Hey Shashwat 👋',
    message: 'Hi Shashwat, I came across your portfolio and wanted to say hi.',
  },
];

/* ─────────────── SOCIAL LINKS (derived, hides empty entries) ─────────────── */
export const SOCIAL_LINKS = [
  { label: 'GitHub', href: CONTACT.github },
  { label: 'LinkedIn', href: CONTACT.linkedin },
  { label: 'X', href: CONTACT.x },
  { label: 'Instagram', href: CONTACT.instagram },
].filter((l) => Boolean(l.href));

/* ─────────────── HELPERS ─────────────── */
export function getProjectBySlug(slug) {
  return PROJECTS.find((p) => p.slug === slug) || null;
}

export function getProjectIndex(slug) {
  return PROJECTS.findIndex((p) => p.slug === slug);
}

export function getNextProject(slug) {
  const i = getProjectIndex(slug);
  if (i === -1) return PROJECTS[0];
  return PROJECTS[(i + 1) % PROJECTS.length];
}

export function getPrevProject(slug) {
  const i = getProjectIndex(slug);
  if (i === -1) return PROJECTS[PROJECTS.length - 1];
  return PROJECTS[(i - 1 + PROJECTS.length) % PROJECTS.length];
}

export function filterProjects(category) {
  if (!category || category === 'All') return PROJECTS;
  return PROJECTS.filter((p) => p.category === category);
}

export function buildMailto(topicId) {
  const topic = CONTACT_TOPICS.find((t) => t.id === topicId) || CONTACT_TOPICS[0];
  const subject = encodeURIComponent(topic.subject);
  const body = encodeURIComponent(`${topic.message}\n\n`);
  return `mailto:${CONTACT.email}?subject=${subject}&body=${body}`;
}

/* Live clock string in the portfolio owner's timezone (HH:MM:SS) */
export function formatISTClock(date = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: PROFILE.timezone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    }).format(date);
  } catch {
    return date.toTimeString().slice(0, 8);
  }
}