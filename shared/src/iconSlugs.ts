import { z } from "zod";

/**
 * Single source of truth for allowed Simple Icons slugs shared across client and server.
 * Neither the model nor external responses may introduce arbitrary icon names, URLs, or SVGs.
 */
export const CURATED_ICON_SLUGS = [
  // Languages
  "javascript",
  "typescript",
  "python",
  "go",
  "rust",
  "cplusplus",
  "c",
  "openjdk",
  "kotlin",
  "swift",
  "dart",
  "ruby",
  "php",
  "scala",
  "elixir",
  "haskell",
  "r",
  "julia",
  "lua",
  "shell",
  "gnubash",
  "webassembly",
  "solidity",
  "zig",

  // Web & Frontend
  "html5",
  "css",
  "react",
  "reactrouter",
  "nextdotjs",
  "vuedotjs",
  "nuxt",
  "angular",
  "svelte",
  "solid",
  "astro",
  "remix",
  "vite",
  "webpack",
  "esbuild",
  "rollupdotjs",
  "tailwindcss",
  "bootstrap",
  "sass",
  "framer",
  "threedotjs",
  "webgl",
  "d3",
  "chartdotjs",
  "p5dotjs",
  "redux",
  "reactquery",
  "electron",
  "tauri",
  "flutter",
  "expo",

  // Backend & APIs
  "nodedotjs",
  "deno",
  "bun",
  "express",
  "fastify",
  "nestjs",
  "fastapi",
  "django",
  "flask",
  "pydantic",
  "spring",
  "springboot",
  "rubyonrails",
  "laravel",
  "dotnet",
  "gin",
  "actix",
  "graphql",
  "apollographql",
  "trpc",
  "socketdotio",
  "webrtc",
  "swagger",
  "openapiinitiative",
  "postman",
  "insomnia",

  // Databases & Data Engineering
  "postgresql",
  "mysql",
  "mariadb",
  "sqlite",
  "mongodb",
  "redis",
  "elasticsearch",
  "supabase",
  "firebase",
  "prisma",
  "drizzle",
  "apachekafka",
  "apacheflink",
  "rabbitmq",
  "duckdb",
  "snowflake",
  "clickhouse",
  "cockroachlabs",
  "neo4j",
  "qdrant",
  "apacheairflow",

  // ML, AI & Data Science
  "numpy",
  "pandas",
  "polars",
  "scipy",
  "plotly",
  "scikitlearn",
  "pytorch",
  "tensorflow",
  "keras",
  "huggingface",
  "googlegemini",
  "anthropic",
  "ollama",
  "vllm",
  "langchain",
  "modelcontextprotocol",
  "jupyter",
  "googlecolab",
  "anaconda",
  "mlflow",
  "weightsandbiases",
  "opencv",
  "apachespark",
  "apachehadoop",
  "databricks",
  "ray",
  "streamlit",
  "gradio",

  // Cloud, DevOps & Infra
  "docker",
  "kubernetes",
  "helm",
  "terraform",
  "ansible",
  "argo",
  "istio",
  "prometheus",
  "grafana",
  "opentelemetry",
  "sentry",
  "datadog",
  "github",
  "gitlab",
  "git",
  "githubactions",
  "linux",
  "debian",
  "ubuntu",
  "nginx",
  "caddy",
  "traefikproxy",
  "cloudflare",
  "cloudflareworkers",
  "vercel",
  "netlify",
  "railway",
  "render",
  "flydotio",
  "googlecloud",

  // Design, UI & Web Standards
  "figma",
  "sketch",
  "storybook",
  "materialdesign",
  "radixui",
  "shadcnui",
  "lucide",
  "mdnwebdocs",
  "googlechrome",
  "firefox",
  "blender",
  "markdown",
  "mdx",

  // Security
  "owasp",
  "auth0",
  "jsonwebtokens",
  "letsencrypt",
  "snyk",
  "wireshark",
  "kalilinux",
  "vault",

  // Testing & Tooling
  "jest",
  "vitest",
  "testinglibrary",
  "cypress",
  "eslint",
  "prettier",
  "biome",
  "zod",
  "pnpm",
  "npm",
  "yarn",
  "turborepo",
  "nx",
] as const;

export type CuratedIconSlug = (typeof CURATED_ICON_SLUGS)[number];

