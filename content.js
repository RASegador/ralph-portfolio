/* ============================================================
   CONTENT — edit this file to change any text on the site.
   ============================================================ */

/* HERO — the rounded panel at the top.
   `portrait` can be an image (.webp/.png/.gif) or a video (.webm/.mp4); a transparent
   background looks best, with the figure standing in front of the big name. */
const HERO = {
  name: "RALPH",
  role: "Full-stack developer & AI automation",
  portrait: "img/ralph.webp",
  intro: "Hi, I'm <em>Ralph</em>. I build <em>fast, reliable</em> software and AI automation for growing businesses.",
  points: ["Clean, tested code", "AI-powered automation", "Responsive on every screen"],
  stats: ["4 years building", "3 products built", "Parañaque, PH"],
  available: "Available for freelance",
  availableNote: "Remote-friendly",
};

/* Big statement under the hero: the words light up as you scroll. */
const STATEMENT = {
  lead: "Software is where your customers and your team meet your business.",
  end: "I make sure it works.",
};
// the name that breaks down into the RAS brand, right after the hero
const BRAND = {
  name: ["RALPH", "ANTHONY", "SEGADOR"],
  words: ["Reliable", "Automation", "Solutions"],
  tagline: "You ideate. We automate.",
};
const MARQUEE = {
  a: ["AI Automation", "Web Applications", "Business Systems", "Creative Design"],
  b: ["n8n Workflows", "Inventory & POS", "Full-Stack Builds", "Video & Graphics"],
};
const CHIPS = ["React", "Node.js", "n8n", "Firebase", "Laravel", "Tailwind CSS", "Vercel", "WordPress"];
const TRIO = [
  { title: "What I do", text: "Custom web apps, business systems and AI automation, from the first plan to launch and support after it." },
  { title: "Who it's for", text: "Small and growing businesses that have outgrown spreadsheets, group chats and manual work." },
  { title: "What you get", text: "Software that's tested, documented and easy to run, built by someone who does QA and documentation for a living." },
];

/* My Services: the three service categories and their promo videos.
   Videos are used exactly as supplied (1920×1080, 16:9). `form` pre-selects the
   matching option in the inquiry form when someone clicks "Start a project". */
const SERVICES = [
  {
    id: "ai-automation",
    num: "01",
    title: "AI Automation",
    short: "n8n workflows, AI agents and integrations",
    description: "Transform repetitive business processes into intelligent, automated workflows using AI, n8n, and seamless system integrations.",
    tags: ["AI-powered automation", "n8n workflow development", "AI agents", "API integrations", "Business process automation"],
    video: "video/services/n8n-AI-Automation-Explainer.mp4",
    poster: "img/services/ai-automation.webp",
    duration: "0:40",
    ratio: "16 / 9",
    form: "AI automation / n8n workflows",
  },
  {
    id: "web-software",
    num: "02",
    title: "Web Development & Custom Software Solutions",
    short: "Websites, web apps and business systems",
    description: "From responsive websites to custom software solutions, I build scalable, secure, and reliable digital products designed to solve real business problems.",
    tags: ["Full-stack development", "Website creation", "Custom web applications", "Business management systems"],
    video: "video/services/RAS-Commercial-Web-FullStack-Systems.mp4",
    poster: "img/services/web-software.webp",
    duration: "0:44",
    ratio: "16 / 9",
    form: "Web application",
  },
  {
    id: "creative-design",
    num: "03",
    title: "Creative Design & AI-Powered Content",
    short: "Video, prompts, graphics and digital content",
    description: "Combine creativity and AI technology to produce engaging videos, compelling visuals, professional designs, and high-quality digital content.",
    tags: ["Video editing", "Prompt engineering", "Graphic design", "Digital content creation"],
    video: "video/services/Creative-Studio-Video-Prompt-Design.mp4",
    poster: "img/services/creative-design.webp",
    duration: "0:48",
    ratio: "16 / 9",
    form: "Video, design or AI content",
  },
];

