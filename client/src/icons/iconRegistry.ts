import {
  siActix,
  siAnaconda,
  siAngular,
  siAnsible,
  siAnthropic,
  siApacheairflow,
  siApacheflink,
  siApachehadoop,
  siApachekafka,
  siApachespark,
  siApollographql,
  siArgo,
  siAstro,
  siAuth0,
  siBiome,
  siBlender,
  siBootstrap,
  siBun,
  siC,
  siCaddy,
  siChartdotjs,
  siClickhouse,
  siCloudflare,
  siCloudflareworkers,
  siCockroachlabs,
  siCplusplus,
  siCss,
  siCypress,
  siD3,
  siDart,
  siDatabricks,
  siDatadog,
  siDebian,
  siDeno,
  siDjango,
  siDocker,
  siDotnet,
  siDrizzle,
  siDuckdb,
  siElasticsearch,
  siElectron,
  siElixir,
  siEsbuild,
  siEslint,
  siExpo,
  siExpress,
  siFastapi,
  siFastify,
  siFigma,
  siFirebase,
  siFirefox,
  siFlask,
  siFlutter,
  siFlydotio,
  siFramer,
  siGin,
  siGit,
  siGithub,
  siGithubactions,
  siGitlab,
  siGnubash,
  siGo,
  siGooglechrome,
  siGooglecloud,
  siGooglecolab,
  siGooglegemini,
  siGradio,
  siGrafana,
  siGraphql,
  siHaskell,
  siHelm,
  siHtml5,
  siHuggingface,
  siInsomnia,
  siIstio,
  siJavascript,
  siJest,
  siJsonwebtokens,
  siJulia,
  siJupyter,
  siKalilinux,
  siKeras,
  siKotlin,
  siKubernetes,
  siLangchain,
  siLaravel,
  siLetsencrypt,
  siLinux,
  siLua,
  siLucide,
  siMariadb,
  siMarkdown,
  siMaterialdesign,
  siMdnwebdocs,
  siMdx,
  siMlflow,
  siModelcontextprotocol,
  siMongodb,
  siMysql,
  siNeo4j,
  siNestjs,
  siNetlify,
  siNextdotjs,
  siNginx,
  siNodedotjs,
  siNpm,
  siNumpy,
  siNuxt,
  siNx,
  siOllama,
  siOpenapiinitiative,
  siOpencv,
  siOpenjdk,
  siOpentelemetry,
  siOwasp,
  siP5dotjs,
  siPandas,
  siPhp,
  siPlotly,
  siPnpm,
  siPolars,
  siPostgresql,
  siPostman,
  siPrettier,
  siPrisma,
  siPrometheus,
  siPydantic,
  siPython,
  siPytorch,
  siQdrant,
  siR,
  siRabbitmq,
  siRadixui,
  siRailway,
  siRay,
  siReact,
  siReactquery,
  siReactrouter,
  siRedis,
  siRedux,
  siRemix,
  siRender,
  siRollupdotjs,
  siRuby,
  siRubyonrails,
  siRust,
  siSass,
  siScala,
  siScikitlearn,
  siScipy,
  siSentry,
  siShadcnui,
  siShell,
  siSketch,
  siSnowflake,
  siSnyk,
  siSocketdotio,
  siSolid,
  siSolidity,
  siSpring,
  siSpringboot,
  siSqlite,
  siStorybook,
  siStreamlit,
  siSupabase,
  siSvelte,
  siSwagger,
  siSwift,
  siTailwindcss,
  siTauri,
  siTensorflow,
  siTerraform,
  siTestinglibrary,
  siThreedotjs,
  siTraefikproxy,
  siTrpc,
  siTurborepo,
  siTypescript,
  siUbuntu,
  siVault,
  siVercel,
  siVite,
  siVitest,
  siVllm,
  siVuedotjs,
  siWebassembly,
  siWebgl,
  siWebpack,
  siWebrtc,
  siWeightsandbiases,
  siWireshark,
  siYarn,
  siZig,
  siZod,
  type SimpleIcon,
} from "simple-icons";
import {
  CURATED_ICON_SLUGS,
  resolveIconKeyFromText,
  type TopicCategory,
} from "@plpg/shared/iconSlugs";

