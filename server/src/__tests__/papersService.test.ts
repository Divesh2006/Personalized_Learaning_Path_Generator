import { describe, expect, it, vi } from "vitest";
import { MACHINE_LEARNING_PATH } from "../data/fallbackPaths.js";
import type { LearningPath } from "../schemas/index.js";
import { createCurriculumService } from "../services/curriculumService.js";
import {
  PAPER_CACHE_TTL_MS,
  createPapersService,
  selectFinalLayerModules,
  shouldEnrichWithPapers,
} from "../services/papersService.js";

function makePathWithLevel(level: LearningPath["level"]): LearningPath {
  return {
    ...structuredClone(MACHINE_LEARNING_PATH),
    level,
  };
}

function makeSemanticScholarPayload(
  papers: Array<{
    title?: string;
    year?: number;
    venue?: string;
    citationCount?: number;
    url?: string;
    openAccessPdf?: { url?: string } | null;
    authors?: Array<{ name?: string }>;
  }>
) {
  return {
    total: papers.length,
    offset: 0,
    data: papers,
  };
}

function makeOpenAlexPayload(
  works: Array<{
    id?: string;
    doi?: string;
    title?: string;
    display_name?: string;
    publication_year?: number;
    cited_by_count?: number;
    authorships?: Array<{ author?: { display_name?: string } }>;
    primary_location?: {
      landing_page_url?: string;
      pdf_url?: string | null;
      source?: { display_name?: string };
    };
  }>
) {
  return { results: works };
}

