import { z } from "zod";
import {
  PaperSchema,
  isHttpsUrl,
  stripControlChars,
  type LearningNode,
  type LearningPath,
  type Paper,
  type SkillLevel,
} from "../schemas/index.js";

export const DEFAULT_PAPER_TIMEOUT_MS = 4_000;
export const PAPER_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
export const PAPER_CONCURRENCY = 2;
export const MAX_ENRICHED_MODULES = 3;
export const MAX_PAPERS_PER_MODULE = 3;
export const PAPER_LOOKBACK_YEARS = 10;
export const FOUNDATIONAL_CITATION_THRESHOLD = 500;
const MAX_CACHE_ENTRIES = 250;

const RESEARCH_TOPIC_PATTERNS: RegExp[] = [
  /\bmachine learning\b/i,
  /\bdeep learning\b/i,
  /\bneural\b/i,
  /\btransformer(s)?\b/i,
  /\b(llm|nlp|computer vision|reinforcement learning|bayesian)\b/i,
  /\bdistributed systems?\b/i,
  /\bconsensus\b/i,
  /\bcryptograph(y|ic)\b/i,
  /\bcompiler(s)?\b/i,
  /\bformal verification\b/i,
  /\bquantum\b/i,
  /\bbioinformatics\b/i,
  /\brobotics\b/i,
  /\bresearch\b/i,
  /\bpapers?\b/i,
  /\bliterature\b/i,
  /\barxiv\b/i,
  /\balgorithms?\b/i,
  /\bdata science\b/i,
  /\bartificial intelligence\b/i,
];

export function isResearchOrientedTopic(topic: string, goal = ""): boolean {
  const combined = `${topic} ${goal}`;
  return RESEARCH_TOPIC_PATTERNS.some((pattern) => pattern.test(combined));
}

/**
 * Papers never appear for beginner paths.
 * They run only when level === "advanced" or when an intermediate topic is research-oriented.
 */
export function shouldEnrichWithPapers(
  level: SkillLevel,
  topic: string,
  goal = ""
): boolean {
  if (level === "beginner") {
    return false;
  }
  if (level === "advanced") {
    return true;
  }
  return isResearchOrientedTopic(topic, goal);
}

function computeNodeLayers(nodes: LearningNode[]): Map<string, number> {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const memo = new Map<string, number>();
  const visiting = new Set<string>();

  function getLayer(id: string): number {
    const cached = memo.get(id);
    if (cached !== undefined) return cached;
    if (visiting.has(id)) return 0;
    visiting.add(id);

    const node = byId.get(id);
    let maxParent = -1;
    if (node) {
      for (const prereqId of node.prerequisites) {
        if (byId.has(prereqId)) {
          maxParent = Math.max(maxParent, getLayer(prereqId));
        }
      }
    }

    visiting.delete(id);
    const layer = maxParent + 1;
    memo.set(id, layer);
    return layer;
  }

  for (const node of nodes) {
    getLayer(node.id);
  }
  return memo;
}

/**
 * Selects up to 3 modules from the highest topological layer(s), prioritizing final-layer modules.
 */
export function selectFinalLayerModules(
  nodes: LearningNode[],
  maxModules = MAX_ENRICHED_MODULES
): LearningNode[] {
  const layers = computeNodeLayers(nodes);
  return nodes
    .map((node, index) => ({
      node,
      index,
      layer: layers.get(node.id) ?? 0,
    }))
    .filter((item) => !item.node.isRemedial)
    .sort((a, b) => b.layer - a.layer || b.index - a.index)
    .slice(0, maxModules)
    .map((item) => item.node);
}

