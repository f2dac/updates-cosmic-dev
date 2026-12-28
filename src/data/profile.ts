export type SectorId =
  | "core"
  | "aurora"
  | "projects"
  | "security"
  | "opensource"
  | "armory"
  | "career";

export interface Certificate {
  id: string;
  title: string;
  issuer: string;
  completedDate: string;
  trainingHours: number;
  verifyUrl: string;
  pdfUrl: string;
  imageUrl: string;
  uuid: string;
  category: string;
  badgeLabel: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  tagline: string;
  description: string;
  stack: string[];
  category: "Product" | "AI Gateway" | "Open Source" | "Architecture" | "Game";
  highlight: string;
  repoUrl?: string;
  org?: string;
}

export interface ExperienceItem {
  id: string;
  company: string;
  shortName: string;
  role: string;
  period: string;
  duration: string;
  location: string;
  industry: string;
  isCurrent?: boolean;
  logo?: string;
  wideLogo?: string;
  summary: string;
  highlights: string[];
}

export interface TechCategory {
  id: string;
  title: string;
  accent: string;
  items: string[];
}

export interface IndustryCluster {
  name: string;
  accent: string;
  orgs: string[];
}

export interface CosmicBody {
  id: SectorId;
  label: string;
  shortLabel: string;
  subtitle: string;
  color: string;
  emissive: string;
  accentHex: string;
  orbitRadius: number;
  orbitAngle: number;
  orbitSpeed: number;
  size: number;
  tilt: number;
  yOffset: number;
  hasRing?: boolean;
  ringColor?: string;
  chapterIndex: number;
  chapterTag: string;
  headline: string;
  storyCopy: string;
  metricBadge: string;
  align: "left" | "right" | "center";
  cameraOffset: [number, number, number];
  bossName?: string;
  bossTitle?: string;
  bossColor?: string;
  bossAccent?: string;
  bossPattern?: "helios" | "monolith" | "leviathan" | "sentinel" | "vortex" | "titan" | "chronos";
}

export const PROFILE = {
  name: "Pirapat Thananopparit",
  brand: "THECOSMIC.DEV",
  role: "AI Transformation Manager",
  company: "Aurora Design Public Company Limited",
  division: "CEO Office | AI Transformation",
  location: "Amphoe Thanyaburi, Pathum Thani, Thailand",
  address: "7 Soi Rangsit-Pathumthani 14, Soi 10 Prachathipat, Thanyaburi, Pathum Thani 12130",
  email: "flow2dacode@gmail.com",
  phone: "(+66) 63-516-1711",
  phoneHref: "tel:+66635161711",
  linkedin: "https://www.linkedin.com/in/kushmane",
  linkedinDisplay: "linkedin.com/in/kushmane",
  github: "https://github.com/f2dac",
  githubDisplay: "github.com/f2dac",
  portfolio: "https://thecosmic.dev",
  oldPortfolio: "https://thecosmic-developer.vercel.app/",
  portrait: "./assets/pirapat-portrait.png",
  auroraLogoWide: "./assets/aurora-logo-wide.webp",
  auroraLogoCircle: "./assets/aurora-logo-circle.png",
  heroHeadline: "From enterprise foundations to agentic AI.",
  heroSubheadline:
    "AI Transformation Manager at Aurora Design PCL's CEO Office. 16+ years architecting enterprise systems, modernizing legacy platforms, and deploying secure, governed AI workflows across Thailand.",
  summary:
    "AI Transformation Manager at Aurora Design PCL (CEO Office | AI Transformation) with 16+ years of software and system analysis, 9+ years of web engineering, and 7+ years of full-stack legacy modernization. Formerly Full Stack Lead at A.I. Machine Co., Ltd. and CTO/CAIO at Innovation Link leading 10+ engineers on hospital-scale Agentic ERP. Deep specialization in Agentic AI Security (MITRE ATLAS, OWASP LLM Top 10, 6 verified AISEC University credentials), MCP, RAG, Thai OCR, local LLM/GPU sizing, and production end-to-end delivery.",
  metrics: [
    { value: "16+", label: "Years Software & System Analysis" },
    { value: "9+", label: "Years Web Engineering" },
    { value: "7+", label: "Years Legacy Modernization" },
    { value: "6", label: "Verified AISEC Credentials" },
  ],
  topSkills: [
    "Agentic AI Security",
    "MITRE ATLAS",
    "OWASP LLM Top 10",
  ],
  coreTraits: [
    "AI-driven productivity",
    "Analytical architect",
    "Collaborative leader",
    "Lifelong learner",
  ],
  education: {
    institution: "King Mongkut's Institute of Technology Ladkrabang (KMITL)",
    degree: "Bachelor of Science (B.Sc.), Information Technology",
    period: "May 2006 – May 2010",
    summaryNote: "Summary lists Class of 2011 · Transcript period May 2006 – May 2010",
  },
  music: {
    title: "River Rhyme (2015–2016)",
    role: "Music Producer & Lyricist",
    description:
      "Beyond enterprise code and AI architecture, Pirapat produced music and wrote lyrics for River Rhyme (2015–2016), bringing storytelling rhythm, audio direction, and creative synthesis into GenAI video/audio production and YouTube content factory pipelines.",
  },
} as const;

