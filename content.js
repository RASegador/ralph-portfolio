/* ============================================================
   CONTENT DATA — Ralph Anthony Segador / Reliable Automation Solutions
   ============================================================ */

const SERVICES = [
  { icon: "web", title: "Custom Web Applications", desc: "Full-stack web apps with modern frameworks, custom dashboards, and scalable architecture.", tags: ["React", "Node.js", "PostgreSQL"] },
  { icon: "system", title: "Business Management Systems", desc: "End-to-end systems that bring operations, staff, and data together in one platform.", tags: ["React", "Node.js", "Firebase"] },
  { icon: "pos", title: "Inventory & POS Systems", desc: "End-to-end stock, sales, and point-of-sale systems built for real retail operations.", tags: ["React", "Firebase", "Node.js"] },
  { icon: "booking", title: "Booking & Reservation Systems", desc: "Scheduling and reservation platforms with automated confirmations and availability management.", tags: ["React", "Firebase", "Automation"] },
  { icon: "bot", title: "AI Chatbots & Automation", desc: "Custom AI agents, chatbots, and automation pipelines that remove repetitive work from your team.", tags: ["Claude", "OpenAI", "Python"] },
  { icon: "mobile", title: "Mobile Application Development", desc: "Cross-platform mobile apps for iOS and Android with native-grade polish.", tags: ["React Native", "iOS", "Android"] },
  { icon: "design", title: "UI/UX Design", desc: "Interfaces designed around clarity, hierarchy, and delight.", tags: ["Figma", "Canva"] },
  { icon: "api", title: "API Integration", desc: "Reliable integrations between platforms, payment gateways, and services.", tags: ["REST", "GraphQL", "Webhooks"] },
  { icon: "automation", title: "Business Process Automation", desc: "Streamlined workflows connecting your tools, data, and teams.", tags: ["Node.js", "APIs", "Automation"] },
  { icon: "cloud", title: "Cloud-Based Solutions", desc: "Production deployments on modern cloud infrastructure with CI/CD.", tags: ["Vercel", "Firebase", "GitHub Actions"] },
  { icon: "website", title: "Website Development", desc: "Bespoke, high-performance websites built for speed, SEO, and conversion.", tags: ["React", "Vite", "Tailwind CSS"] },
  { icon: "support", title: "Technical Consulting & Support", desc: "Ongoing consulting, maintenance, and dependable support after launch, not just before it.", tags: ["Consulting", "Maintenance"] },
];

const SKILL_GROUPS = [
  { title: "Core Expertise", color: "red", skills: [
    ["Full-Stack Web Development", 92], ["Mobile App Development", 78], ["Inventory Management Systems", 88],
    ["AI Automation Solutions", 85], ["Business Process Automation", 83], ["API Integration", 87],
    ["UI/UX Design", 80], ["SEO & Performance Optimization", 82], ["Cloud Deployment", 88], ["Database Design & Management", 84],
  ]},
  { title: "Programming Languages", color: "gold", skills: [
    ["JavaScript (ES6+)", 94], ["PHP", 82], ["Python", 82], ["C#", 74], ["C++", 68], ["SQL", 85],
  ]},
  { title: "Frontend Development", color: "blue", skills: [
    ["HTML5", 96], ["CSS3", 92], ["React.js", 93], ["Tailwind CSS", 90], ["Vite", 88],
  ]},
  { title: "Backend Development", color: "green", skills: [
    ["Node.js", 87], ["Laravel", 80], ["CakePHP", 74], [".NET", 72],
  ]},
  { title: "CMS & Databases", color: "purple", skills: [
    ["WordPress", 84], ["Shopify", 78], ["Firebase", 88], ["Firestore", 85], ["PostgreSQL", 80], ["SQL", 85],
  ]},
  { title: "Cloud & Deployment", color: "blue", skills: [
    ["Vercel", 88], ["Netlify", 80], ["Render", 76],
  ]},
  { title: "UI/UX & Design", color: "purple", skills: [
    ["Figma", 78], ["Lunacy", 70], ["Canva", 75],
  ]},
  { title: "AI & Development Tools", color: "gold", skills: [
    ["ChatGPT", 85], ["Claude Code", 85], ["Rovo", 74], ["Git", 90], ["GitHub", 90], ["JIRA", 80], ["Confluence", 78], ["Scribe", 76],
  ]},
];