export const CURATED_ICON_SLUG_SET: ReadonlySet<string> = new Set<string>(
  CURATED_ICON_SLUGS
);

export function isValidIconSlug(slug: string): slug is CuratedIconSlug {
  return CURATED_ICON_SLUG_SET.has(slug);
}

export const TOPIC_CATEGORY_VALUES = [
  "language",
  "framework",
  "data",
  "ml",
  "design",
  "devops",
  "security",
  "concept",
] as const;

export const TopicCategorySchema = z.enum(TOPIC_CATEGORY_VALUES);
export type TopicCategory = z.infer<typeof TopicCategorySchema>;

export const TOPIC_CATEGORY_SET: ReadonlySet<string> = new Set<string>(
  TOPIC_CATEGORY_VALUES
);

const RAW_ALIAS_ENTRIES: ReadonlyArray<readonly [string, CuratedIconSlug]> = [
  // Multi-word & punctuation aliases first
  ["model context protocol", "modelcontextprotocol"],
  ["cloudflare workers", "cloudflareworkers"],
  ["react three fiber", "threedotjs"],
  ["openapi specification", "openapiinitiative"],
  ["weights & biases", "weightsandbiases"],
  ["weights and biases", "weightsandbiases"],
  ["github actions", "githubactions"],
  ["testing library", "testinglibrary"],
  ["material design", "materialdesign"],
  ["json web token", "jsonwebtokens"],
  ["framer motion", "framer"],
  ["tanstack query", "reactquery"],
  ["ruby on rails", "rubyonrails"],
  ["apache airflow", "apacheairflow"],
  ["apache hadoop", "apachehadoop"],
  ["apache kafka", "apachekafka"],
  ["apache flink", "apacheflink"],
  ["apache spark", "apachespark"],
  ["apollo graphql", "apollographql"],
  ["chrome devtools", "googlechrome"],
  ["tailwind css", "tailwindcss"],
  ["scikit-learn", "scikitlearn"],
  ["scikit learn", "scikitlearn"],
  ["hugging face", "huggingface"],
  ["google colab", "googlecolab"],
  ["google cloud", "googlecloud"],
  ["react router", "reactrouter"],
  ["let's encrypt", "letsencrypt"],
  ["opentelemetry", "opentelemetry"],
  ["mdn web docs", "mdnwebdocs"],
  ["react query", "reactquery"],
  ["spring boot", "springboot"],
  ["traefik proxy", "traefikproxy"],
  ["cockroachdb", "cockroachlabs"],
  ["scikit", "scikitlearn"],
  ["kali linux", "kalilinux"],
  ["three.js", "threedotjs"],
  ["threejs", "threedotjs"],
  ["react.js", "react"],
  ["reactjs", "react"],
  ["next.js", "nextdotjs"],
  ["nextjs", "nextdotjs"],
  ["nuxt.js", "nuxt"],
  ["nuxtjs", "nuxt"],
  ["vue.js", "vuedotjs"],
  ["vuejs", "vuedotjs"],
  ["node.js", "nodedotjs"],
  ["nodejs", "nodedotjs"],
  ["express.js", "express"],
  ["expressjs", "express"],
  ["socket.io", "socketdotio"],
  ["socketio", "socketdotio"],
  ["rollup.js", "rollupdotjs"],
  ["chart.js", "chartdotjs"],
  ["webassembly", "webassembly"],
  ["web assembly", "webassembly"],
  ["radix ui", "radixui"],
  ["shadcn/ui", "shadcnui"],
  ["shadcn", "shadcnui"],
  ["webgpu", "webgl"],
  ["webgl", "webgl"],
  ["three", "threedotjs"],
  ["c++", "cplusplus"],
  ["cpp", "cplusplus"],
  ["bash", "gnubash"],
  ["java", "openjdk"],
  ["d3.js", "d3"],
  ["p5.js", "p5dotjs"],
  ["asp.net", "dotnet"],
  [".net", "dotnet"],
  ["fly.io", "flydotio"],

  // Single-word high-confidence aliases
  ["typescript", "typescript"],
  ["javascript", "javascript"],
  ["postgresql", "postgresql"],
  ["elasticsearch", "elasticsearch"],
  ["tailwindcss", "tailwindcss"],
  ["tailwind", "tailwindcss"],
  ["kubernetes", "kubernetes"],
  ["terraform", "terraform"],
  ["prometheus", "prometheus"],
  ["cloudflare", "cloudflare"],
  ["huggingface", "huggingface"],
  ["databricks", "databricks"],
  ["anthropic", "anthropic"],
  ["langchain", "langchain"],
  ["tensorflow", "tensorflow"],
  ["matplotlib", "plotly"],
  ["scikitlearn", "scikitlearn"],
  ["pydantic", "pydantic"],
  ["streamlit", "streamlit"],
  ["storybook", "storybook"],
  ["wireshark", "wireshark"],
  ["snowflake", "snowflake"],
  ["clickhouse", "clickhouse"],
  ["cockroach", "cockroachlabs"],
  ["postgres", "postgresql"],
  ["mongodb", "mongodb"],
  ["mariadb", "mariadb"],
  ["rabbitmq", "rabbitmq"],
  ["supabase", "supabase"],
  ["firebase", "firebase"],
  ["drizzle", "drizzle"],
  ["graphql", "graphql"],
  ["fastapi", "fastapi"],
  ["fastify", "fastify"],
  ["nestjs", "nestjs"],
  ["django", "django"],
  ["pytorch", "pytorch"],
  ["pandas", "pandas"],
  ["polars", "polars"],
  ["numpy", "numpy"],
  ["scipy", "scipy"],
  ["plotly", "plotly"],
  ["keras", "keras"],
  ["opencv", "opencv"],
  ["gemini", "googlegemini"],
  ["claude", "anthropic"],
  ["ollama", "ollama"],
  ["jupyter", "jupyter"],
  ["anaconda", "anaconda"],
  ["mlflow", "mlflow"],
  ["gradio", "gradio"],
  ["docker", "docker"],
  ["ansible", "ansible"],
  ["grafana", "grafana"],
  ["datadog", "datadog"],
  ["sentry", "sentry"],
  ["gitlab", "gitlab"],
  ["github", "github"],
  ["debian", "debian"],
  ["ubuntu", "ubuntu"],
  ["linux", "linux"],
  ["nginx", "nginx"],
  ["caddy", "caddy"],
  ["vercel", "vercel"],
  ["netlify", "netlify"],
  ["railway", "railway"],
  ["svelte", "svelte"],
  ["angular", "angular"],
  ["remix", "remix"],
  ["astro", "astro"],
  ["solidjs", "solid"],
  ["webpack", "webpack"],
  ["esbuild", "esbuild"],
  ["vitest", "vitest"],
  ["cypress", "cypress"],
  ["eslint", "eslint"],
  ["prettier", "prettier"],
  ["biome", "biome"],
  ["turborepo", "turborepo"],
  ["postman", "postman"],
  ["swagger", "swagger"],
  ["openapi", "openapiinitiative"],
  ["insomnia", "insomnia"],
  ["prisma", "prisma"],
  ["duckdb", "duckdb"],
  ["sqlite", "sqlite"],
  ["mysql", "mysql"],
  ["redis", "redis"],
  ["neo4j", "neo4j"],
  ["qdrant", "qdrant"],
  ["kafka", "apachekafka"],
  ["flink", "apacheflink"],
  ["spark", "apachespark"],
  ["hadoop", "apachehadoop"],
  ["airflow", "apacheairflow"],
  ["kotlin", "kotlin"],
  ["python", "python"],
  ["elixir", "elixir"],
  ["haskell", "haskell"],
  ["solidity", "solidity"],
  ["golang", "go"],
  ["flutter", "flutter"],
  ["electron", "electron"],
  ["laravel", "laravel"],
  ["figma", "figma"],
  ["sketch", "sketch"],
  ["blender", "blender"],
  ["chrome", "googlechrome"],
  ["firefox", "firefox"],
  ["webrtc", "webrtc"],
  ["owasp", "owasp"],
  ["auth0", "auth0"],
  ["vault", "vault"],
  ["snyk", "snyk"],
  ["redux", "redux"],
  ["scala", "scala"],
  ["swift", "swift"],
  ["julia", "julia"],
  ["html5", "html5"],
  ["html", "html5"],
  ["css3", "css"],
  ["css", "css"],
  ["sass", "sass"],
  ["scss", "sass"],
  ["bootstrap", "bootstrap"],
  ["react", "react"],
  ["vite", "vite"],
  ["node", "nodedotjs"],
  ["deno", "deno"],
  ["bun", "bun"],
  ["flask", "flask"],
  ["rails", "rubyonrails"],
  ["ruby", "ruby"],
  ["rust", "rust"],
  ["dart", "dart"],
  ["php", "php"],
  ["lua", "lua"],
  ["zig", "zig"],
  ["wasm", "webassembly"],
  ["k8s", "kubernetes"],
  ["helm", "helm"],
  ["argo", "argo"],
  ["istio", "istio"],
  ["gcp", "googlecloud"],
  ["jwt", "jsonwebtokens"],
  ["mcp", "modelcontextprotocol"],
  ["mdx", "mdx"],
  ["markdown", "markdown"],
  ["jest", "jest"],
  ["zod", "zod"],
  ["pnpm", "pnpm"],
  ["yarn", "yarn"],
  ["npm", "npm"],
  ["mdn", "mdnwebdocs"],
  ["r3f", "threedotjs"],
  ["ray", "ray"],
  ["vllm", "vllm"],
  ["trpc", "trpc"],
  ["gin", "gin"],
  ["actix", "actix"],
  ["git", "git"],
  ["d3", "d3"],
  ["ts", "typescript"],
  ["js", "javascript"],
  ["py", "python"],
  ["go", "go"],
  ["r", "r"],
  ["c", "c"],
];

