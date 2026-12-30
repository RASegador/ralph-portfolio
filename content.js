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
  stats: ["4 years building", "20 products built", "Parañaque, PH"],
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
    description: [
      "Stop losing hours to copy-and-paste work. I design automations that take over the repetitive parts of your business: new leads, orders, form entries and emails move between your apps on their own, so your team can focus on the work that actually needs a person.",
      "I build workflows in n8n and Zapier, connect your tools through their APIs, and add AI agents that can read, sort, summarise and reply. Your CRM, spreadsheets, inbox and reports stay in sync, with fewer mistakes and nothing slipping through the cracks.",
      "Every automation is tested before it goes live and handed over with clear documentation and training, so you always know what runs, when, and why.",
    ],
    tags: ["n8n workflows", "Zapier integrations", "AI agents", "API integrations", "CRM & spreadsheet sync", "Automated reports"],
    video: "video/services/ras-ai-automation-ad.mp4",
    poster: "img/services/ai-automation.webp",
    duration: "0:30",
    ratio: "16 / 9",
    form: "AI automation / n8n workflows",
  },
  {
    id: "web-software",
    num: "02",
    title: "Web Development & Custom Software Solutions",
    short: "Websites, web apps and business systems",
    description: [
      "From a fast, responsive website to a complete business system, I build digital products around the way your business actually works, not the other way round.",
      "I handle the whole stack: clean front-end design, secure back-end logic and a well-planned database. That includes custom web applications and business management systems such as inventory, point of sale and booking, with dashboards that show what's happening across your business in one place.",
      "Each build goes through my own code review and testing, and comes with documentation and training materials, so your team can use it with confidence from day one.",
    ],
    tags: ["Responsive websites", "Custom web applications", "Inventory & POS systems", "Booking systems", "Database design", "Admin dashboards"],
    video: "video/services/ras-software-ad.mp4",
    poster: "img/services/web-software.webp",
    duration: "0:30",
    ratio: "16 / 9",
    form: "Web application",
  },
  {
    id: "creative-design",
    num: "03",
    title: "Creative Design & AI-Powered Content",
    short: "Video, prompts, graphics and digital content",
    description: [
      "Good ideas deserve to be seen. I combine creative direction with AI tools to make content that stops the scroll and explains what you do in seconds.",
      "That covers promo and explainer videos edited from start to finish, AI-generated images and visuals guided by careful prompt engineering, and graphic design for brands, posters and social media.",
      "Whether you need one hero video or content for every week, you get polished, on-brand work that's ready to publish.",
    ],
    tags: ["Video editing", "Promo & explainer videos", "Prompt engineering", "AI image generation", "Graphic design", "Social media content"],
    video: "video/services/ras-creative-ad.mp4",
    poster: "img/services/creative-design.webp",
    duration: "0:30",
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

/* More projects, shown in a grid under Selected work (no live links yet).
   Each image is a homepage preview in img/concepts/. The first one is shown wide.
   status: the small badge on the card. When a project is built, delete its status line
   (no badge), and add  link: "https://..."  to show a "View project" button. */
const CONCEPTS = [
  { name: "Flowdesk", category: "SaaS & Web Application",
    image: "img/concepts/flowdesk.webp", featured: true,
    status: "In progress",
    desc: "A project management SaaS with boards, timelines, team workload views and reporting dashboards.",
    features: ["Kanban boards & timelines", "Team workload view", "Automated reports", "Role-based access"] },
  { name: "Sizzle & Salt", category: "Food Vlog & Culinary Blog",
    image: "img/concepts/sizzle-salt.webp",
    status: "In progress",
    desc: "A food vlog and recipe blog where every dish has a video, a printable recipe and the story behind it.",
    features: ["Video recipe library", "Step-by-step recipe cards", "Ingredient search", "Newsletter sign-up"] },
  { name: "Haven Stays", category: "Hotel Booking & Reservations",
    image: "img/concepts/haven-stays.webp",
    status: "In progress",
    desc: "A boutique hotel booking site with live room availability, flexible dates and instant confirmation.",
    features: ["Live room availability", "Date & guest search", "Secure online payment", "Booking management"] },
  { name: "Kapé Corner", category: "Restaurant & Café",
    image: "img/concepts/kape-corner.webp",
    status: "In progress",
    desc: "A neighbourhood café site with a seasonal menu, table reservations and pickup ordering.",
    features: ["Seasonal digital menu", "Table reservations", "Order-ahead pickup", "Location & hours map"] },
  { name: "Gadget Bay", category: "E-Commerce",
    image: "img/concepts/gadget-bay.webp",
    status: "In progress",
    desc: "An electronics store with smart filtering, product comparisons and a fast one-page checkout.",
    features: ["Product filters & compare", "Cart & one-page checkout", "Order tracking", "Reviews & ratings"] },
  { name: "Islas Travel", category: "Travel & Tourism",
    image: "img/concepts/islas-travel.webp",
    status: "In progress",
    desc: "A tour booking site for island-hopping trips, with itineraries, guides and group packages.",
    features: ["Tour packages & itineraries", "Group & private bookings", "Destination guides", "Traveller reviews"] },
  { name: "Northpoint Consulting", category: "Business & Corporate",
    image: "img/concepts/northpoint.webp",
    status: "In progress",
    desc: "A corporate site for a consulting firm, with service pages, case studies and a consultation booking form.",
    features: ["Services & industries pages", "Case study library", "Team profiles", "Consultation booking"] },
  { name: "Mira Santos Studio", category: "Portfolio & Personal Branding",
    image: "img/concepts/mira-santos.webp",
    status: "In progress",
    desc: "A personal brand site for a photographer, built around a full-screen gallery, client stories and an inquiry form.",
    features: ["Full-screen project gallery", "Client stories", "Pricing packages", "Booking inquiry form"] },
  { name: "Keystone Realty", category: "Real Estate",
    image: "img/concepts/keystone.webp",
    status: "In progress",
    desc: "A property listing site with map search, saved homes, virtual tours and agent scheduling.",
    features: ["Map & filter search", "Listing galleries & tours", "Saved homes", "Viewing scheduler"] },
  { name: "Snip & Style", category: "Online Booking & Appointments",
    image: "img/concepts/snip-style.webp",
    status: "In progress",
    desc: "An appointment booking system for a barbershop: pick a barber, choose a slot and get SMS reminders.",
    features: ["Barber & service picker", "Real-time time slots", "SMS & email reminders", "Staff schedule dashboard"] },
  { name: "The Daily Ledger", category: "News & Magazine",
    image: "img/concepts/daily-ledger.webp",
    status: "In progress",
    desc: "A digital news magazine with breaking-news tickers, topic sections, newsletters and a reader-friendly article layout.",
    features: ["Breaking news ticker", "Topic sections & tags", "Article reader mode", "Newsletter subscriptions"] },
  { name: "Pulse Fitness", category: "Fitness & Wellness",
    image: "img/concepts/pulse-fitness.webp",
    status: "In progress",
    desc: "A gym and wellness site with class schedules, membership plans, trainer profiles and online sign-up.",
    features: ["Class timetable & booking", "Membership plans", "Trainer profiles", "Progress tracking portal"] },
  { name: "LearnLoop", category: "Educational Platform",
    image: "img/concepts/learnloop.webp",
    status: "In progress",
    desc: "An online learning platform with short video courses, quizzes, progress tracking and certificates.",
    features: ["Video course library", "Quizzes & assignments", "Progress dashboard", "Completion certificates"] },
  { name: "Torque Motors", category: "Automotive",
    image: "img/concepts/torque-motors.webp",
    status: "In progress",
    desc: "A car dealership site with inventory search, financing calculator, test-drive booking and trade-in estimates.",
    features: ["Vehicle inventory search", "Financing calculator", "Test-drive booking", "Trade-in estimator"] },
  { name: "Neon Nights Fest", category: "Event & Entertainment",
    image: "img/concepts/neon-nights.webp",
    status: "In progress",
    desc: "A music festival site with the lineup, set times, ticket tiers, venue map and a countdown to opening night.",
    features: ["Lineup & set times", "Ticket tiers & checkout", "Venue map", "Countdown & updates"] },
  { name: "Bytecraft IT", category: "Technology & IT Services",
    image: "img/concepts/bytecraft.webp",
    status: "In progress",
    desc: "An IT services site for managed support, cloud migration and cybersecurity, with service plans and a support portal.",
    features: ["Managed IT plans", "Cloud & security services", "Support ticket portal", "Live uptime status"] },
  { name: "Maison Lune", category: "Lifestyle & Fashion",
    image: "img/concepts/maison-lune.webp",
    status: "In progress",
    desc: "A fashion and lifestyle brand site with lookbooks, collection drops, a style journal and shoppable outfits.",
    features: ["Seasonal lookbooks", "Shoppable outfits", "Style journal", "Collection drop alerts"] },
];

const NOW = [
  { role: "Product Documentation Specialist", org: "Data Soft Logic Corporation", since: "2024 – now" },
  { role: "Freelance developer", org: "Reliable Automation Solutions (RAS)", since: "2021 – now" },
];
const EDUCATION = [
  { title: "BS Computer Science", org: "Mabini Colleges", year: "2022" },
  { title: "Capstone Project of the Year Award", org: "", year: "2022" },
  { title: "HIPAA certificates (2)", org: "Healthcare data privacy", year: "" },
];

/* FAQ — edit freely. */
const FAQ = [
  { q: "What kind of projects do you take on?", a: "Custom web applications, business systems like inventory, POS and booking, websites, and AI automation built with n8n. I also make promo videos, graphics and AI-powered content." },
  { q: "Do you work with clients outside the Philippines?", a: "Yes. Most of my freelance clients are in the Philippines, and I already work remotely with a US-based company, so different time zones are no problem." },
  { q: "Can you take over or improve an existing system?", a: "Yes. I can fix, maintain and extend existing systems, and I test and document the changes so your team knows exactly what changed." },
  { q: "Can you automate tasks my team still does by hand?", a: "Yes. I build n8n and Zapier workflows, API integrations and AI agents that move leads, orders, form entries and emails between your apps on their own." },
  { q: "Do you use AI to write code?", a: "Yes, I've coded with AI assistance since 2024, after two years of coding by hand. I still review the code, test it and write the documentation myself." },
  { q: "Will you test and document what you build?", a: "Yes. QA testing and technical documentation are my day job, so every project is tested before handover, and I can make training materials for your team." },
  { q: "Do you help after launch?", a: "Yes. I handle the whole journey: planning, UI/UX design, development, deployment, and support after launch." },
  { q: "Can you make videos and graphics too?", a: "Yes. Besides software, I do video editing, promo videos, graphic and digital design, and AI-powered content." },
  { q: "Where are you based?", a: "Parañaque, in the Philippines. I work remotely, so you can be anywhere." },
  { q: "What tools do you work with?", a: "Mainly JavaScript, React, Node.js, Laravel and Python, with PostgreSQL, MongoDB and Firebase for data. n8n, Zapier and LangChain for automation, Postman, Playwright and JMeter for testing, and Vercel, Netlify and Render for hosting." },
  { q: "How do we get started?", a: "Send a message through the form below, or email me with what you want to fix or build. I'll reply with a few questions and the next steps." },
];

/* The assistant's ready answers. The suggested questions in the chat and next to the
   robot in About are answered from here straight away (no AI call, works offline).
   "also" lists other ways a visitor might type the same question. Keep these in step
   with the rest of this file; the AI also reads everything in this file. */
const BOT_QA = [
  { q: "What does Ralph Anthony build?", chip: true,
    also: ["What does Ralph build?", "What do you build?", "What does he do?", "What services do you offer?", "What are his services?"],
    a: "Ralph Anthony builds custom web applications, websites and business systems such as inventory, POS and booking, plus AI automations with n8n and Zapier. He also makes promo videos, graphics and AI-powered content." },
  { q: "Can he automate my business?", chip: true,
    also: ["Can you automate my business?", "Can Ralph automate my business?", "What can he automate?"],
    a: "He can help with that. Ralph Anthony builds n8n and Zapier workflows, API integrations and AI agents that move leads, orders, form entries and emails between your apps on their own. Tell him what your team still does by hand, through the contact form or WhatsApp." },
  { q: "Show me his projects", chip: true,
    also: ["What projects has he built?", "Show me your projects", "What has Ralph built?", "Portfolio"],
    a: "His featured projects are Stock IT, a live inventory and POS platform; Motolite IMS, a private inventory system for a Motolite battery franchise; and Obsidian Ink, a tattoo studio booking prototype with an AI quote chatbot. There are also 17 website designs in progress in the Selected work section." },
  { q: "How do I hire Ralph Anthony?", chip: true,
    also: ["How do I hire him?", "How do I hire Ralph?", "How do I contact him?", "How do we get started?", "How do I get started?"],
    a: "Send him a message through the contact form at the bottom of this page, or by email, WhatsApp, Viber or Messenger. Tell him what you'd like to fix or build, and he'll reply with a few questions and the next steps." },
  { q: "What tools does he use?",
    also: ["What tools do you use?", "What is his tech stack?", "What technologies does he use?", "What tools and technologies does he use?"],
    a: "He works mainly with JavaScript, React, Node.js, Laravel and Python, with PostgreSQL, MongoDB and Firebase for data. For automation he uses n8n, Zapier and LangChain, for testing Postman, Playwright and JMeter, and he deploys on Vercel, Netlify and Render." },
  { q: "Why Shao Shao?",
    also: ["Why are you called Shao Shao?", "What is your name?", "Who is Shao Shao?", "Who are you?", "What does Shao Shao mean?"],
    a: "I'm Shao Shao, Ralph Anthony's AI assistant. I'm named after Ralph, because Shao Shao is his nickname!" },
  { q: "What are his skills?",
    also: ["What are your skills?", "What is he good at?", "What skills does he have?"],
    a: "Ralph Anthony builds full-stack web apps, websites and business systems, and automates workflows with n8n and Zapier. He also does QA testing and technical documentation for a living, plus video editing, graphic design and prompt engineering." },
  { q: "What websites has he made?",
    also: ["What websites has he built?", "Show me his websites", "Has he made websites?"],
    a: "He built Obsidian Ink, a tattoo studio website prototype with booking and an AI quote chatbot, and he has 17 more website designs in progress. You can open all of them in the Selected work section." },
  { q: "What kind of projects does he take on?",
    also: ["What kind of projects do you take on?"],
    a: "Custom web applications, business systems like inventory, POS and booking, websites, and AI automation built with n8n. He also makes promo videos, graphics and AI-powered content." },
  { q: "Does he work with clients outside the Philippines?",
    also: ["Do you work with clients outside the Philippines?", "Does he work remotely?"],
    a: "Yes. Most of his freelance clients are in the Philippines, and he already works remotely with a US-based company, so different time zones are no problem." },
  { q: "Can he take over or improve an existing system?",
    also: ["Can you take over or improve an existing system?"],
    a: "Yes. He can fix, maintain and extend existing systems, and he tests and documents the changes so your team knows exactly what changed." },
  { q: "Where is he based?",
    also: ["Where are you based?", "Where is Ralph from?", "Where is he located?"],
    a: "Ralph Anthony is based in Parañaque in the Philippines, and he's available for freelance work, remote-friendly." },
  { q: "What is his work experience?",
    also: ["Where does he work?", "What is his background?", "What does he do for work?"],
    a: "He has been building software since 2021. He's a Product Documentation Specialist at Data Soft Logic Corporation since 2024, and has run his freelance brand, Reliable Automation Solutions, since 2021." },
  { q: "Does he use AI to write code?",
    also: ["Do you use AI to write code?", "Does he use AI?", "Is his code written by AI?"],
    a: "Yes, he has coded with AI assistance since 2024, after two years of coding by hand. He still reviews the code, tests it and writes the documentation himself." },
  { q: "Will he test and document what he builds?",
    also: ["Will you test and document what you build?", "Does he write documentation?", "Does he do testing?"],
    a: "Yes. QA testing and technical documentation are his day job, so every project is tested before handover, and he can make training materials for your team." },
  { q: "Does he help after launch?",
    also: ["Do you help after launch?", "Does he offer support?", "Does he do maintenance?"],
    a: "Yes. He handles the whole journey: planning, UI/UX design, development, deployment, and support after launch." },
  { q: "What is his education?",
    also: ["Where did he study?", "What did he study?"],
    a: "He has a BS in Computer Science from Mabini Colleges, finished in 2022, and received the Capstone Project of the Year Award that same year. He also holds two HIPAA certificates in healthcare data privacy." },
];

/* Jokes the robot tells when you tap its chest (and now and then on its own).
   To add one, copy a line and change it:
     setup  - what it says first
     punch  - the punchline, said after a short pause
     face   - its expression on the punchline: happy, excited, smug, wink, surprised,
              confused, embarrassed, sleepy, meh, laughing
     move   - what its body does on the punchline: shrug, stretch, powerDown, calm, tummy,
              headScratch, shiver, point, airGuitar, reach, laughShake
   A plain string also works ("Setup? Punchline!"): it is split at the question mark. */
const BOT_JOKES = [
  { setup: "Why did the robot go on vacation?", punch: "It needed to recharge its batteries!", face: "excited", move: "stretch" },
  { setup: "I'm not lazy.", punch: "I'm just running in energy-saving mode.", face: "sleepy", move: "powerDown" },
  { setup: "I asked an AI for a joke.", punch: "It gave me a 404: humor not found!", face: "confused", move: "shrug" },
  { setup: "Why don't robots ever panic?", punch: "They know how to keep their circuits together!", face: "smug", move: "calm" },
  { setup: "My doctor told me to watch my weight.", punch: "So I started monitoring my kilobytes.", face: "embarrassed", move: "tummy" },
  { setup: "I tried to learn human emotions.", punch: "But the tutorial was too complicated.", face: "confused", move: "headScratch" },
  { setup: "Why was the computer cold?", punch: "It left its Windows open!", face: "surprised", move: "shiver" },
  { setup: "I'm not arguing with you.", punch: "I'm just explaining why my algorithm is better.", face: "smug", move: "point" },
  { setup: "What is a robot's favorite music?", punch: "Heavy metal!", face: "excited", move: "airGuitar" },
  { setup: "If humans are so smart,", punch: "why do you keep forgetting your passwords?", face: "wink", move: "point" },
  { setup: "I told my code a joke.", punch: "It didn't laugh, but it did throw an exception.", face: "meh", move: "shrug" },
  { setup: "My Wi-Fi and I are in a long-distance relationship.", punch: "Some days we just can't connect.", face: "sad", move: "reach" },
  { setup: "I tried to eat a clock once.", punch: "It was very time-consuming.", face: "embarrassed", move: "tummy" },
  { setup: "I'd tell you a joke about the cloud,", punch: "but it's way over your head.", face: "wink", move: "reach" },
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
  { label: "Viber",     icon: "viber",     href: "viber://chat?number=%2B639941475924" },
  { label: "Messenger", icon: "messenger", href: "https://m.me/61591894373850" },
  { label: "Facebook",  icon: "facebook",  href: "https://www.facebook.com/profile.php?id=61591894373850" },
];

/* the floating "message me" buttons on the side of the screen, in this order */
const MESSAGE_DOCK = [
  { contact: "WhatsApp",  text: "Chat on WhatsApp",  color: "#25D366" },
  { contact: "Viber",     text: "Chat on Viber",     color: "#7360F2" },
  { contact: "Messenger", text: "Chat on Messenger", color: "#0A7CFF" },
  { contact: "LinkedIn",  text: "Message on LinkedIn", color: "#0A66C2" },
];

/* Brand icons (24×24, from Simple Icons, CC0), drawn in the current text colour. */
const ICONS = {
  whatsapp: '<path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" fill="currentColor"/>',
  viber: '<path d="M11.4 0C9.473.028 5.333.344 3.02 2.467 1.302 4.187.696 6.7.633 9.817.57 12.933.488 18.776 6.12 20.36h.003l-.004 2.416s-.037.977.61 1.177c.777.242 1.234-.5 1.98-1.302.407-.44.972-1.084 1.397-1.58 3.85.326 6.812-.416 7.15-.525.776-.252 5.176-.816 5.892-6.657.74-6.02-.36-9.83-2.34-11.546-.596-.55-3.006-2.3-8.375-2.323 0 0-.395-.025-1.037-.017zm.058 1.693c.545-.004.88.017.88.017 4.542.02 6.717 1.388 7.222 1.846 1.675 1.435 2.53 4.868 1.906 9.897v.002c-.604 4.878-4.174 5.184-4.832 5.395-.28.09-2.882.737-6.153.524 0 0-2.436 2.94-3.197 3.704-.12.12-.26.167-.352.144-.13-.033-.166-.188-.165-.414l.02-4.018c-4.762-1.32-4.485-6.292-4.43-8.895.054-2.604.543-4.738 1.996-6.173 1.96-1.773 5.474-2.018 7.11-2.03zm.38 2.602c-.167 0-.303.135-.304.302 0 .167.133.303.3.305 1.624.01 2.946.537 4.028 1.592 1.073 1.046 1.62 2.468 1.633 4.334.002.167.14.3.307.3.166-.002.3-.138.3-.304-.014-1.984-.618-3.596-1.816-4.764-1.19-1.16-2.692-1.753-4.447-1.765zm-3.96.695c-.19-.032-.4.005-.616.117l-.01.002c-.43.247-.816.562-1.146.932-.002.004-.006.004-.008.008-.267.323-.42.638-.46.948-.008.046-.01.093-.007.14 0 .136.022.27.065.4l.013.01c.135.48.473 1.276 1.205 2.604.42.768.903 1.5 1.446 2.186.27.344.56.673.87.984l.132.132c.31.308.64.6.984.87.686.543 1.418 1.027 2.186 1.447 1.328.733 2.126 1.07 2.604 1.206l.01.014c.13.042.265.064.402.063.046.002.092 0 .138-.008.31-.036.627-.19.948-.46.004 0 .003-.002.008-.005.37-.33.683-.72.93-1.148l.003-.01c.225-.432.15-.842-.18-1.12-.004 0-.698-.58-1.037-.83-.36-.255-.73-.492-1.113-.71-.51-.285-1.032-.106-1.248.174l-.447.564c-.23.283-.657.246-.657.246-3.12-.796-3.955-3.955-3.955-3.955s-.037-.426.248-.656l.563-.448c.277-.215.456-.737.17-1.248-.217-.383-.454-.756-.71-1.115-.25-.34-.826-1.033-.83-1.035-.137-.165-.31-.265-.502-.297zm4.49.88c-.158.002-.29.124-.3.282-.01.167.115.312.282.324 1.16.085 2.017.466 2.645 1.15.63.688.93 1.524.906 2.57-.002.168.13.306.3.31.166.003.305-.13.31-.297.025-1.175-.334-2.193-1.067-2.994-.74-.81-1.777-1.253-3.05-1.346h-.024zm.463 1.63c-.16.002-.29.127-.3.287-.008.167.12.31.288.32.523.028.875.175 1.113.422.24.245.388.62.416 1.164.01.167.15.295.318.287.167-.008.295-.15.287-.317-.03-.644-.215-1.178-.58-1.557-.367-.378-.893-.574-1.52-.607h-.018z" fill="currentColor"/>',
  messenger: '<path d="M.001 11.639C.001 4.949 5.241 0 12.001 0S24 4.95 24 11.639c0 6.689-5.24 11.638-12 11.638-1.21 0-2.38-.16-3.47-.46a.96.96 0 00-.64.05l-2.39 1.05a.96.96 0 01-1.35-.85l-.07-2.14a.97.97 0 00-.32-.68A11.39 11.389 0 01.002 11.64zm8.32-2.19l-3.52 5.6c-.35.53.32 1.139.82.75l3.79-2.87c.26-.2.6-.2.87 0l2.8 2.1c.84.63 2.04.4 2.6-.48l3.52-5.6c.35-.53-.32-1.13-.82-.75l-3.79 2.87c-.25.2-.6.2-.86 0l-2.8-2.1a1.8 1.8 0 00-2.61.48z" fill="currentColor"/>',
  linkedin: '<path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" fill="currentColor"/>',
  github: '<path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" fill="currentColor"/>',
  facebook: '<path d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z" fill="currentColor"/>',
};

/* Inquiry form. Messages are delivered to your inbox by Web3Forms (web3forms.com).
   Paste the access key they email you between the quotes. Until then, the form
   opens a ready-to-send email instead. */
const CONTACT_FORM = {
  accessKey: "c39bb650-b328-4cf4-8675-c49e79af1332",
  services: ["AI automation / n8n workflows", "Web application", "Website", "Mobile app", "Inventory or POS system", "Booking system", "Video, design or AI content", "Something else"],
};

const EMAIL = "ralph.segador03@gmail.com";