const PROJECTS = [
  {
    tag: "Product 01", name: "Stock IT", subtitle: "Modern Inventory & Sales Management System",
    desc: "A full-featured inventory, sales, and warehouse platform built for real retail and distribution operations — from barcode-driven stock control to multi-location reporting.",
    features: ["Inventory Management", "POS System", "Barcode Scanner", "Barcode Generator", "Multi-user Access", "Reports & Analytics", "Profit Monitoring", "Sales Tracking", "Purchase Orders", "Supplier Management"],
    tech: ["React", "Firebase", "Node.js"],
    platforms: "Web, Android, iOS, Windows, macOS, Tablets",
    link: "https://ras-inventory-sales.vercel.app/",
    color: "blue",
  },
  {
    tag: "Product 02", name: "Obsidian Ink", subtitle: "Boutique Tattoo Studio Booking & Management Prototype",
    desc: "A modern prototype for a tattoo studio booking and management platform — an end-to-end booking system with an AI chatbot for instant quotations, a public gallery, and an admin dashboard for day-to-day studio operations.",
    features: ["Online Booking", "Appointment Scheduling", "Booking Management", "Email Notifications", "AI Chatbot", "Tattoo Quotations", "Gallery Showcase", "Artist Profiles", "Client Reviews", "Admin Dashboard"],
    tech: ["React", "Node.js", "PostgreSQL"],
    platforms: "Web, Mobile Responsive",
    link: "https://obsidian-ink-studio-nine.vercel.app/",
    color: "red",
  },
];

const TIMELINE = [
  { year: "2021", title: "Began My Professional Development Journey", desc: "Started building full-stack web applications while strengthening my core software engineering and development skills." },
  { year: "2022", title: "Delivered My First Client Projects", desc: "Completed custom website projects for clients, gaining hands-on experience in developing practical, business-focused digital solutions." },
  { year: "2023", title: "Expanded My Development Experience", desc: "Continued working on custom websites, applications, and business-focused digital solutions while strengthening my technical skills." },
  { year: "2024", title: "Expanded My Development & Client Work", desc: "Continued building custom digital solutions, improving my technical expertise, and expanding my experience across different projects and business needs." },
  { year: "2025", title: "Expanded into AI Automation", desc: "Started integrating AI and automation into business solutions to streamline workflows, reduce repetitive tasks, and improve operational efficiency." },
  { year: "2026", title: "Scaling Products & Client Partnerships", desc: "Continuing to grow my portfolio of products and build long-term partnerships with clients through reliable software, automation, and digital solutions." },
];

const CONTACTS = [
  { label: "Email", value: "ralph.segador03@gmail.com", href: "mailto:ralph.segador03@gmail.com", icon: "mail" },
  { label: "Portfolio Site", value: "ralph-portfolio-rosy.vercel.app", href: "https://ralph-portfolio-rosy.vercel.app/", icon: "site" },
  { label: "Messenger", value: "m.me/61591894373850", href: "https://m.me/61591894373850", icon: "messenger" },
  { label: "WhatsApp", value: "wa.me/639941475924", href: "https://wa.me/639941475924", icon: "whatsapp" },
  { label: "GitHub", value: "github.com/RASegador", href: "https://github.com/RASegador", icon: "github" },
  { label: "LinkedIn", value: "in/ralph-anthony-segador", href: "https://www.linkedin.com/in/ralph-anthony-segador-3bbbb4419/", icon: "linkedin" },
  { label: "Facebook", value: "RAS on Facebook", href: "https://www.facebook.com/profile.php?id=61591894373850", icon: "facebook" },
];