export { CURATED_ICON_SLUGS, type TopicCategory };
export const resolveIconSlugFromText = resolveIconKeyFromText;

export type IconVariant = "color" | "mono" | "onDark";

export interface IconEntry {
  slug: string;
  title: string;
  /** CSS hex brand color (e.g. "#61DAFB"). */
  hex: string;
  /** SVG `<path d="...">` data normalized to a 24x24 viewBox. */
  svgPath: string;
}

const CURATED_SIMPLE_ICONS: readonly SimpleIcon[] = [
  // Languages
  siJavascript,
  siTypescript,
  siPython,
  siGo,
  siRust,
  siCplusplus,
  siC,
  siOpenjdk,
  siKotlin,
  siSwift,
  siDart,
  siRuby,
  siPhp,
  siScala,
  siElixir,
  siHaskell,
  siR,
  siJulia,
  siLua,
  siShell,
  siGnubash,
  siWebassembly,
  siSolidity,
  siZig,

  // Web & Frontend
  siHtml5,
  siCss,
  siReact,
  siReactrouter,
  siNextdotjs,
  siVuedotjs,
  siNuxt,
  siAngular,
  siSvelte,
  siSolid,
  siAstro,
  siRemix,
  siVite,
  siWebpack,
  siEsbuild,
  siRollupdotjs,
  siTailwindcss,
  siBootstrap,
  siSass,
  siFramer,
  siThreedotjs,
  siWebgl,
  siD3,
  siChartdotjs,
  siP5dotjs,
  siRedux,
  siReactquery,
  siElectron,
  siTauri,
  siFlutter,
  siExpo,

  // Backend & APIs
  siNodedotjs,
  siDeno,
  siBun,
  siExpress,
  siFastify,
  siNestjs,
  siFastapi,
  siDjango,
  siFlask,
  siPydantic,
  siSpring,
  siSpringboot,
  siRubyonrails,
  siLaravel,
  siDotnet,
  siGin,
  siActix,
  siGraphql,
  siApollographql,
  siTrpc,
  siSocketdotio,
  siWebrtc,
  siSwagger,
  siOpenapiinitiative,
  siPostman,
  siInsomnia,

  // Databases & Data Engineering
  siPostgresql,
  siMysql,
  siMariadb,
  siSqlite,
  siMongodb,
  siRedis,
  siElasticsearch,
  siSupabase,
  siFirebase,
  siPrisma,
  siDrizzle,
  siApachekafka,
  siApacheflink,
  siRabbitmq,
  siDuckdb,
  siSnowflake,
  siClickhouse,
  siCockroachlabs,
  siNeo4j,
  siQdrant,
  siApacheairflow,

  // ML, AI & Data Science
  siNumpy,
  siPandas,
  siPolars,
  siScipy,
  siPlotly,
  siScikitlearn,
  siPytorch,
  siTensorflow,
  siKeras,
  siHuggingface,
  siGooglegemini,
  siAnthropic,
  siOllama,
  siVllm,
  siLangchain,
  siModelcontextprotocol,
  siJupyter,
  siGooglecolab,
  siAnaconda,
  siMlflow,
  siWeightsandbiases,
  siOpencv,
  siApachespark,
  siApachehadoop,
  siDatabricks,
  siRay,
  siStreamlit,
  siGradio,

  // Cloud, DevOps & Infra
  siDocker,
  siKubernetes,
  siHelm,
  siTerraform,
  siAnsible,
  siArgo,
  siIstio,
  siPrometheus,
  siGrafana,
  siOpentelemetry,
  siSentry,
  siDatadog,
  siGithub,
  siGitlab,
  siGit,
  siGithubactions,
  siLinux,
  siDebian,
  siUbuntu,
  siNginx,
  siCaddy,
  siTraefikproxy,
  siCloudflare,
  siCloudflareworkers,
  siVercel,
  siNetlify,
  siRailway,
  siRender,
  siFlydotio,
  siGooglecloud,

  // Design, UI & Web Standards
  siFigma,
  siSketch,
  siStorybook,
  siMaterialdesign,
  siRadixui,
  siShadcnui,
  siLucide,
  siMdnwebdocs,
  siGooglechrome,
  siFirefox,
  siBlender,
  siMarkdown,
  siMdx,

  // Security
  siOwasp,
  siAuth0,
  siJsonwebtokens,
  siLetsencrypt,
  siSnyk,
  siWireshark,
  siKalilinux,
  siVault,

  // Testing & Tooling
  siJest,
  siVitest,
  siTestinglibrary,
  siCypress,
  siEslint,
  siPrettier,
  siBiome,
  siZod,
  siPnpm,
  siNpm,
  siYarn,
  siTurborepo,
  siNx,
];

