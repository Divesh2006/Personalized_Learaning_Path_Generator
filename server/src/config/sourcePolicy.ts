export interface SourcePolicyConfig {
  deniedDomains: readonly string[];
  preferredDomains: readonly string[];
  reputableCourseDomains: readonly string[];
}

export const DEFAULT_SOURCE_POLICY: SourcePolicyConfig = {
  deniedDomains: [
    // Social media & short-form feeds
    "facebook.com",
    "fb.com",
    "instagram.com",
    "tiktok.com",
    "twitter.com",
    "x.com",
    "threads.net",
    "reddit.com",
    "pinterest.com",
    "tumblr.com",
    "linkedin.com",
    "discord.com",
    // Low-quality Q&A / homework mills / SEO scraper aggregators
    "quora.com",
    "chegg.com",
    "coursehero.com",
    "studocu.com",
    "brainly.com",
    "answers.com",
    "slideshare.net",
    "scribd.com",
    "wikihow.com",
    "javatpoint.com",
    "tutorialspoint.com",
    "sanfoundry.com",
    "w3schools.com",
    // Link shorteners
    "bit.ly",
    "t.co",
    "tinyurl.com",
  ],
  preferredDomains: [
    // Official documentation, standards bodies & reference portals
    "developer.mozilla.org",
    "web.dev",
    "react.dev",
    "nodejs.org",
    "typescriptlang.org",
    "python.org",
    "docs.python.org",
    "numpy.org",
    "pandas.pydata.org",
    "scikit-learn.org",
    "pytorch.org",
    "tensorflow.org",
    "postgresql.org",
    "kubernetes.io",
    "docker.com",
    "docs.docker.com",
    "rust-lang.org",
    "doc.rust-lang.org",
    "go.dev",
    "w3.org",
    "ietf.org",
    "owasp.org",
    "tailwindcss.com",
    "vite.dev",
    "nextjs.org",
    "expressjs.com",
    "git-scm.com",
    "learn.microsoft.com",
    "developers.google.com",
    "cloud.google.com",
    "aws.amazon.com",
    "m3.material.io",
    "help.figma.com",
    "arxiv.org",
    "distill.pub",
    "nngroup.com",
    "martinfowler.com",
    "javascript.info",
  ],
  reputableCourseDomains: [
    "freecodecamp.org",
    "khanacademy.org",
    "coursera.org",
    "edx.org",
    "ocw.mit.edu",
    "missing.csail.mit.edu",
    "cs50.harvard.edu",
    "roadmap.sh",
    "eloquentjavascript.net",
    "stanford.edu",
    "mit.edu",
    "berkeley.edu",
    "cmu.edu",
  ],
};

export interface CuratedSource {
  id: string;
  title: string;
  url: string;
  domain: string;
  score: number;
}

export interface RawGroundingSource {
  url: string;
  title?: string;
  domain?: string;
}

export function normalizeHostname(host: string): string {
  return host.trim().toLowerCase().replace(/^www\./, "").replace(/\.$/, "");
}

export function matchesDomainRule(
  domain: string,
  rules: readonly string[]
): boolean {
  const normalized = normalizeHostname(domain);
  if (!normalized) return false;
  return rules.some((rule) => {
    const cleanRule = normalizeHostname(rule);
    return normalized === cleanRule || normalized.endsWith(`.${cleanRule}`);
  });
}

function looksLikeDomainToken(value: string): boolean {
  const trimmed = normalizeHostname(value);
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(trimmed) && !trimmed.includes(" ");
}

/**
 * Extracts a normalized domain from explicit metadata, title fallback when URL is a
 * Gemini grounding redirect, or the URL hostname itself.
 */