const ICONS = {
  web: '<path d="M3 4h18v16H3z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3 8h18" stroke="currentColor" stroke-width="1.6"/>',
  system: '<rect x="3" y="4" width="18" height="12" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 20h8M12 16v4" stroke="currentColor" stroke-width="1.6"/>',
  pos: '<rect x="4" y="6" width="16" height="13" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M4 10h16M8 14h2M13 14h3" stroke="currentColor" stroke-width="1.6"/>',
  booking: '<rect x="4" y="5" width="16" height="15" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M4 10h16M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.6"/>',
  bot: '<rect x="5" y="8" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="9" cy="13" r="1.4" fill="currentColor"/><circle cx="15" cy="13" r="1.4" fill="currentColor"/><path d="M12 8V4" stroke="currentColor" stroke-width="1.6"/>',
  mobile: '<rect x="7" y="2" width="10" height="20" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M11 19h2" stroke="currentColor" stroke-width="1.6"/>',
  design: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 3a4 4 0 000 8 3 3 0 010 6 6 6 0 000 4" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  api: '<circle cx="6" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="18" cy="6" r="3" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="18" cy="18" r="3" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M9 12h6M11 10l4-3M11 14l4 3" stroke="currentColor" stroke-width="1.6"/>',
  automation: '<circle cx="12" cy="12" r="3.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 2v3M12 19v3M4.5 4.5l2 2M17.5 17.5l2 2M2 12h3M19 12h3M4.5 19.5l2-2M17.5 6.5l2-2" stroke="currentColor" stroke-width="1.6"/>',
  cloud: '<path d="M7 18a4.5 4.5 0 01-.5-9A5.5 5.5 0 0117 8a4 4 0 010 8H7z" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  website: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3 12h18M12 3a13 13 0 010 18M12 3a13 13 0 000 18" stroke="currentColor" stroke-width="1.6"/>',
  support: '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M5 5l4 4M19 5l-4 4M5 19l4-4M19 19l-4-4" stroke="currentColor" stroke-width="1.6"/>',
  mail: '<rect x="3" y="5" width="18" height="14" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3 6l9 7 9-7" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  site: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3 12h18M12 3a13 13 0 010 18M12 3a13 13 0 000 18" stroke="currentColor" stroke-width="1.6"/>',
  messenger: '<path d="M12 3C6.9 3 3 6.6 3 11.4c0 2.7 1.3 5.1 3.4 6.7V22l3.1-1.7c.8.2 1.7.3 2.5.3 5.1 0 9-3.6 9-8.4C21 6.6 17.1 3 12 3z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M7 13l3.2-3.4L13 12l3.8-4" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  whatsapp: '<path d="M4 20l1.4-4.1A8 8 0 1112 20a8 8 0 01-4-1.1z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5" stroke="currentColor" stroke-width="1.6"/>',
  github: '<path d="M12 2a10 10 0 00-3.2 19.5c.5.1.7-.2.7-.5v-1.8c-2.8.6-3.4-1.3-3.4-1.3-.5-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.7.4-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-4.9 0-1.1.4-1.9 1-2.6-.1-.3-.4-1.4.1-2.8 0 0 .8-.3 2.7 1a9.4 9.4 0 015 0c1.9-1.3 2.7-1 2.7-1 .5 1.4.2 2.5.1 2.8.6.7 1 1.6 1 2.6 0 3.8-2.3 4.6-4.6 4.9.4.3.7.9.7 1.9v2.8c0 .3.2.6.7.5A10 10 0 0012 2z" fill="currentColor"/>',
  linkedin: '<rect x="3" y="3" width="18" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M7 10v7M7 7v.01M11 17v-4.5c0-1.4 1-2.5 2.3-2.5S15.5 11.1 15.5 12.5V17" stroke="currentColor" stroke-width="1.6"/>',
  facebook: '<path d="M15 4h-2a4 4 0 00-4 4v3H6v4h3v7h4v-7h3l1-4h-4V8a1 1 0 011-1h3z" fill="none" stroke="currentColor" stroke-width="1.6"/>',
};