const ALIAS_ENTRIES: ReadonlyArray<readonly [string, CuratedIconSlug]> = [
  ...RAW_ALIAS_ENTRIES,
].sort((a, b) => b[0].length - a[0].length);

const ALIAS_LOOKUP: ReadonlyMap<string, CuratedIconSlug> = new Map(ALIAS_ENTRIES);

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchesWholeToken(haystack: string, needle: string): boolean {
  const pattern = new RegExp(
    `(?:^|[\\s/,:;()\\[\\]–—-])${escapeRegExp(needle)}(?:$|[\\s/,:;()\\[\\].!?–—-])`
  );
  return pattern.test(haystack);
}

/**
 * Resolves a curated Simple Icons slug from a single slug or text string.
 * Rejects URLs and angle-bracket markup rather than scraping matches out of them.
 */
export function resolveIconKeyFromText(
  input?: string | null
): CuratedIconSlug | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (
    /^(?:https?:|javascript:|data:|file:|\/)/i.test(trimmed) ||
    /<\/?(?:svg|script|img|iframe)\b/i.test(trimmed)
  ) {
    return null;
  }

  const normalized = trimmed.toLowerCase();
  if (isValidIconSlug(normalized)) {
    return normalized;
  }

  const directAlias = ALIAS_LOOKUP.get(normalized);
  if (directAlias) {
    return directAlias;
  }

  const compact = normalized.replace(/[\s_-]+/g, "");
  if (isValidIconSlug(compact)) {
    return compact;
  }

  for (const [alias, slug] of ALIAS_ENTRIES) {
    if (matchesWholeToken(normalized, alias)) {
      return slug;
    }
  }

  return null;
}