export function extractSourceDomain(
  rawUrl: string,
  explicitDomain?: string,
  title?: string
): string {
  if (explicitDomain && looksLikeDomainToken(explicitDomain)) {
    return normalizeHostname(explicitDomain);
  }

  try {
    const parsed = new URL(rawUrl.trim());
    const host = normalizeHostname(parsed.hostname);
    if (
      host === "vertexaisearch.cloud.google.com" &&
      title &&
      looksLikeDomainToken(title)
    ) {
      return normalizeHostname(title);
    }
    return host;
  } catch {
    return "";
  }
}

export function isDomainAllowed(
  domain: string,
  policy: SourcePolicyConfig = DEFAULT_SOURCE_POLICY
): boolean {
  const normalized = normalizeHostname(domain);
  if (!normalized) return false;
  return !matchesDomainRule(normalized, policy.deniedDomains);
}

/**
 * Assigns a deterministic quality score so official docs, university pages,
 * MDN-style references, and reputable courses rank ahead of generic pages.
 */
export function scoreSourceQuality(
  domain: string,
  title = "",
  policy: SourcePolicyConfig = DEFAULT_SOURCE_POLICY
): number {
  const normalized = normalizeHostname(domain);
  if (!normalized || !isDomainAllowed(normalized, policy)) {
    return -100;
  }

  let score = 10;

  if (matchesDomainRule(normalized, policy.preferredDomains)) {
    score += 50;
  }
  if (matchesDomainRule(normalized, policy.reputableCourseDomains)) {
    score += 40;
  }
  if (normalized.endsWith(".edu") || /\.edu\.[a-z]{2}$/.test(normalized)) {
    score += 35;
  }
  if (normalized.endsWith(".gov") || normalized.endsWith(".org")) {
    score += 20;
  }
  if (normalized.startsWith("docs.") || normalized.startsWith("developer.")) {
    score += 20;
  }
  if (/official|documentation|docs|guide|tutorial|reference|course/i.test(title)) {
    score += 8;
  }

  return score;
}

export function canonicalizeUrlForDedup(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl.trim());
    parsed.hash = "";
    const pathname =
      parsed.pathname.length > 1 ? parsed.pathname.replace(/\/+$/, "") : "/";
    parsed.pathname = pathname;
    return parsed.toString();
  } catch {
    return rawUrl.trim();
  }
}

/**
 * Deduplicates by canonical URL, filters denied domains, ranks by source quality,
 * and keeps up to `maxSources` (default 15).
 */
export function curateGroundingSources(
  rawSources: RawGroundingSource[],
  maxSources = 15,
  policy: SourcePolicyConfig = DEFAULT_SOURCE_POLICY
): CuratedSource[] {
  const seenUrls = new Set<string>();
  const scored: Array<{
    title: string;
    url: string;
    domain: string;
    score: number;
    order: number;
  }> = [];

  rawSources.forEach((raw, index) => {
    const trimmedUrl = raw.url?.trim();
    if (!trimmedUrl) return;

    let parsed: URL;
    try {
      parsed = new URL(trimmedUrl);
    } catch {
      return;
    }

    if (
      (parsed.protocol !== "http:" && parsed.protocol !== "https:") ||
      !parsed.hostname
    ) {
      return;
    }

    const dedupKey = canonicalizeUrlForDedup(trimmedUrl);
    if (seenUrls.has(dedupKey)) return;
    seenUrls.add(dedupKey);

    const cleanTitle = (raw.title ?? "").trim() || parsed.hostname;
    const domain = extractSourceDomain(trimmedUrl, raw.domain, cleanTitle);

    if (!isDomainAllowed(domain, policy)) {
      return;
    }

    const score = scoreSourceQuality(domain, cleanTitle, policy);
    scored.push({
      title: cleanTitle.slice(0, 200),
      url: trimmedUrl,
      domain,
      score,
      order: index,
    });
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.order - b.order;
  });

  return scored.slice(0, maxSources).map((item, idx) => ({
    id: `src-${idx + 1}`,
    title: item.title,
    url: item.url,
    domain: item.domain,
    score: item.score,
  }));
}