export const AISEC_CERTIFICATES: Certificate[] = [
  {
    id: "llm-sec",
    title: "LLM Security Fundamentals",
    issuer: "AISEC University · Dan Barahona",
    completedDate: "December 25, 2026",
    trainingHours: 2,
    verifyUrl: "https://aisec.university/verify/304089c8-10b2-4fb4-a316-b01468a63d77",
    pdfUrl: "./assets/cert-llm-security-fundamentals.pdf",
    imageUrl: "./assets/cert-llm-security-fundamentals.jpg",
    uuid: "304089c8-10b2-4fb4-a316-b01468a63d77",
    category: "LLM Security",
    badgeLabel: "LLM SEC",
  },
  {
    id: "agentic-emp",
    title: "Managing Your Agentic Employees",
    issuer: "AISEC University · Dan Barahona",
    completedDate: "December 25, 2026",
    trainingHours: 2,
    verifyUrl: "https://aisec.university/verify/98ff0fb0-aa3c-4a98-8fa9-73d38c9c7001",
    pdfUrl: "./assets/cert-managing-agentic-employees.pdf",
    imageUrl: "./assets/cert-managing-agentic-employees.jpg",
    uuid: "98ff0fb0-aa3c-4a98-8fa9-73d38c9c7001",
    category: "Agentic Governance",
    badgeLabel: "AGENTIC",
  },
  {
    id: "zero-touch-api",
    title: "Zero Touch API Governance",
    issuer: "AISEC University · Dan Barahona",
    completedDate: "December 25, 2026",
    trainingHours: 1,
    verifyUrl: "https://aisec.university/verify/b3edfd7f-3bc2-4291-926c-fc5850126037",
    pdfUrl: "./assets/cert-zero-touch-api-governance.pdf",
    imageUrl: "./assets/cert-zero-touch-api-governance.jpg",
    uuid: "b3edfd7f-3bc2-4291-926c-fc5850126037",
    category: "API Governance",
    badgeLabel: "API GOV",
  },
  {
    id: "mcp-sec",
    title: "MCP Security Fundamentals",
    issuer: "AISEC University · Dan Barahona",
    completedDate: "December 24, 2026",
    trainingHours: 2,
    verifyUrl: "https://aisec.university/verify/15d439ee-9c74-46d3-8f9c-a16e2620bf2f",
    pdfUrl: "./assets/cert-mcp-security-fundamentals.pdf",
    imageUrl: "./assets/cert-mcp-security-fundamentals.jpg",
    uuid: "15d439ee-9c74-46d3-8f9c-a16e2620bf2f",
    category: "Protocol Security",
    badgeLabel: "MCP SEC",
  },
  {
    id: "ai-sec-everyone",
    title: "AI Security for Everyone",
    issuer: "AISEC University · Dan Barahona",
    completedDate: "December 24, 2026",
    trainingHours: 1.5,
    verifyUrl: "https://aisec.university/verify/26fd195f-9a4b-4aa6-bc20-8dbd8c68f003",
    pdfUrl: "./assets/cert-ai-security-for-everyone.pdf",
    imageUrl: "./assets/cert-ai-security-for-everyone.jpg",
    uuid: "26fd195f-9a4b-4aa6-bc20-8dbd8c68f003",
    category: "AI Literacy",
    badgeLabel: "AI SEC",
  },
  {
    id: "intro-ai-sec",
    title: "Introduction to AI Security",
    issuer: "AISEC University · Dan Barahona",
    completedDate: "December 23, 2026",
    trainingHours: 2,
    verifyUrl: "https://aisec.university/verify/ad217721-92f7-4b8f-b76a-836b9807e32b",
    pdfUrl: "./assets/cert-introduction-to-ai-security.pdf",
    imageUrl: "./assets/cert-introduction-to-ai-security.jpg",
    uuid: "ad217721-92f7-4b8f-b76a-836b9807e32b",
    category: "Foundations",
    badgeLabel: "INTRO SEC",
  },
];

export const TOTAL_AISEC_HOURS = AISEC_CERTIFICATES.reduce(
  (sum, c) => sum + c.trainingHours,
  0
);