/**
 * Deterministic server/client icon resolver checks module `title` first, then
 * falls back to overall `topic` so generic modules inherit their path icon when helpful.
 */
export function resolveIconKey(
  title?: string | null,
  topic?: string | null
): CuratedIconSlug | undefined {
  return (
    resolveIconKeyFromText(title) ??
    resolveIconKeyFromText(topic) ??
    undefined
  );
}

const SLUG_CATEGORY_HINTS: Readonly<Partial<Record<CuratedIconSlug, TopicCategory>>> = {
  javascript: "language",
  typescript: "language",
  python: "language",
  go: "language",
  rust: "language",
  cplusplus: "language",
  c: "language",
  openjdk: "language",
  kotlin: "language",
  swift: "language",
  dart: "language",
  ruby: "language",
  php: "language",
  scala: "language",
  elixir: "language",
  haskell: "language",
  r: "language",
  julia: "language",
  lua: "language",
  shell: "language",
  gnubash: "language",
  webassembly: "language",
  solidity: "language",
  zig: "language",
  html5: "language",
  css: "language",

  postgresql: "data",
  mysql: "data",
  mariadb: "data",
  sqlite: "data",
  mongodb: "data",
  redis: "data",
  elasticsearch: "data",
  supabase: "data",
  firebase: "data",
  prisma: "data",
  drizzle: "data",
  apachekafka: "data",
  apacheflink: "data",
  rabbitmq: "data",
  duckdb: "data",
  snowflake: "data",
  clickhouse: "data",
  cockroachlabs: "data",
  neo4j: "data",
  qdrant: "data",
  apacheairflow: "data",
  pandas: "data",
  polars: "data",

  numpy: "ml",
  scipy: "ml",
  plotly: "ml",
  scikitlearn: "ml",
  pytorch: "ml",
  tensorflow: "ml",
  keras: "ml",
  huggingface: "ml",
  googlegemini: "ml",
  anthropic: "ml",
  ollama: "ml",
  vllm: "ml",
  langchain: "ml",
  modelcontextprotocol: "ml",
  jupyter: "ml",
  googlecolab: "ml",
  anaconda: "ml",
  mlflow: "ml",
  weightsandbiases: "ml",
  opencv: "ml",
  apachespark: "ml",
  apachehadoop: "ml",
  databricks: "ml",
  ray: "ml",
  streamlit: "ml",
  gradio: "ml",

  figma: "design",
  sketch: "design",
  storybook: "design",
  materialdesign: "design",
  radixui: "design",
  shadcnui: "design",
  tailwindcss: "design",
  framer: "design",
  blender: "design",

  docker: "devops",
  kubernetes: "devops",
  helm: "devops",
  terraform: "devops",
  ansible: "devops",
  argo: "devops",
  istio: "devops",
  prometheus: "devops",
  grafana: "devops",
  opentelemetry: "devops",
  sentry: "devops",
  datadog: "devops",
  github: "devops",
  gitlab: "devops",
  git: "devops",
  githubactions: "devops",
  linux: "devops",
  debian: "devops",
  ubuntu: "devops",
  nginx: "devops",
  caddy: "devops",
  traefikproxy: "devops",
  cloudflare: "devops",
  cloudflareworkers: "devops",
  vercel: "devops",
  netlify: "devops",
  railway: "devops",
  render: "devops",
  flydotio: "devops",
  googlecloud: "devops",
  vite: "devops",

  owasp: "security",
  auth0: "security",
  jsonwebtokens: "security",
  letsencrypt: "security",
  snyk: "security",
  wireshark: "security",
  kalilinux: "security",
  vault: "security",
};