const PROJECTS = [
  {
    name: "Stock IT",
    label: "Web app",
    sub: "Inventory & sales platform for retail and distribution",
    metric: "6", metricLabel: "platforms from one codebase",
    // screenshot shown above the project (img/projects folder)
    image: "img/projects/stock-it.webp",
    kind: "Inventory & Sales Management",
    desc: "Inventory, POS, and warehouse platform for retail and distribution — barcode-driven stock control, purchase orders, supplier management, and multi-location reporting.",
    features: ["POS & sales tracking", "Barcode scanner & generator", "Multi-user access", "Profit monitoring", "Purchase orders & suppliers", "Reports & analytics"],
    tech: ["React", "Firebase", "Node.js"],
    platforms: "Web · Android · iOS · Windows · macOS · Tablets",
    link: "https://ras-inventory-sales.vercel.app/",
  },
  {
    name: "Motolite IMS",
    label: "Private client",
    sub: "Multi-branch inventory & POS for a battery franchise",
    metric: "10", metricLabel: "modules, from warehouse to counter",
    // private client system: no public link, but a dashboard screenshot (demo data)
    private: true,
    image: "img/projects/motolite-ims.webp",
    imagePos: "left top",   // keep the app's logo and menu in view
    kind: "Multi-Branch Inventory & POS · Private client system",
    desc: "Private, Stock IT-style system built for a Motolite battery franchise owner — one real-time stock record across a warehouse and every branch, barcode checkout at the counter, and an owner dashboard comparing every location.",
    features: ["Multi-branch inventory", "Barcode POS (Cash, GCash, Card)", "Purchase orders & receiving", "Branch transfers & restock approvals", "Warranty & serial lookup", "Day-end cash & stock counts"],
    tech: ["React", "Vite", "Firebase"],
    platforms: "Web · Desktop, tablet & phone · Offline-resilient checkout",
    link: null,
  },
  {
    name: "Obsidian Ink",
    label: "Prototype",
    sub: "Booking & studio management for a tattoo studio",
    metric: "24/7", metricLabel: "instant quotes from an AI chatbot",
    image: "img/projects/obsidian-ink.webp",
    kind: "Tattoo Studio Booking & Management",
    desc: "Booking and studio management prototype with an AI chatbot for instant quotations, a public gallery, artist profiles, and an admin dashboard for daily operations.",
    features: ["Online booking & scheduling", "AI chatbot quotations", "Email notifications", "Gallery & artist profiles", "Client reviews", "Admin dashboard"],
    tech: ["React", "Node.js", "PostgreSQL"],
    platforms: "Web · Mobile responsive",
    link: "https://obsidian-ink-studio-nine.vercel.app/",
  },
];

const ABOUT = [
  "I turn complicated business processes into simple, fast applications: software that saves time, cuts repetitive work, and feels good to use.",
  "I handle the whole journey: planning, UI/UX design, development, deployment, and support after launch. I work with startups, entrepreneurs, and growing businesses that need software they can rely on.",
];

/* About: where I am now, plus education and certificates. */
const NOW = [
  { role: "Product Documentation Specialist", org: "Data Soft Logic Corporation", since: "2024 – now" },
  { role: "Freelance developer", org: "Reliable Automation Solutions (RAS)", since: "2021 – now" },
];
const EDUCATION = [
  { title: "BS Computer Science", org: "Mabini Colleges", year: "2022" },
  { title: "HIPAA certificates (2)", org: "Healthcare data privacy", year: "" },
];

/* FAQ — edit freely. */
const FAQ = [
  { q: "What kind of projects do you take on?", a: "Custom web applications, business systems like inventory, POS and booking, websites, and AI automation built with n8n. I also make promo videos, graphics and AI-powered content." },
  { q: "Do you work with clients outside the Philippines?", a: "Yes. Most of my freelance clients are in the Philippines, and I already work remotely with a US-based company, so different time zones are no problem." },
  { q: "Can you take over or improve an existing system?", a: "Yes. I can fix, maintain and extend existing systems, and I test and document the changes so your team knows exactly what changed." },
  { q: "How do we get started?", a: "Send a message through the form below, or email me with what you want to fix or build. I'll reply with a few questions and the next steps." },
];

const CAPABILITIES = [
  { title: "Build", intro: "Custom software shaped around how your business runs.",
    items: ["Custom web applications", "Business management systems", "Inventory & POS systems", "Booking & reservation systems", "Mobile apps (iOS & Android)", "Websites built for speed & SEO"] },
  { title: "Automate", intro: "Less repetitive work, fewer manual steps.",
    items: ["AI chatbots & agents", "Business process automation", "API & payment integrations", "Webhooks connecting your tools"] },
  { title: "Ship & support", intro: "Launched properly, and looked after afterwards.",
    items: ["UI/UX design", "Cloud deployment & CI/CD", "Performance optimization", "Maintenance & technical consulting"] },
];

