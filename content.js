/* ============================================================
   CONTENT — edit this file to change any text on the site.
   ============================================================ */

/* Each letter of the name and the word it expands into.
   `rest` is the part of the word after the letter.
   `line` is the short caption shown while that word expands. */
const NAME = [
  [ // RALPH
    { letter: "R", rest: "eliable",        line: "Software that keeps working long after launch day." },
    { letter: "A", rest: "utomation",      line: "AI and workflows that take repetitive work off your team." },
    { letter: "L", rest: "ogic",           line: "Clean architecture and code that scales." },
    { letter: "P", rest: "roducts",        line: "Real systems in production, not just mockups." },
    { letter: "H", rest: "uman-centered",  line: "Interfaces people actually enjoy using." },
  ],
  [ // ANTHONY
    { letter: "A", rest: "nalytical",      line: "I start with the problem, then pick the tools." },
    { letter: "N", rest: "imble",          line: "Fast iterations, quick feedback, steady progress." },
    { letter: "T", rest: "horough",        line: "Edge cases, testing, and the details others skip." },
    { letter: "H", rest: "ands-on",        line: "From planning and design to deployment and support." },
    { letter: "O", rest: "utcome-driven",  line: "Measured by what it does for your business." },
    { letter: "N", rest: "ever settles",   line: "Every release a little better than the last." },
    { letter: "Y", rest: "ours",           line: "Built around your business, not a template." },
  ],
];

const PROJECTS = [
  {
    index: "01",
    name: "Stock IT",
    kind: "Inventory & Sales Management",
    desc: "Inventory, POS, and warehouse platform for retail and distribution — barcode-driven stock control, purchase orders, supplier management, and multi-location reporting.",
    tech: ["React", "Firebase", "Node.js"],
    platforms: "Web · Android · iOS · Windows · macOS",
    link: "https://ras-inventory-sales.vercel.app/",
  },
  {
    index: "02",
    name: "Obsidian Ink",
    kind: "Tattoo Studio Booking & Management",
    desc: "Booking and studio management prototype with an AI chatbot for instant quotations, a public gallery, artist profiles, and an admin dashboard for daily operations.",
    tech: ["React", "Node.js", "PostgreSQL"],
    platforms: "Web · Mobile responsive",
    link: "https://obsidian-ink-studio-nine.vercel.app/",
  },
];

const CAPABILITIES = [
  { title: "Build",    items: ["Custom web applications", "Business management systems", "Inventory & POS systems", "Booking & reservation systems", "Mobile apps (iOS & Android)"] },
  { title: "Automate", items: ["AI chatbots & agents", "Business process automation", "API integrations", "Payment & platform webhooks"] },
  { title: "Ship",     items: ["UI/UX design", "Cloud deployment & CI/CD", "SEO & performance", "Maintenance & support"] },
];

const STACK = [
  "JavaScript","React", "Node.js", "PHP", "Laravel", "Python", "C#", ".NET", "SQL",
  "PostgreSQL", "Firebase", "Tailwind CSS", "Vite", "React Native", "WordPress", "Shopify",
  "Vercel", "Netlify", "GitHub Actions", "Figma", "Claude", "OpenAI",
];

const CONTACTS = [
  { label: "GitHub",    href: "https://github.com/RASegador" },
  { label: "LinkedIn",  href: "https://www.linkedin.com/in/ralph-anthony-segador-3bbbb4419/" },
  { label: "WhatsApp",  href: "https://wa.me/639941475924" },
  { label: "Messenger", href: "https://m.me/61591894373850" },
  { label: "Facebook",  href: "https://www.facebook.com/profile.php?id=61591894373850" },
];

const EMAIL = "ralph.segador03@gmail.com";