/**
 * Deterministic fallback category classifier for paths and remedial modules
 * when the model omits or returns an invalid `category`.
 */
export function inferTopicCategory(
  title?: string | null,
  topic?: string | null
): TopicCategory {
  const resolvedSlug = resolveIconKey(title, topic);
  if (resolvedSlug && SLUG_CATEGORY_HINTS[resolvedSlug]) {
    return SLUG_CATEGORY_HINTS[resolvedSlug]!;
  }
  if (resolvedSlug) {
    return "framework";
  }

  const combined = `${title ?? ""} ${topic ?? ""}`.toLowerCase();
  if (
    /\b(ml|machine learning|neural|gradient|tensor|backprop|regression|classification|bayes|transformer|embedding|training|inference|deep learning|ai|llm)\b/.test(
      combined
    )
  ) {
    return "ml";
  }
  if (
    /\b(security|owasp|cors|xss|csrf|auth|oauth|jwt|encryption|tls|vulnerability|pentest|firewall)\b/.test(
      combined
    )
  ) {
    return "security";
  }
  if (
    /\b(ui|ux|design|typography|contrast|wcag|a11y|accessibility|wireframe|prototype|usability|grid|spacing|color|animation|motion)\b/.test(
      combined
    )
  ) {
    return "design";
  }
  if (
    /\b(sql|database|schema|query|postgres|index|storage|warehouse|streaming|etl|pipeline|data modeling)\b/.test(
      combined
    )
  ) {
    return "data";
  }
  if (
    /\b(deploy|deployment|ci\/cd|docker|container|kubernetes|cloud|observability|monitoring|server|testing|linux|infra)\b/.test(
      combined
    )
  ) {
    return "devops";
  }
  if (
    /\b(react|vue|angular|svelte|next|express|api|dom|http|fetch|component|hook|state|framework|routing)\b/.test(
      combined
    )
  ) {
    return "framework";
  }
  if (/\b(html|css|syntax|language|types|closures|generics)\b/.test(combined)) {
    return "language";
  }
  return "concept";
}