export const ADDITIONAL_CERTIFICATIONS = [
  {
    title: "Critical Thinking and Problem Solving",
    category: "Leadership & Analysis",
  },
  {
    title: "Cybersecurity Series",
    category: "Security",
  },
  {
    title: "Ethereum Smart Contract Programming 201",
    category: "Web3 & Blockchain",
  },
];

export const FLAGSHIP_PROJECTS: ProjectItem[] = [
  {
    id: "palert",
    title: "pALERT",
    tagline: "Real-Time Seismic EEW Console",
    description:
      "Early Earthquake Warning (EEW) operations console ingesting live feeds from TMD, EMSC, and USGS. Performs automated Supabase upserts, computes station health indices, and delivers structured post-event assessment workflows.",
    stack: ["Next.js", "TypeScript", "Supabase", "TMD / EMSC / USGS API", "Real-Time Ingest"],
    category: "Product",
    highlight: "Multi-agency live telemetry",
    org: "A.I. Machine Co., Ltd.",
  },
  {
    id: "sage",
    title: "SAGE",
    tagline: "Rust/WASM AI Architecture Studio",
    description:
      "High-performance AI architecture studio compiled to Rust/WebAssembly with Leptos. Powered by Cloudflare Workers, Supabase, and Stripe with multi-modal model picking, credit metering, and Bring-Your-Own-Key (BYOK) support.",
    stack: ["Rust", "WASM", "Leptos", "Cloudflare Workers", "Supabase", "Stripe"],
    category: "Architecture",
    highlight: "Edge Rust/WASM + BYOK metering",
    org: "A.I. Machine Co., Ltd.",
  },
  {
    id: "baeng-ngan",
    title: "Baeng Ngan",
    tagline: "Manga-Style Team Delegation Game",
    description:
      "Cross-platform web-based game inspired by Japanese Manga aesthetics. Evaluates working styles via interactive 2D questionnaire gameplay and generates analytical reports that match and delegate tasks to the best-fit team members.",
    stack: ["React", "Next.js", "TypeScript", "2D Game UX", "Analytics Reports"],
    category: "Game",
    highlight: "Gamified workforce matching",
    org: "A.I. Machine Co., Ltd.",
  },
  {
    id: "ulgs",
    title: "ULGS / TMAP / llmgw-bench",
    tagline: "LLM Gateway & Benchmarking Suite",
    description:
      "Unified LLM Gateway Service featuring cross-provider token aggregation, routing telemetry, and systematic latency/throughput benchmarking for enterprise AI deployments.",
    stack: ["LLM Gateway", "TypeScript", "Benchmarking", "Token Aggregation", "Open Source"],
    category: "AI Gateway",
    highlight: "Unified multi-provider routing",
    repoUrl: "https://github.com/f2dac/ulgs-app",
    org: "Open Source · github.com/f2dac",
  },
  {
    id: "goat-hrs",
    title: "GOAT-HRS & PMO/LAR",
    tagline: "Enterprise System Architecture",
    description:
      "System architecture ownership spanning human resource platforms (GOAT-HRS) and project management / governance workflows (PMO/LAR), designed for scalability, auditability, and seamless legacy integration.",
    stack: ["System Architecture", "PostgreSQL", "REST / GraphQL", "RBAC", "Full SDLC"],
    category: "Architecture",
    highlight: "Enterprise blueprints & governance",
    org: "A.I. Machine Co., Ltd.",
  },
];

export const OPENSOURCE_PROJECTS: ProjectItem[] = [
  {
    id: "bagidea",
    title: "BAGIDEA Office",
    tagline: "6 Merged PRs · Local-Model Reliability",
    description:
      "Core open-source contributor with 6 merged pull requests strengthening local-model reliability across 587 automated tests. Delivered an Anthropic→OpenAI compatibility proxy, tool-call observability, ZIP export/import, Dev Mode, and upstream sync.",
    stack: ["Anthropic→OpenAI Proxy", "587 Tests", "Tool-Call Observability", "ZIP Export/Import", "Dev Mode"],
    category: "Open Source",
    highlight: "6 merged PRs · 587 passing tests",
    repoUrl: "https://github.com/f2dac",
  },
  {
    id: "ulgs-oss",
    title: "ULGS App (f2dac/ulgs-app)",
    tagline: "Open-Source LLM Gateway",
    description:
      "Public repository powering unified LLM gateway routing, usage aggregation, and provider benchmarking workflows for teams operating multi-model stacks.",
    stack: ["TypeScript", "LLM Gateway", "OpenAI/Claude/Gemini", "Telemetry"],
    category: "Open Source",
    highlight: "github.com/f2dac/ulgs-app",
    repoUrl: "https://github.com/f2dac/ulgs-app",
  },
  {
    id: "itms",
    title: "ITMS (Apache-2.0)",
    tagline: "Issue Ticket Management System",
    description:
      "Open-source enterprise issue and ticket management platform released under the Apache-2.0 license by AiMachine-Software for transparent team operations and client SLA tracking.",
    stack: ["Next.js", "PostgreSQL", "REST API", "Apache-2.0"],
    category: "Open Source",
    highlight: "Apache-2.0 licensed",
    repoUrl: "https://github.com/AiMachine-Software/Issue-ticket-management-system",
  },
];

