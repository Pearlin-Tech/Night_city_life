export type VerifiedProject = {
  slug: string;
  title: string;
  role: string;
  stack: readonly string[];
  summary: string;
  statusNote: string;
  repoUrl?: string;
  demoUrl?: string;
};

export const VERIFIED_PROJECTS: readonly VerifiedProject[] = [
  {
    slug: "cropdoctor",
    title: "CropDoctor",
    role: "Core product frontend & UI workflows",
    stack: ["Frontend UI", "Web App"],
    summary:
      "Agricultural diagnostic web interface; Pearlin built the core product experience while collaborators handled the landing page and settings menu.",
    statusNote: "Public GitHub repository & live demo available.",
    repoUrl: "https://github.com/Pearlin-Tech/CROPOCTOR",
    demoUrl: "https://cropoctor.vercel.app/",
  },
  {
    slug: "cosplaybook-ai",
    title: "CosplayBook AI",
    role: "Sole developer & UI builder",
    stack: ["Storefront UI", "Customer / Vendor / Admin Flows"],
    summary:
      "Custom apparel storefront built end-to-end by Pearlin featuring customer, vendor, and admin views.",
    statusNote:
      "Public GitHub repository & Netlify deployment available (sample/demo flows).",
    repoUrl: "https://github.com/Pearlin-Tech/CosplayBook-Ai",
    demoUrl: "https://cosplaybook-ai.netlify.app/",
  },
  {
    slug: "dharawatch",
    title: "DharaWatch",
    role: "Team contributor — UI & core frontend views",
    stack: ["UI Design", "Frontend Views"],
    summary:
      "Collaborative web project where Pearlin implemented the UI and majority of frontend screens, while comparison and AI features were built by collaborators.",
    statusNote: "Repository and deployment URLs pending final confirmation.",
  },
] as const;

export type ConfirmedSkillGroup = {
  category: string;
  items: readonly string[];
  note: string;
};

export const CONFIRMED_SKILLS: readonly ConfirmedSkillGroup[] = [
  {
    category: "Frontend Development",
    items: ["React", "Next.js (App Router)", "TypeScript", "HTML & Modern CSS"],
    note: "Applied in CropDoctor, CosplayBook AI, DharaWatch, and this studio build.",
  },
  {
    category: "UI / UX & Product Thinking",
    items: [
      "User-first problem framing",
      "Information hierarchy & flow clarity",
      "Accessible overlays & keyboard support",
    ],
    note: "Bridging user needs cleanly between product strategy and browser execution.",
  },
  {
    category: "Interactive 3D & Motion",
    items: ["Three.js", "GLSL Shaders", "GSAP & ScrollTrigger"],
    note: "Used to build single-renderer WebGL scenes with constrained memory overhead.",
  },
] as const;

export type ApprovedPhoto = {
  id: string;
  src: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
};

export const APPROVED_PHOTOGRAPHY: readonly ApprovedPhoto[] = [] as const;

export const PEARLIN_ABOUT = {
  name: "Pearlin Dadhania",
  role: "Product-minded frontend developer & UI/UX designer",
  education: "Integrated CSE + MBA student at Nirma University",
  summary:
    "Pearlin Dadhania focuses on turning user needs into clear interfaces and useful digital products—combining product thinking, UI/UX craft, frontend implementation, and visual storytelling through photography.",
} as const;

export const STUDIO_SLICE_META = {
  projectTitle: "Night City Life",
  tagline: "A city after hours. A studio full of stories.",
  summary:
    "Standalone studio slice for Night City Life featuring guided cinematic tour and bounded first-person Explore mode.",
} as const;

export type OpeningBeat = {
  id: string;
  index: string;
  label: string;
};

export type SkillBeat = {
  id: string;
  title: string;
  statement: string;
};

export const SITE_META = {
  name: "Pearlin Dadhania",
  title: "Pearlin Dadhania — Product-Minded Frontend Developer & UI/UX Designer",
  description:
    "Portfolio of Pearlin Dadhania — a product-minded frontend developer and UI/UX designer turning user needs into thoughtful interfaces and useful digital experiences.",
  whoAmIHeading: "Who am I?",
  imPearlinHeading: "I’m Pearlin.",
  positioningCopy:
    "I’m a product-minded frontend developer and UI/UX designer. I turn user needs into thoughtful interfaces and useful digital experiences.",
  skills: [
    {
      id: "product-thinking",
      title: "Product thinking",
      statement: "I start with the problem.",
    },
    {
      id: "ui-ux-design",
      title: "UI/UX design",
      statement: "I make the experience clear.",
    },
    {
      id: "frontend-development",
      title: "Frontend development",
      statement: "I bring it to life in the browser.",
    },
  ] as readonly SkillBeat[],
  windowCopy: "One idea at a time. One experience made real.",
  roomWelcomeHeading: "Welcome to Pearlin’s World.",
  scrollCue: "Scroll to explore",
  skipToContent: "Skip to content",
  overviewKicker: "About",
  overviewTitle: "Product thinking, UI/UX, and frontend craft.",
  overviewSummary:
    "I’m Pearlin Dadhania, an integrated CSE + MBA student exploring product thinking, UI/UX design, and frontend development by shaping clear interfaces and useful digital products. Next phases bring interactive studio entry points, selected case studies, and curated photography.",
  confirmedLinks: [
    {
      label: "GitHub",
      href: "https://github.com/Pearlin-Tech",
    },
    {
      label: "LinkedIn",
      href: "https://www.linkedin.com/in/pearlin-dadhania-11b27732a/",
    },
  ],
} as const;

export const OPENING_BEATS: readonly OpeningBeat[] = [
  {
    id: "street-opening",
    index: "01",
    label: "Night Avenue",
  },
  {
    id: "skyline-river",
    index: "02",
    label: "Skyline & Identity",
  },
  {
    id: "positioning",
    index: "03",
    label: "What I Do",
  },
  {
    id: "skills",
    index: "04",
    label: "Craft in Motion",
  },
  {
    id: "chosen-window",
    index: "05",
    label: "The Window",
  },
  {
    id: "studio-room",
    index: "06",
    label: "Inside the Studio",
  },
] as const;