describe("papersService", () => {
  it("never enriches beginner paths, even on research-oriented topics", async () => {
    const fetcher = vi.fn();
    const service = createPapersService({ fetcher });

    expect(
      shouldEnrichWithPapers("beginner", "Machine Learning", "Learn transformers")
    ).toBe(false);
    expect(
      shouldEnrichWithPapers("intermediate", "Machine Learning", "")
    ).toBe(true);
    expect(
      shouldEnrichWithPapers("intermediate", "CSS Grid Layouts", "")
    ).toBe(false);
    expect(
      shouldEnrichWithPapers("advanced", "Web Accessibility", "")
    ).toBe(true);

    const beginnerPath = makePathWithLevel("beginner");
    const result = await service.enrichPath(beginnerPath, "Study neural networks");

    expect(fetcher).not.toHaveBeenCalled();
    expect(result.nodes.every((n) => n.papers === undefined)).toBe(true);
  });

  it("enriches at most 3 final-layer modules, enforces 10-year/foundational filter, max 3 authors/papers, and https-only URLs", async () => {
    const currentYear = 2026;
    const requestedUrls: string[] = [];
    const seenHeaders: Array<Record<string, string>> = [];

    const fetcher = vi.fn().mockImplementation(async (url: string, init?: RequestInit) => {
      requestedUrls.push(url);
      seenHeaders.push((init?.headers ?? {}) as Record<string, string>);
      return {
        ok: true,
        status: 200,
        json: async () =>
          makeSemanticScholarPayload([
            {
              title: "Attention Is\x00 All You Need\n",
              year: 2017,
              venue: "NeurIPS",
              citationCount: 95000,
              url: "https://www.semanticscholar.org/paper/attention",
              openAccessPdf: { url: "https://arxiv.org/pdf/1706.03762.pdf" },
              authors: [
                { name: "Ashish Vaswani" },
                { name: "Noam Shazeer" },
                { name: "Niki Parmar" },
                { name: "Jakob Uszkoreit" }, // 4th author should be sliced to max 3
              ],
            },
            {
              title: "Foundational Early Paper",
              year: 2010, // > 10 years old, kept because citationCount >= 500
              venue: "JMLR",
              citationCount: 2500,
              url: "https://jmlr.org/papers/v11/foundational.html",
              authors: [{ name: "A. Researcher" }],
            },
            {
              title: "Obsolete Low-Citation Note",
              year: 2005, // > 10 years old AND < 500 citations -> filtered out
              venue: "Workshop",
              citationCount: 12,
              url: "https://example.com/old-note",
              authors: [{ name: "B. Author" }],
            },
            {
              title: "Insecure HTTP Paper",
              year: 2024,
              url: "http://insecure.example.com/paper.pdf", // http:// blocked
              authors: [{ name: "C. Author" }],
            },
            {
              title: "Recent Scaling Laws",
              year: 2024,
              venue: "ICML",
              citationCount: 320,
              url: "https://arxiv.org/abs/2401.00001",
              authors: [{ name: "D. Author" }],
            },
            {
              title: "Fourth Eligible Paper",
              year: 2025,
              venue: "ICLR",
              citationCount: 80,
              url: "https://arxiv.org/abs/2501.00002",
              authors: [{ name: "E. Author" }],
            },
          ]),
      };
    });

    const service = createPapersService({
      fetcher: fetcher as unknown as typeof fetch,
      apiKey: () => "s2-secret-key",
      currentYear: () => currentYear,
    });

    const advancedPath = makePathWithLevel("advanced");
    const finalIds = selectFinalLayerModules(advancedPath.nodes).map((n) => n.id);
    expect(finalIds).toHaveLength(3);

    const enriched = await service.enrichPath(advancedPath);
    expect(seenHeaders[0]["x-api-key"]).toBe("s2-secret-key");

    const enrichedModules = enriched.nodes.filter((n) => n.papers && n.papers.length > 0);
    expect(enrichedModules.map((n) => n.id).sort()).toEqual([...finalIds].sort());

    for (const mod of enrichedModules) {
      expect(mod.papers!.length).toBe(3);
      expect(
        mod.papers!.some((p) => p.title.includes("Obsolete Low-Citation Note"))
      ).toBe(false);
      expect(
        mod.papers!.some((p) => p.title.includes("Insecure HTTP Paper"))
      ).toBe(false);
      for (const paper of mod.papers!) {
        expect(paper.url.startsWith("https://")).toBe(true);
        expect(paper.authors.length).toBeLessThanOrEqual(3);
        expect(paper.title).not.toMatch(/[\u0000-\u001F]/);
      }
    }
  });

  it("handles Semantic Scholar 429 by falling back to OpenAlex, and skips silently if both return 429", async () => {
    const fetcher = vi.fn().mockImplementation(async (url: string) => {
      if (url.startsWith("https://api.semanticscholar.org/")) {
        return { ok: false, status: 429, json: async () => ({}) };
      }
      if (url.startsWith("https://api.openalex.org/")) {
        return {
          ok: true,
          status: 200,
          json: async () =>
            makeOpenAlexPayload([
              {
                id: "https://openalex.org/W123",
                doi: "https://doi.org/10.1000/test-doi",
                display_name: "OpenAlex Fallback Survey",
                publication_year: 2024,
                cited_by_count: 180,
                authorships: [
                  { author: { display_name: "Ada Lovelace" } },
                  { author: { display_name: "Alan Turing" } },
                ],
                primary_location: {
                  landing_page_url: "https://doi.org/10.1000/test-doi",
                  source: { display_name: "Nature Machine Intelligence" },
                },
              },
            ]),
        };
      }
      throw new Error(`Unexpected URL ${url}`);
    });

    const service = createPapersService({
      fetcher: fetcher as unknown as typeof fetch,
      currentYear: () => 2026,
    });

    const papers = await service.findPapersForModule(
      "Machine Learning",
      "Representation Learning"
    );
    expect(papers).toHaveLength(1);
    expect(papers[0].title).toBe("OpenAlex Fallback Survey");
    expect(papers[0].venue).toBe("Nature Machine Intelligence");
    expect(papers[0].url).toBe("https://doi.org/10.1000/test-doi");

    // Both APIs returning 429 skips silently (returns [] without throwing)
    const double429Fetcher = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      json: async () => ({}),
    });
    const limitedService = createPapersService({
      fetcher: double429Fetcher as unknown as typeof fetch,
    });
    await expect(
      limitedService.findPapersForModule("Machine Learning", "Transformers")
    ).resolves.toEqual([]);
  });

  it("ignores malformed API responses cleanly without blocking generation", async () => {
    const malformedFetcher = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ unexpected: "shape", items: [123, null] }),
    });

    const papersService = createPapersService({
      fetcher: malformedFetcher as unknown as typeof fetch,
    });

    await expect(
      papersService.findPapersForModule("Distributed Systems", "Consensus")
    ).resolves.toEqual([]);

    const curriculumService = createCurriculumService({
      apiKey: () => undefined,
      papersService,
    });

    const generated = await curriculumService.generatePath({
      topic: "Machine Learning",
      level: "advanced",
      goal: "Understand modern deep learning",
      weeklyHours: 8,
    });

    expect(generated.path.nodes.length).toBeGreaterThanOrEqual(8);
    expect(generated.path.nodes.every((n) => n.papers === undefined)).toBe(true);
  });

  it("enforces 4s timeout, concurrency limit 2, and 24h cache", async () => {
    let inFlight = 0;
    let maxInFlight = 0;
    let clock = 1_000_000;
    let callCount = 0;

    const fetcher = vi.fn().mockImplementation(async () => {
      callCount++;
      inFlight++;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise((resolve) => setTimeout(resolve, 15));
      inFlight--;
      return {
        ok: true,
        status: 200,
        json: async () =>
          makeSemanticScholarPayload([
            {
              title: "Cached Paper",
              year: 2024,
              citationCount: 42,
              url: "https://arxiv.org/abs/2402.00001",
              authors: [{ name: "Author One" }],
            },
          ]),
      };
    });

    const service = createPapersService({
      fetcher: fetcher as unknown as typeof fetch,
      concurrency: 2,
      now: () => clock,
      currentYear: () => 2026,
    });

    const advancedPath = makePathWithLevel("advanced");
    await service.enrichPath(advancedPath);
    expect(maxInFlight).toBeLessThanOrEqual(2);
    expect(callCount).toBe(3);

    // Repeat within 24h -> served strictly from cache
    await service.enrichPath(advancedPath);
    expect(callCount).toBe(3);

    // Advance past 24h TTL -> cache expires
    clock += PAPER_CACHE_TTL_MS + 1;
    await service.enrichPath(advancedPath);
    expect(callCount).toBe(6);

    // Slow endpoint aborts cleanly on timeoutMs
    let aborted = false;
    const slowFetcher = vi.fn().mockImplementation(async (_url: string, init?: RequestInit) => {
      init?.signal?.addEventListener("abort", () => {
        aborted = true;
      });
      await new Promise((resolve) => setTimeout(resolve, 120));
      return { ok: true, status: 200, json: async () => ({ data: [] }) };
    });

    const timeoutService = createPapersService({
      fetcher: slowFetcher as unknown as typeof fetch,
      timeoutMs: 20,
    });
    await expect(
      timeoutService.findPapersForModule("Machine Learning", "Optimization")
    ).resolves.toEqual([]);
    expect(aborted).toBe(true);
  });

  it("ensures curriculumService attaches papers on advanced paths and never on beginner paths", async () => {
    const fetcher = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () =>
        makeSemanticScholarPayload([
          {
            title: "Deep Learning Review",
            year: 2024,
            venue: "IEEE",
            citationCount: 250,
            url: "https://arxiv.org/abs/2403.00001",
            authors: [{ name: "Y. Bengio" }],
          },
        ]),
    });

    const papersService = createPapersService({
      fetcher: fetcher as unknown as typeof fetch,
      currentYear: () => 2026,
    });

    const service = createCurriculumService({
      apiKey: () => undefined,
      papersService,
    });

    // Beginner request matching Machine Learning fallback MUST have zero papers
    const beginnerRes = await service.generatePath({
      topic: "Machine Learning",
      level: "beginner",
      goal: "Start ML basics",
      weeklyHours: 6,
    });
    expect(beginnerRes.path.nodes.every((n) => n.papers === undefined)).toBe(
      true
    );
    expect(fetcher).not.toHaveBeenCalled();

    // Advanced request enriches final-layer modules
    const advancedRes = await service.generatePath({
      topic: "Machine Learning",
      level: "advanced",
      goal: "Read ML literature",
      weeklyHours: 10,
    });
    expect(
      advancedRes.path.nodes.some((n) => n.papers && n.papers.length > 0)
    ).toBe(true);
  });
});