export const EXPERIENCE_TIMELINE: ExperienceItem[] = [
  {
    id: "aurora",
    company: "Aurora Design Public Company Limited",
    shortName: "Aurora Design PCL",
    role: "AI Transformation Manager",
    period: "December 2026 – Present",
    duration: "Current",
    location: "Bang Na, Bangkok, Thailand",
    industry: "Executive / AI Transformation",
    isCurrent: true,
    logo: "./assets/aurora-logo-circle.png",
    wideLogo: "./assets/aurora-logo-wide.webp",
    summary:
      "Leading enterprise AI transformation directly within the CEO Office—translating executive vision into governed roadmaps, n8n/agentic automations, measurable KPIs, and company-wide AI adoption.",
    highlights: [
      "CEO Vision Translation & KPI Alignment: Convert executive vision into prioritized AI roadmaps with regular governance cadences.",
      "Strategic Value Tracking & Direction Control: Build and monitor KPI dashboards tracking time, cost, and efficiency ROI.",
      "AI Governance & Adoption (Course Instructor): Design and teach training courses covering responsible AI use, guardrails, and risk controls.",
      "Adoption Enablement & Coaching: Upskill employees across departments, address resistance, and measure real workflow adoption.",
      "Process Analysis & Automation: Map 'As-Is' vs 'To-Be' workflows and build n8n + ChatGPT + Gemini automations integrated with Google Workspace, Forms, and Email.",
      "Documentation & Standardization: Author SOPs, workflow diagrams, and standardized templates for high data accuracy.",
    ],
  },
  {
    id: "ai-machine",
    company: "A.I. Machine Co., Ltd.",
    shortName: "A.I. Machine",
    role: "Full Stack Lead",
    period: "November 2026 – December 2026",
    duration: "2 months",
    location: "Thanyaburi, Pathum Thani, Thailand",
    industry: "AI Product & Delivery",
    summary:
      "Developer/Tech Lead & Business Analyst owning client-facing systems end-to-end: schema, API, UI, specs, use cases, quotations, UAT, and production go-live while mentoring junior developers and interns.",
    highlights: [
      "Owned Next.js / React / TypeScript / PostgreSQL stacks from empty repository through production observability and migrations.",
      "Integrated payment gateways, SSO/identity providers, and third-party line-of-business platforms.",
      "Led technical meetings alongside BAs, ran client UAT evidence loops, and delivered Baeng Ngan, pALERT, SAGE, and ULGS.",
    ],
  },
  {
    id: "oscar",
    company: "Oscar Entertainment Thailand Co., Ltd.",
    shortName: "Oscar Entertainment",
    role: "Generative AI & Automation Manager",
    period: "September 2026 – October 2026",
    duration: "2 months",
    location: "Rangsit, Pathum Thani, Thailand",
    industry: "Media & GenAI Production",
    summary:
      "Directed AI video production pipelines and MCP/API workflow automation for music video covers, advertisements, and short-form media reporting directly to the General Manager.",
    highlights: [
      "Executed Character Consistency, Face Swap, Lip Sync, shot-list planning, and storyboard engineering.",
      "Engineered MCP/API-connected prompt pipelines with cost/credit telemetry and efficiency reporting.",
      "Maintained structured asset archives, workflow manuals, and prompt documentation across deadlines.",
    ],
  },
  {
    id: "dodream",
    company: "DODREAM",
    shortName: "DODREAM",
    role: "AI Workflow Planner & Automation Manager",
    period: "June 2026 – July 2026",
    duration: "2 months",
    location: "Bangkok, Thailand",
    industry: "Content Factory & Automation",
    summary:
      "Designed end-to-end Agentic AI and low-code/no-code content factories covering Korean–Thai translation, multi-channel SNS distribution, and analytics dashboards.",
    highlights: [
      "Analyzed legacy content workflows and deployed AI automation pipelines eliminating repetitive manual publishing.",
      "Built automated Korean–Thai translation tools and multi-channel SNS distribution dashboards.",
      "Operated AI Agents and SaaS integrations to scale content output and team strategy focus.",
    ],
  },
  {
    id: "innovation-link",
    company: "INNOVATION LINK",
    shortName: "Innovation Link",
    role: "Chief Technology & AI Officer",
    period: "May 2026",
    duration: "1 month",
    location: "Sathon, Bangkok, Thailand",
    industry: "Healthcare AI / Executive",
    summary:
      "Led a cross-functional engineering organization of 10+ professionals (Full-Stack, AI, Frontend/Backend, QA Automation) to architect a hospital-scale Agentic ERP Platform for Thailand's healthcare sector.",
    highlights: [
      "Transformed a rapid Lovable vibe-coding MVP into a secure, compliant, production-ready enterprise ERP architecture.",
      "Collaborated with INET to design high-availability enterprise cloud infrastructure with DevSecOps standards.",
      "Defined technology strategy, AI architecture, engineering standards, and product roadmap.",
    ],
  },
  {
    id: "egat",
    company: "Electricity Generating Authority of Thailand",
    shortName: "EGAT",
    role: "System Analyst Programmer (Contract)",
    period: "February 2026 – May 2026",
    duration: "4 months",
    location: "Thailand",
    industry: "Energy / Enterprise",
    summary:
      "Senior System Analyst (Fullstack) for the EGAT Business Partner Portal System connecting Thailand's energy partner ecosystem.",
    highlights: [
      "Designed Full-Stack solutions, API Architecture, and Interface In/Out data connectivity across enterprise systems.",
      "Mentored developers, led emergency response engineering for urgent tasks, and ensured EGAT scalability standards.",
    ],
  },
  {
    id: "set",
    company: "The Stock Exchange of Thailand",
    shortName: "SET",
    role: "Developer (Contracts)",
    period: "September 2025 – February 2026",
    duration: "6 months",
    location: "Din Daeng, Bangkok, Thailand",
    industry: "Finance & Securities",
    summary:
      "Led the design, development, and implementation of new SET systems replacing legacy capital-market platforms.",
    highlights: [
      "Built Windows applications, background services, and REST APIs meeting strict financial regulatory requirements.",
      "Produced technical specifications, unit/integration verification plans, security patches, and code reviews.",
    ],
  },
  {
    id: "scb",
    company: "SCB – Siam Commercial Bank",
    shortName: "SCB",
    role: "System Analyst (WPF)",
    period: "April 2024 – November 2024",
    duration: "8 months",
    location: "Bangkok, Thailand",
    industry: "Banking & Finance",
    summary:
      "Enterprise System Analyst responsible for application blueprinting, IT Solution Committee proposals, and architectural governance.",
    highlights: [
      "Defined conceptual designs aligned with enterprise architecture governance and impact/root-cause analyses.",
      "Collaborated with developers and DevOps; coached and supervised project delivery teams.",
    ],
  },
  {
    id: "onyx",
    company: "ONYX Hospitality Group",
    shortName: "ONYX Hospitality",
    role: "Assistant Manager, Web Programming (E-Commerce & Distribution)",
    period: "September 2022 – April 2024",
    duration: "1 year 8 months",
    location: "Ratchathewi, Bangkok, Thailand",
    industry: "Hospitality & E-Commerce",
    summary:
      "Managed corporate web platforms across SiteCore CMS, WordPress, and ASP.NET MVC with global booking and payment integrations.",
    highlights: [
      "Integrated Sabre Booking Engine, Google/Facebook APIs, Loyalty Portal, OKKAMI App, and payment gateways.",
      "Led SEO, XML sitemap, deployment verification, technical documentation, and Digital/CRM team trainings.",
    ],
  },
  {
    id: "gembit",
    company: "Gembit Co., Ltd.",
    shortName: "Gembit",
    role: "Full Stack Developer",
    period: "June 2021 – October 2021",
    duration: "5 months",
    location: "Thailand",
    industry: "E-Commerce",
    summary:
      "Architected and built custom features, WordPress themes, plugins, and backend APIs for Jtcwow.com.",
    highlights: [
      "Owned web architecture, interactive front-end UX, database/server administration, and API design.",
    ],
  },
  {
    id: "loxley",
    company: "Loxley Public Company Limited",
    shortName: "Loxley PCL",
    role: "Full Stack Developer",
    period: "February 2018 – February 2021",
    duration: "3 years 1 month",
    location: "Bangkok, Thailand",
    industry: "Healthcare / Enterprise",
    summary:
      "Engineered hospital service web platforms (real-time medical services, medicine details, cost structures) with EDC KBank hardware card-reader integration.",
    highlights: [
      "Architected healthcare UI/UX, backend hospital database APIs, and EDC KBank financial transaction hardware links.",
      "Administered hosting environments, security, reliability troubleshooting, and API consumer documentation.",
    ],
  },
  {
    id: "daii",
    company: "Daii Group Public Co Ltd",
    shortName: "Daii Group",
    role: "System Analyst, Senior Programmer",
    period: "February 2012 – February 2016",
    duration: "4 years 1 month",
    location: "Bangkok, Thailand",
    industry: "Construction E-Commerce",
    summary:
      "Instrumental in designing, building, and launching Daiibuy.com — Thailand's pioneering home-construction e-commerce platform.",
    highlights: [
      "Architected scalable databases and multi-service online payment flows across credit cards and specialized construction services.",
    ],
  },
  {
    id: "fissionsoft",
    company: "Fissionsoft Co., Ltd.",
    shortName: "Fissionsoft",
    role: "Software Developer",
    period: "February 2011 – January 2012",
    duration: "1 year",
    location: "Pathum Thani, Thailand",
    industry: "Embedded & Desktop",
    summary:
      "Developed microcontroller/Windows CE embedded software, WCF distributed services, and WPF desktop applications across SQL Server, Oracle, and MySQL.",
    highlights: [
      "Delivered tight-deadline hardware/software releases using ASP.NET, Java, WCF, WPF, and comprehensive technical docs.",
    ],
  },
  {
    id: "absc",
    company: "ABSC – Advanced Business Solutions Corporation",
    shortName: "ABSC",
    role: "Technical Consultant",
    period: "May 2010 – October 2010",
    duration: "6 months",
    location: "Phaya Thai, Bangkok, Thailand",
    industry: "Oracle ERP / Consulting",
    summary:
      "Optimized enterprise Oracle systems with PL/SQL stored procedures, Oracle Applications customizations, and Oracle Reports.",
    highlights: [
      "Translated business needs into technical specs, led user workshops, and maintained audit-ready documentation libraries.",
    ],
  },
];

