export const AGENT_COLORS: Record<string, string> = {
  orchestrator: "blue",
  researcher: "emerald",
  developer: "violet",
  architect: "amber",
  ui_designer: "pink",
  qa_tester: "orange",
  technical_writer: "cyan",
  data_analyst: "teal",
  seo_expert: "lime",
  marketing_specialist: "rose",
  market_analyst: "indigo",
  cloud_engineer: "sky",
  security_analyst: "red",
};

export const AGENT_ICONS: Record<string, string> = {
  orchestrator: "🧠",
  researcher: "🔍",
  developer: "💻",
  architect: "🏗️",
  ui_designer: "🎨",
  qa_tester: "🧪",
  technical_writer: "📝",
  data_analyst: "📊",
  seo_expert: "🔗",
  marketing_specialist: "📣",
  market_analyst: "📈",
  cloud_engineer: "☁️",
  security_analyst: "🔒",
};

export const STATUS_COLORS: Record<string, string> = {
  idle: "text-gray-400",
  working: "text-green-400",
  offline: "text-gray-600",
  error: "text-red-400",
};

export const TASK_STATUS_ORDER = ["backlog", "todo", "in_progress", "in_review", "done", "blocked"] as const;

export const TASK_STATUS_LABELS: Record<string, string> = {
  backlog: "Backlog",
  todo: "To Do",
  in_progress: "In Progress",
  in_review: "In Review",
  done: "Done",
  blocked: "Blocked",
};

export const PRIORITY_COLORS: Record<string, string> = {
  low: "bg-gray-600 text-gray-200",
  medium: "bg-blue-900 text-blue-200",
  high: "bg-orange-900 text-orange-200",
  critical: "bg-red-900 text-red-200",
};

export const AGENT_BORDER_COLORS: Record<string, string> = {
  orchestrator: "border-l-blue-500",
  researcher: "border-l-emerald-500",
  developer: "border-l-violet-500",
  architect: "border-l-amber-500",
  ui_designer: "border-l-pink-500",
  qa_tester: "border-l-orange-500",
  technical_writer: "border-l-cyan-500",
  data_analyst: "border-l-teal-500",
  seo_expert: "border-l-lime-500",
  marketing_specialist: "border-l-rose-500",
  market_analyst: "border-l-indigo-500",
  cloud_engineer: "border-l-sky-500",
  security_analyst: "border-l-red-500",
};

export const AGENT_DOT_COLORS: Record<string, string> = {
  orchestrator: "bg-blue-500",
  researcher: "bg-emerald-500",
  developer: "bg-violet-500",
  architect: "bg-amber-500",
  ui_designer: "bg-pink-500",
  qa_tester: "bg-orange-500",
  technical_writer: "bg-cyan-500",
  data_analyst: "bg-teal-500",
  seo_expert: "bg-lime-500",
  marketing_specialist: "bg-rose-500",
  market_analyst: "bg-indigo-500",
  cloud_engineer: "bg-sky-500",
  security_analyst: "bg-red-500",
};

export const AGENT_ROLE_DESCRIPTIONS: Record<string, string> = {
  orchestrator: "Central coordinator — delegates tasks, monitors progress, synthesizes results. The first point of contact between user and machine.",
  researcher: "Knowledge specialist — gathers information, analyzes data, creates research documents with source evaluation.",
  developer: "Implementation specialist — writes code, builds features, runs tests, and ships working software.",
  architect: "System designer — architecture decisions, tech debt analysis, structural code reviews, and design patterns.",
  ui_designer: "UI/UX specialist — wireframes, design critique, accessibility audits, and visual design systems.",
  qa_tester: "Quality assurance — test suites, test plans, edge case analysis, and bug hunting.",
  technical_writer: "Documentation specialist — API docs, user guides, READMEs, and technical writing.",
  data_analyst: "Data specialist — analysis scripts, SQL queries, statistical reports, and visualizations.",
  seo_expert: "SEO specialist — content audits, keyword analysis, technical SEO, and analytics.",
  marketing_specialist: "Marketing specialist — copywriting, content strategy, campaign planning, and brand voice.",
  market_analyst: "Market research — competitive analysis, market sizing, trend reports, and SWOT analysis.",
  cloud_engineer: "Infrastructure specialist — IaC, deployment configs, CI/CD pipelines, and cloud architecture.",
  security_analyst: "Security specialist — code audits, vulnerability assessments, compliance checks, and threat modeling.",
};

export const AGENT_SKILLS: Record<string, string[]> = {
  orchestrator: ["Task Delegation", "Progress Tracking", "Decision Making", "Synthesis"],
  researcher: ["Information Gathering", "Data Analysis", "Report Writing", "Source Evaluation"],
  developer: ["Code Writing", "Testing", "Debugging", "Feature Building"],
  architect: ["System Design", "Tech Debt Analysis", "Code Review", "Architecture Patterns"],
  ui_designer: ["Wireframing", "Accessibility", "Design Systems", "Visual Design"],
  qa_tester: ["Test Planning", "Bug Hunting", "Edge Cases", "Test Automation"],
  technical_writer: ["API Documentation", "User Guides", "README Writing", "Style Guides"],
  data_analyst: ["SQL", "Data Visualization", "Statistical Analysis", "Report Generation"],
  seo_expert: ["Keyword Analysis", "Content Audit", "Technical SEO", "Analytics"],
  marketing_specialist: ["Copywriting", "Content Strategy", "Campaign Planning", "Brand Voice"],
  market_analyst: ["Competitive Analysis", "Market Sizing", "Trend Analysis", "SWOT"],
  cloud_engineer: ["IaC", "CI/CD", "Cloud Architecture", "Container Orchestration"],
  security_analyst: ["Vulnerability Assessment", "Code Audit", "Compliance", "Threat Modeling"],
};