const JOURNEY = [
  { year: "2021", title: "Started building", desc: "Began developing full-stack web applications and strengthening core engineering skills." },
  { year: "2022", title: "First client projects", desc: "Delivered custom websites for clients, focused on practical business needs." },
  { year: "2023–24", title: "Growing client work", desc: "Built websites, applications, and business tools across a widening range of projects." },
  { year: "2025", title: "AI & automation", desc: "Started bringing AI and automation into business solutions to cut repetitive work." },
  { year: "2026", title: "Products & partnerships", desc: "Shipping products like Stock IT and Obsidian Ink, and building long-term client partnerships." },
];

/* Skills & tools, grouped. Shown in the About section. */
const STACK = [
  { label: "Languages",          items: ["JavaScript", "Python", "PHP", "C#", "C++", "SQL"] },
  { label: "Frontend & mobile",  items: ["React.js", "React Native", "HTML5", "CSS3", "Tailwind CSS", "Vite", "three.js"] },
  { label: "Backend",            items: ["Node.js", "Laravel", "CakePHP", ".NET", "REST APIs", "Formspree"] },
  { label: "Databases",          items: ["PostgreSQL", "MongoDB", "Firebase", "Firestore"] },
  { label: "Testing & QA",       items: ["Postman", "Playwright (API)", "Apache JMeter", "Katalon", "Applitools", "Jira"] },
  { label: "AI & automation",    items: ["LangChain", "LangGraph", "n8n", "Zapier", "ChatGPT", "Claude Code", "Rovo"] },
  { label: "Cloud & DevOps",     items: ["Vercel", "Netlify", "Render", "Git", "GitHub", "GitHub Actions"] },
  { label: "CMS",                items: ["WordPress", "Shopify"] },
  { label: "Design & docs",      items: ["Figma", "Lunacy", "Canva", "Confluence", "Scribe"] },
];

const CONTACTS = [
  { label: "GitHub",    icon: "github",    href: "https://github.com/RASegador" },
  { label: "LinkedIn",  icon: "linkedin",  href: "https://www.linkedin.com/in/ralph-anthony-segador-3bbbb4419/" },
  { label: "WhatsApp",  icon: "whatsapp",  href: "https://wa.me/639941475924" },
  { label: "Messenger", icon: "messenger", href: "https://m.me/61591894373850" },
  { label: "Facebook",  icon: "facebook",  href: "https://www.facebook.com/profile.php?id=61591894373850" },
];

/* Link icons (24×24, drawn in the current text colour) — carried over from the previous site. */
const ICONS = {
  github: '<path d="M12 2a10 10 0 00-3.2 19.5c.5.1.7-.2.7-.5v-1.8c-2.8.6-3.4-1.3-3.4-1.3-.5-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.7.4-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-4.9 0-1.1.4-1.9 1-2.6-.1-.3-.4-1.4.1-2.8 0 0 .8-.3 2.7 1a9.4 9.4 0 015 0c1.9-1.3 2.7-1 2.7-1 .5 1.4.2 2.5.1 2.8.6.7 1 1.6 1 2.6 0 3.8-2.3 4.6-4.6 4.9.4.3.7.9.7 1.9v2.8c0 .3.2.6.7.5A10 10 0 0012 2z" fill="currentColor"/>',
  linkedin: '<rect x="3" y="3" width="18" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M7 10v7M7 7v.01M11 17v-4.5c0-1.4 1-2.5 2.3-2.5S15.5 11.1 15.5 12.5V17" stroke="currentColor" stroke-width="1.6" fill="none"/>',
  whatsapp: '<path d="M4 20l1.4-4.1A8 8 0 1112 20a8 8 0 01-4-1.1z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5" stroke="currentColor" stroke-width="1.6" fill="none"/>',
  messenger: '<path d="M12 3C6.9 3 3 6.6 3 11.4c0 2.7 1.3 5.1 3.4 6.7V22l3.1-1.7c.8.2 1.7.3 2.5.3 5.1 0 9-3.6 9-8.4C21 6.6 17.1 3 12 3z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M7 13l3.2-3.4L13 12l3.8-4" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  facebook: '<path d="M15 4h-2a4 4 0 00-4 4v3H6v4h3v7h4v-7h3l1-4h-4V8a1 1 0 011-1h3z" fill="none" stroke="currentColor" stroke-width="1.6"/>',
};

/* Inquiry form. Messages are delivered to your inbox by Web3Forms (web3forms.com).
   Paste the access key they email you between the quotes. Until then, the form
   opens a ready-to-send email instead. */
const CONTACT_FORM = {
  accessKey: "c39bb650-b328-4cf4-8675-c49e79af1332",
  services: ["AI automation / n8n workflows", "Web application", "Website", "Mobile app", "Inventory or POS system", "Booking system", "Video, design or AI content", "Something else"],
};

const EMAIL = "ralph.segador03@gmail.com";