export const TECH_ARMORY: TechCategory[] = [
  {
    id: "security",
    title: "AI Security & Governance",
    accent: "#10b981",
    items: [
      "Agentic AI Security",
      "MITRE ATLAS",
      "OWASP LLM Top 10",
      "MCP Security",
      "Zero Touch API Governance",
      "LLM Security Fundamentals",
      "HITL Guardrails",
      "AI Governance Training",
    ],
  },
  {
    id: "agents",
    title: "AI Agents & IDEs",
    accent: "#a78bfa",
    items: [
      "Claude Code",
      "Codex",
      "Kiro",
      "Zed",
      "VS Code",
      "OpenCode",
      "Kilo Code",
      "Pi",
      "OpenClaw",
    ],
  },
  {
    id: "models",
    title: "Foundation Models & Applied AI",
    accent: "#22d3ee",
    items: [
      "GPT",
      "Claude",
      "Gemini",
      "Kimi K2.5",
      "Qwen 3.6",
      "Agentic Workflows",
      "RAG",
      "Thai OCR",
      "MCP",
      "Local LLM / GPU Sizing",
      "n8n Automation",
    ],
  },
  {
    id: "fullstack",
    title: "Full-Stack & Systems",
    accent: "#60a5fa",
    items: [
      "React 18+",
      "Next.js",
      "TypeScript",
      "Tailwind CSS",
      "Zustand / Redux",
      "Rust / WASM",
      "Leptos",
      "Cloudflare Workers",
      "PostgreSQL / Supabase",
      "GraphQL / REST / WebSockets",
      "ASP.NET / WPF / WCF",
      "Oracle PL/SQL",
    ],
  },
  {
    id: "genai-web3",
    title: "GenAI Creative & Web3",
    accent: "#e879f9",
    items: [
      "Stable Diffusion / ComfyUI",
      "Midjourney",
      "OpenArts",
      "Pika",
      "Suno",
      "Hugging Face",
      "Smart Contracts",
      "NFTs",
      "DeFi",
      "GameFi",
      "Metaverse",
    ],
  },
  {
    id: "quality",
    title: "Quality & Real-World Integrations",
    accent: "#f59e0b",
    items: [
      "Jest / Vitest",
      "Cypress / Playwright",
      "ESLint",
      "KIOSK Hardware",
      "EDC / POS",
      "Thai Payment Gateways",
      "Stripe",
      "LINE OA Backend",
      "Sabre Booking Engine",
    ],
  },
];