/** Curated map of Simple Icons slug -> SVG path and brand metadata (zero CDN fetches). */
export const ICON_REGISTRY: Readonly<Record<string, IconEntry>> = Object.freeze(
  CURATED_SIMPLE_ICONS.reduce<Record<string, IconEntry>>((acc, icon) => {
    acc[icon.slug] = Object.freeze({
      slug: icon.slug,
      title: icon.title,
      hex: `#${icon.hex.toUpperCase()}`,
      svgPath: icon.path,
    });
    return acc;
  }, {}),
);

const DEFAULT_LIGHT_SURFACE = "#FFFFFF";
const DEFAULT_DARK_SURFACE = "#201d1d";
const MONO_INK_DARK = "#18181B";
const ON_DARK_INK_LIGHT = "#FDFCFC";

/** WCAG 2.1 minimum contrast ratio for graphical objects / UI icons (1.4.11). */
export const MIN_ICON_CONTRAST_RATIO = 3.0;

/** Exact luminance crossover where contrast with `#000000` equals contrast with `#FFFFFF`. */
const DARK_SURFACE_LUMINANCE_THRESHOLD = 0.1791;

function normalizeHex(hex: string): [number, number, number] | null {
  const cleaned = hex.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const r = parseInt(cleaned[0] + cleaned[0], 16);
    const g = parseInt(cleaned[1] + cleaned[1], 16);
    const b = parseInt(cleaned[2] + cleaned[2], 16);
    return [r, g, b];
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    const r = parseInt(cleaned.slice(0, 2), 16);
    const g = parseInt(cleaned.slice(2, 4), 16);
    const b = parseInt(cleaned.slice(4, 6), 16);
    return [r, g, b];
  }
  return null;
}