const SemanticScholarPaperRawSchema = z.object({
  paperId: z.string().optional(),
  title: z.string().nullable().optional(),
  url: z.string().nullable().optional(),
  year: z.number().int().nullable().optional(),
  venue: z.string().nullable().optional(),
  citationCount: z.number().int().nonnegative().nullable().optional(),
  authors: z
    .array(
      z.object({
        authorId: z.string().nullable().optional(),
        name: z.string().nullable().optional(),
      })
    )
    .nullable()
    .optional(),
  openAccessPdf: z
    .object({
      url: z.string().nullable().optional(),
      status: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
});

const SemanticScholarResponseSchema = z.object({
  data: z.array(SemanticScholarPaperRawSchema),
});

const OpenAlexWorkRawSchema = z.object({
  id: z.string().nullable().optional(),
  doi: z.string().nullable().optional(),
  title: z.string().nullable().optional(),
  display_name: z.string().nullable().optional(),
  publication_year: z.number().int().nullable().optional(),
  cited_by_count: z.number().int().nonnegative().nullable().optional(),
  authorships: z
    .array(
      z.object({
        raw_author_name: z.string().nullable().optional(),
        author: z
          .object({
            display_name: z.string().nullable().optional(),
          })
          .nullable()
          .optional(),
      })
    )
    .nullable()
    .optional(),
  primary_location: z
    .object({
      landing_page_url: z.string().nullable().optional(),
      pdf_url: z.string().nullable().optional(),
      source: z
        .object({
          display_name: z.string().nullable().optional(),
        })
        .nullable()
        .optional(),
    })
    .nullable()
    .optional(),
});

const OpenAlexResponseSchema = z.object({
  results: z.array(OpenAlexWorkRawSchema),
});

interface RankedCandidate {
  paper: Paper;
  rankIndex: number;
}

function firstValidHttpsUrl(candidates: Array<string | null | undefined>): string | null {
  for (const raw of candidates) {
    if (typeof raw !== "string") continue;
    const cleaned = stripControlChars(raw);
    if (cleaned && isHttpsUrl(cleaned)) {
      return cleaned;
    }
  }
  return null;
}

function buildValidatedPaper(input: {
  title: string | null | undefined;
  authors: string[];
  year: number | null | undefined;
  venue?: string | null;
  url: string | null;
  citationCount?: number | null;
}): Paper | null {
  if (!input.url || typeof input.year !== "number") {
    return null;
  }

  const cleanTitle = stripControlChars(input.title ?? "").slice(0, 240);
  const cleanAuthors = input.authors
    .map((name) => stripControlChars(name).slice(0, 100))
    .filter((name) => name.length > 0)
    .slice(0, 3);

  if (!cleanTitle || cleanAuthors.length === 0) {
    return null;
  }

  const cleanVenue = input.venue
    ? stripControlChars(input.venue).slice(0, 160)
    : "";

  const parsed = PaperSchema.safeParse({
    title: cleanTitle,
    authors: cleanAuthors,
    year: input.year,
    ...(cleanVenue ? { venue: cleanVenue } : {}),
    url: input.url,
    ...(typeof input.citationCount === "number" && input.citationCount >= 0
      ? { citationCount: input.citationCount }
      : {}),
  });

  return parsed.success ? parsed.data : null;
}

/**
 * Filters to papers published in the last 10 years (or foundational >= 500 citations),
 * deduplicates, and sorts by balanced relevance rank + citation count (max 3).
 */
export function selectAndRankPapers(
  candidates: RankedCandidate[],
  currentYear = new Date().getFullYear(),
  maxPapers = MAX_PAPERS_PER_MODULE
): Paper[] {
  const cutoffYear = currentYear - PAPER_LOOKBACK_YEARS;

  const eligible = candidates.filter(({ paper }) => {
    const isRecent = paper.year >= cutoffYear;
    const isFoundational =
      (paper.citationCount ?? 0) >= FOUNDATIONAL_CITATION_THRESHOLD;
    return isRecent || isFoundational;
  });

  const scored = eligible.map(({ paper, rankIndex }) => {
    const relevanceScore = 1 / (1 + Math.max(0, rankIndex));
    const citationScore = Math.min(
      1,
      Math.log10(1 + (paper.citationCount ?? 0)) / 4.5
    );
    const totalScore = relevanceScore * 0.55 + citationScore * 0.45;
    return { paper, totalScore };
  });

  scored.sort((a, b) => {
    if (Math.abs(b.totalScore - a.totalScore) > 1e-6) {
      return b.totalScore - a.totalScore;
    }
    return (b.paper.citationCount ?? 0) - (a.paper.citationCount ?? 0);
  });

  const seenTitles = new Set<string>();
  const seenUrls = new Set<string>();
  const selected: Paper[] = [];

  for (const { paper } of scored) {
    const normTitle = paper.title.toLowerCase();
    if (seenTitles.has(normTitle) || seenUrls.has(paper.url)) {
      continue;
    }
    seenTitles.add(normTitle);
    seenUrls.add(paper.url);
    selected.push(paper);
    if (selected.length >= maxPapers) {
      break;
    }
  }

  return selected;
}

async function fetchJsonWithTimeout(
  fetcher: typeof fetch,
  url: string,
  headers: Record<string, string>,
  timeoutMs: number
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(new Error(`Paper lookup timed out after ${timeoutMs}ms`));
  }, timeoutMs);

  try {
    const response = await fetcher(url, {
      method: "GET",
      headers,
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Paper API returned HTTP ${response.status}`);
    }

    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchFromSemanticScholar(
  query: string,
  options: {
    fetcher: typeof fetch;
    apiKey?: string;
    timeoutMs: number;
    currentYear: number;
  }
): Promise<Paper[]> {
  const params = new URLSearchParams({
    query,
    limit: "10",
    fields: "title,authors,year,venue,citationCount,url,openAccessPdf",
  });
  const url = `https://api.semanticscholar.org/graph/v1/paper/search?${params.toString()}`;
  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (options.apiKey) {
    headers["x-api-key"] = options.apiKey;
  }

  const json = await fetchJsonWithTimeout(
    options.fetcher,
    url,
    headers,
    options.timeoutMs
  );
  const parsed = SemanticScholarResponseSchema.safeParse(json);
  if (!parsed.success) {
    throw new Error("Malformed Semantic Scholar response");
  }

  const candidates: RankedCandidate[] = [];
  parsed.data.data.forEach((raw, rankIndex) => {
    const paperUrl = firstValidHttpsUrl([
      raw.openAccessPdf?.url,
      raw.url,
    ]);
    const authorNames = (raw.authors ?? []).map((a) => a.name ?? "");
    const paper = buildValidatedPaper({
      title: raw.title,
      authors: authorNames,
      year: raw.year,
      venue: raw.venue,
      url: paperUrl,
      citationCount: raw.citationCount,
    });
    if (paper) {
      candidates.push({ paper, rankIndex });
    }
  });

  return selectAndRankPapers(candidates, options.currentYear);
}

export async function fetchFromOpenAlex(
  query: string,
  options: {
    fetcher: typeof fetch;
    mailto?: string;
    timeoutMs: number;
    currentYear: number;
  }
): Promise<Paper[]> {
  const params = new URLSearchParams({
    search: query,
    per_page: "10",
    sort: "relevance_score:desc",
    select:
      "id,doi,title,display_name,publication_year,cited_by_count,authorships,primary_location",
  });
  if (options.mailto) {
    params.set("mailto", options.mailto);
  }

  const url = `https://api.openalex.org/works?${params.toString()}`;
  const headers: Record<string, string> = {
    Accept: "application/json",
    "User-Agent": "PersonalizedLearningPathGenerator/1.0",
  };

  const json = await fetchJsonWithTimeout(
    options.fetcher,
    url,
    headers,
    options.timeoutMs
  );
  const parsed = OpenAlexResponseSchema.safeParse(json);
  if (!parsed.success) {
    throw new Error("Malformed OpenAlex response");
  }

  const candidates: RankedCandidate[] = [];
  parsed.data.results.forEach((raw, rankIndex) => {
    const paperUrl = firstValidHttpsUrl([
      raw.primary_location?.pdf_url,
      raw.primary_location?.landing_page_url,
      raw.doi,
      raw.id,
    ]);
    const authorNames = (raw.authorships ?? []).map(
      (a) => a.author?.display_name ?? a.raw_author_name ?? ""
    );
    const paper = buildValidatedPaper({
      title: raw.title ?? raw.display_name,
      authors: authorNames,
      year: raw.publication_year,
      venue: raw.primary_location?.source?.display_name,
      url: paperUrl,
      citationCount: raw.cited_by_count,
    });
    if (paper) {
      candidates.push({ paper, rankIndex });
    }
  });

  return selectAndRankPapers(candidates, options.currentYear);
}

async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  if (items.length === 0) return [];
  const results: R[] = new Array(items.length);
  let nextIndex = 0;

  async function runWorker() {
    while (nextIndex < items.length) {
      const idx = nextIndex++;
      results[idx] = await worker(items[idx]);
    }
  }

  const workerCount = Math.min(Math.max(1, concurrency), items.length);
  await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
  return results;
}

export interface PapersServiceOptions {
  fetcher?: typeof fetch;
  apiKey?: () => string | undefined;
  mailto?: () => string | undefined;
  timeoutMs?: number;
  ttlMs?: number;
  concurrency?: number;
  now?: () => number;
  currentYear?: () => number;
}

interface CacheEntry {
  papers: Paper[];
  expiresAt: number;
}

export function createPapersService(options: PapersServiceOptions = {}) {
  const fetcher = options.fetcher ?? globalThis.fetch;
  const getApiKey =
    options.apiKey ?? (() => process.env.SEMANTIC_SCHOLAR_API_KEY?.trim());
  const getMailto =
    options.mailto ?? (() => process.env.OPENALEX_MAILTO?.trim());
  const timeoutMs = options.timeoutMs ?? DEFAULT_PAPER_TIMEOUT_MS;
  const ttlMs = options.ttlMs ?? PAPER_CACHE_TTL_MS;
  const concurrency = options.concurrency ?? PAPER_CONCURRENCY;
  const now = options.now ?? (() => Date.now());
  const getCurrentYear =
    options.currentYear ?? (() => new Date(now()).getFullYear());

  const cache = new Map<string, CacheEntry>();

  function getCached(cacheKey: string): Paper[] | null {
    const entry = cache.get(cacheKey);
    if (!entry) return null;
    if (entry.expiresAt <= now()) {
      cache.delete(cacheKey);
      return null;
    }
    return entry.papers;
  }

  function setCached(cacheKey: string, papers: Paper[]): void {
    if (cache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey !== undefined) {
        cache.delete(oldestKey);
      }
    }
    cache.set(cacheKey, {
      papers,
      expiresAt: now() + ttlMs,
    });
  }

  async function findPapersForModule(
    topic: string,
    moduleTitle: string
  ): Promise<Paper[]> {
    const cleanQuery = stripControlChars(`${topic} ${moduleTitle}`).slice(
      0,
      180
    );
    if (!cleanQuery) return [];

    const cacheKey = cleanQuery.toLowerCase();
    const cached = getCached(cacheKey);
    if (cached) {
      return cached;
    }

    const currentYear = getCurrentYear();
    const apiKey = getApiKey();
    const mailto = getMailto();

    let papers: Paper[] = [];
    try {
      papers = await fetchFromSemanticScholar(cleanQuery, {
        fetcher,
        apiKey,
        timeoutMs,
        currentYear,
      });
    } catch {
      papers = [];
    }

    if (papers.length === 0) {
      try {
        papers = await fetchFromOpenAlex(cleanQuery, {
          fetcher,
          mailto,
          timeoutMs,
          currentYear,
        });
      } catch {
        papers = [];
      }
    }

    if (papers.length > 0) {
      setCached(cacheKey, papers);
    }

    return papers;
  }

  async function enrichPath(
    path: LearningPath,
    goal = "",
    effectiveLevel: SkillLevel = path.level
  ): Promise<LearningPath> {
    if (!shouldEnrichWithPapers(effectiveLevel, path.topic, goal)) {
      return path;
    }

    const targetModules = selectFinalLayerModules(path.nodes);
    if (targetModules.length === 0) {
      return path;
    }

    try {
      const enrichedList = await mapWithConcurrency(
        targetModules,
        concurrency,
        async (node) => ({
          nodeId: node.id,
          papers: await findPapersForModule(path.topic, node.title),
        })
      );

      const papersByNodeId = new Map<string, Paper[]>();
      for (const item of enrichedList) {
        if (item.papers.length > 0) {
          papersByNodeId.set(item.nodeId, item.papers);
        }
      }

      if (papersByNodeId.size === 0) {
        return path;
      }

      return {
        ...path,
        nodes: path.nodes.map((node) => {
          const papers = papersByNodeId.get(node.id);
          return papers ? { ...node, papers } : node;
        }),
      };
    } catch {
      // Never block generation if academic paper enrichment fails.
      return path;
    }
  }

  return {
    findPapersForModule,
    enrichPath,
  };
}

export type PapersService = ReturnType<typeof createPapersService>;