export const INDUSTRY_CLUSTERS: IndustryCluster[] = [
  {
    name: "Finance & Securities",
    accent: "#f59e0b",
    orgs: ["SET", "Krungthai", "KBank", "SCB"],
  },
  {
    name: "Enterprise & Energy",
    accent: "#22d3ee",
    orgs: ["EGAT", "TMMS", "Thai Railways", "Softsquare", "Loxley"],
  },
  {
    name: "Healthcare & Public",
    accent: "#10b981",
    orgs: ["CUH KIOSK", "Chulalongkorn", "Innovation Link Agentic ERP"],
  },
  {
    name: "Hospitality & Retail",
    accent: "#f15a29",
    orgs: ["Aurora Design PCL", "Daii Group", "ONYX Hospitality"],
  },
  {
    name: "E-Commerce & Media",
    accent: "#a78bfa",
    orgs: ["JTCWOW", "JOHO Market", "GAIKAI PRO", "LINE OA", "YouTube Content Factory"],
  },
];

export const COSMIC_BODIES: CosmicBody[] = [
  {
    id: "core",
    label: "Solar Core · Identity",
    shortLabel: "Identity",
    subtitle: "Pirapat Thananopparit · Executive Core",
    color: "#fbbf24",
    emissive: "#f59e0b",
    accentHex: "#f59e0b",
    orbitRadius: 0,
    orbitAngle: 0,
    orbitSpeed: 0,
    size: 4.2,
    tilt: 0.1,
    yOffset: 0,
    chapterIndex: 0,
    chapterTag: "Chapter 01 · The Core",
    headline: "From enterprise foundations to agentic AI.",
    storyCopy:
      "16+ years building mission-critical systems across Thai finance, energy, healthcare, and hospitality—now translating CEO vision into governed AI transformation at Aurora Design PCL.",
    metricBadge: "16+ Years · B.Sc. IT, KMITL",
    align: "center",
    cameraOffset: [0, 3.2, 22],
    bossName: "HELIOS CORONA EMPEROR",
    bossTitle: "Sovereign of the Solar Photosphere",
    bossColor: "#f59e0b",
    bossAccent: "#fef08a",
    bossPattern: "helios",
  },
  {
    id: "aurora",
    label: "Command Bridge · Aurora",
    shortLabel: "Aurora PCL",
    subtitle: "AI Transformation & Executive Leadership",
    color: "#f15a29",
    emissive: "#c2410c",
    accentHex: "#f15a29",
    orbitRadius: 15,
    orbitAngle: -0.55,
    orbitSpeed: 0.045,
    size: 2.35,
    tilt: 0.2,
    yOffset: 1.6,
    chapterIndex: 1,
    chapterTag: "Chapter 02 · Command Bridge",
    headline: "Turning legacy monoliths into governed AI workflows.",
    storyCopy:
      "At Aurora Design PCL's CEO Office, I align automation, KPI dashboards, and internal AI governance training directly with executive strategy—backed by prior CTO leadership of 10+ engineers at Innovation Link.",
    metricBadge: "CEO Office · Aurora Design PCL",
    align: "left",
    cameraOffset: [5.5, 2.5, 9.5],
    bossName: "SOLARIS MONOLITH PRIME",
    bossTitle: "Guardian of Mars Command",
    bossColor: "#f15a29",
    bossAccent: "#fde68a",
    bossPattern: "monolith",
  },
  {
    id: "projects",
    label: "Telemetry Array · Flagship Builds",
    shortLabel: "Projects",
    subtitle: "pALERT · SAGE · Baeng Ngan · ULGS",
    color: "#06b6d4",
    emissive: "#0891b2",
    accentHex: "#22d3ee",
    orbitRadius: 23,
    orbitAngle: 0.72,
    orbitSpeed: 0.032,
    size: 2.6,
    tilt: 0.3,
    yOffset: -1.8,
    chapterIndex: 2,
    chapterTag: "Chapter 03 · Telemetry Array",
    headline: "Built to ship under real-world load.",
    storyCopy:
      "From pALERT's real-time TMD/EMSC/USGS seismic ingestion and SAGE's Rust/WASM AI architecture studio to Baeng Ngan's Manga delegation game and ULGS LLM gateway benchmarking.",
    metricBadge: "5 Flagship Production Systems",
    align: "right",
    cameraOffset: [-6.5, 2.6, 10.5],
    bossName: "SEISMIC LEVIATHAN",
    bossTitle: "Orbital Tectonic Core",
    bossColor: "#06b6d4",
    bossAccent: "#a5f3fc",
    bossPattern: "leviathan",
  },
  {
    id: "security",
    label: "Aegis Shield · AI Security",
    shortLabel: "AI Security",
    subtitle: "6 Verified AISEC University Credentials",
    color: "#10b981",
    emissive: "#059669",
    accentHex: "#10b981",
    orbitRadius: 31,
    orbitAngle: 2.05,
    orbitSpeed: 0.025,
    size: 2.45,
    tilt: 0.15,
    yOffset: 2.4,
    chapterIndex: 3,
    chapterTag: "Chapter 04 · Aegis Shield",
    headline: "Security that lets enterprises trust AI.",
    storyCopy:
      "Six verified AISEC University credentials totaling 10.5 training hours—covering LLM Security, MCP Security, Agentic Employee Governance, and Zero-Touch API Governance alongside MITRE ATLAS & OWASP LLM Top 10.",
    metricBadge: "6 AISEC Certs · 10.5 Hrs Verified",
    align: "left",
    cameraOffset: [6.0, 2.2, 9.8],
    bossName: "AEGIS NULL-SENTINEL",
    bossTitle: "Zero-Trust Defense Matrix",
    bossColor: "#10b981",
    bossAccent: "#6ee7b7",
    bossPattern: "sentinel",
  },
  {
    id: "opensource",
    label: "Open Source Foundry",
    shortLabel: "Open Source",
    subtitle: "BAGIDEA · ULGS · ITMS · github.com/f2dac",
    color: "#8b5cf6",
    emissive: "#6d28d9",
    accentHex: "#a78bfa",
    orbitRadius: 39,
    orbitAngle: 3.35,
    orbitSpeed: 0.02,
    size: 2.2,
    tilt: 0.25,
    yOffset: -2.2,
    chapterIndex: 4,
    chapterTag: "Chapter 05 · Open Source Foundry",
    headline: "Shipping in the open with 587 tests backing it.",
    storyCopy:
      "Six merged PRs on BAGIDEA Office (local-model reliability, Anthropic→OpenAI proxy, tool-call observability, Dev Mode), plus f2dac/ulgs-app and Apache-2.0 ITMS.",
    metricBadge: "github.com/f2dac · 6 Merged PRs",
    align: "right",
    cameraOffset: [-5.8, 2.4, 9.2],
    bossName: "VORTEX COMPILER",
    bossTitle: "Recursive Swarm Sovereign",
    bossColor: "#8b5cf6",
    bossAccent: "#ddd6fe",
    bossPattern: "vortex",
  },
  {
    id: "armory",
    label: "Cosmic Armory · Tech Stack",
    shortLabel: "Tech Armory",
    subtitle: "Agents · Models · Full-Stack · GenAI · Web3",
    color: "#3b82f6",
    emissive: "#1d4ed8",
    accentHex: "#60a5fa",
    orbitRadius: 47,
    orbitAngle: 4.55,
    orbitSpeed: 0.016,
    size: 2.55,
    tilt: 0.42,
    yOffset: 1.5,
    hasRing: true,
    ringColor: "#60a5fa",
    chapterIndex: 5,
    chapterTag: "Chapter 06 · Cosmic Armory",
    headline: "A multi-modal engineering stack built for speed.",
    storyCopy:
      "Claude Code, Codex, Kiro, Zed, OpenClaw · GPT, Claude, Gemini, Kimi K2.5, Qwen 3.6 · React 18+, Next.js, Rust/WASM, Supabase, .NET/WPF · ComfyUI, Midjourney, Suno, and Web3.",
    metricBadge: "6 Tool Domains · 55+ Technologies",
    align: "left",
    cameraOffset: [6.8, 3.8, 11.2],
    bossName: "TITAN HYPER-FORGE",
    bossTitle: "Armory Dreadnought Core",
    bossColor: "#3b82f6",
    bossAccent: "#bfdbfe",
    bossPattern: "titan",
  },
  {
    id: "career",
    label: "Star Chart · 16-Year Career",
    shortLabel: "Career & Comms",
    subtitle: "14 Roles (2010–2026) · River Rhyme · Contact",
    color: "#e879f9",
    emissive: "#a21caf",
    accentHex: "#e879f9",
    orbitRadius: 55,
    orbitAngle: 5.55,
    orbitSpeed: 0.013,
    size: 2.7,
    tilt: 0.28,
    yOffset: -1.1,
    hasRing: true,
    ringColor: "#f59e0b",
    chapterIndex: 6,
    chapterTag: "Chapter 07 · Star Chart & Comms",
    headline: "Fourteen missions across five Thai industries.",
    storyCopy:
      "From Oracle PL/SQL and Windows CE embedded software in 2010 to SET, SCB, EGAT, Loxley, ONYX, and Executive AI Transformation today—plus River Rhyme music production.",
    metricBadge: "14 Roles · 5 Industries · Contact Open",
    align: "right",
    cameraOffset: [-6.8, 3.2, 11.5],
    bossName: "CHRONOS RING SOVEREIGN",
    bossTitle: "Lord of the 16-Year Orbit",
    bossColor: "#e879f9",
    bossAccent: "#fde68a",
    bossPattern: "chronos",
  },
];

export const STORY_CHAPTERS = [
  ...COSMIC_BODIES.map((body) => ({
    id: body.id,
    tag: body.chapterTag,
    label: body.shortLabel,
    headline: body.headline,
    copy: body.storyCopy,
    metricBadge: body.metricBadge,
    accentHex: body.accentHex,
    align: body.align,
  })),
];