function linearizeChannel(channelByte: number): number {
  const srgb = channelByte / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

/** Computes WCAG 2.1 relative luminance in `[0, 1]` for a hex color string. */
export function computeRelativeLuminance(hex: string): number {
  const rgb = normalizeHex(hex);
  if (!rgb) return 1;
  const [r, g, b] = rgb;
  return (
    0.2126 * linearizeChannel(r) +
    0.7152 * linearizeChannel(g) +
    0.0722 * linearizeChannel(b)
  );
}

/** Computes WCAG 2.1 contrast ratio in `[1, 21]` between two hex colors. */
export function computeContrastRatio(hexA: string, hexB: string): number {
  const lumA = computeRelativeLuminance(hexA);
  const lumB = computeRelativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

export function isDarkSurface(surfaceHex: string): boolean {
  return computeRelativeLuminance(surfaceHex) < DARK_SURFACE_LUMINANCE_THRESHOLD;
}

export interface ResolvedIconColor {
  effectiveVariant: IconVariant;
  fill: string;
}

/**
 * Computes the icon color and effective variant (`"color" | "mono" | "onDark"`).
 * If `variant === "color"` and the brand color lacks >= 3.0:1 WCAG contrast
 * against `surfaceHex`, automatically switches to `"mono"` (on light surfaces)
 * or `"onDark"` (on dark surfaces).
 */
export function resolveIconColor(params: {
  brandHex: string;
  variant?: IconVariant;
  surfaceHex?: string;
}): ResolvedIconColor {
  const requested = params.variant ?? "color";

  if (requested === "onDark") {
    return { effectiveVariant: "onDark", fill: ON_DARK_INK_LIGHT };
  }

  const surface = params.surfaceHex ?? DEFAULT_LIGHT_SURFACE;
  const darkBg = isDarkSurface(surface);

  if (requested === "mono") {
    return darkBg
      ? { effectiveVariant: "onDark", fill: ON_DARK_INK_LIGHT }
      : { effectiveVariant: "mono", fill: MONO_INK_DARK };
  }

  const ratio = computeContrastRatio(params.brandHex, surface);
  if (ratio >= MIN_ICON_CONTRAST_RATIO) {
    return { effectiveVariant: "color", fill: params.brandHex };
  }

  return darkBg
    ? { effectiveVariant: "onDark", fill: ON_DARK_INK_LIGHT }
    : { effectiveVariant: "mono", fill: MONO_INK_DARK };
}

/** Returns the default high-contrast stroke color when rendering non-brand fallback icons. */
export function resolveFallbackInk(
  variant: IconVariant = "color",
  surfaceHex?: string,
): ResolvedIconColor {
  const surface =
    surfaceHex ?? (variant === "onDark" ? DEFAULT_DARK_SURFACE : DEFAULT_LIGHT_SURFACE);

  if (variant === "onDark" || isDarkSurface(surface)) {
    return { effectiveVariant: "onDark", fill: ON_DARK_INK_LIGHT };
  }

  return { effectiveVariant: "mono", fill: MONO_INK_DARK };
}

const SOFT_BADGE_PALETTE: ReadonlyArray<{
  lightBg: string;
  lightFg: string;
  darkBg: string;
  darkFg: string;
}> = [
  { lightBg: "#EFF6FF", lightFg: "#1D4ED8", darkBg: "#1E293B", darkFg: "#93C5FD" },
  { lightBg: "#ECFDF5", lightFg: "#047857", darkBg: "#16302B", darkFg: "#6EE7B7" },
  { lightBg: "#FFFBEB", lightFg: "#B45309", darkBg: "#332514", darkFg: "#FCD34D" },
  { lightBg: "#F4F4F5", lightFg: "#27272A", darkBg: "#302C2C", darkFg: "#E4E4E7" },
  { lightBg: "#F0FDF4", lightFg: "#15803D", darkBg: "#192D21", darkFg: "#86EFAC" },
  { lightBg: "#F0F9FF", lightFg: "#0369A1", darkBg: "#172A3A", darkFg: "#7DD3FC" },
];

export function hashTitle(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Extracts 1-2 uppercase initials from a module or path title for monogram badges. */
export function extractMonogramInitials(title?: string | null): string {
  const cleaned = (title ?? "").trim();
  if (!cleaned) return "M";

  const words = cleaned.match(/[A-Za-z0-9]+/g);
  if (!words || words.length === 0) return "M";

  if (words.length === 1) {
    return words[0].slice(0, Math.min(2, words[0].length)).toUpperCase();
  }

  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

/** Computes a deterministic high-contrast soft badge palette from a title hash. */
export function resolveMonogramStyle(
  title: string,
  variant: IconVariant = "color",
  surfaceHex?: string,
): { initials: string; backgroundColor: string; color: string; effectiveVariant: IconVariant } {
  const key = title.trim() || "Module";
  const bucket = SOFT_BADGE_PALETTE[hashTitle(key.toLowerCase()) % SOFT_BADGE_PALETTE.length];
  const surface =
    surfaceHex ?? (variant === "onDark" ? DEFAULT_DARK_SURFACE : DEFAULT_LIGHT_SURFACE);
  const dark = variant === "onDark" || isDarkSurface(surface);

  return {
    initials: extractMonogramInitials(key),
    backgroundColor: dark ? bucket.darkBg : bucket.lightBg,
    color: dark ? bucket.darkFg : bucket.lightFg,
    effectiveVariant: dark ? "onDark" : "mono",
  };
}
