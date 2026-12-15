import { CURATED_ICON_SLUGS as SHARED_ICON_SLUGS } from "@plpg/shared/iconSlugs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  CURATED_ICON_SLUGS,
  ICON_REGISTRY,
  MIN_ICON_CONTRAST_RATIO,
  TopicIcon,
  computeContrastRatio,
  resolveIconColor,
  resolveIconSlugFromText,
} from "../icons";

describe("iconRegistry", () => {
  it("contains a curated allowlist of 120 to 200 technologies with valid SVG paths and hex colors", () => {
    expect(CURATED_ICON_SLUGS.length).toBeGreaterThanOrEqual(120);
    expect(CURATED_ICON_SLUGS.length).toBeLessThanOrEqual(200);
    expect(Object.keys(ICON_REGISTRY).sort()).toEqual(
      [...SHARED_ICON_SLUGS].sort(),
    );

    for (const slug of CURATED_ICON_SLUGS) {
      const entry = ICON_REGISTRY[slug];
      expect(entry).toBeDefined();
      expect(entry.slug).toBe(slug);
      expect(entry.title.trim().length).toBeGreaterThan(0);
      expect(entry.hex).toMatch(/^#[0-9A-F]{6}$/);
      expect(entry.svgPath.trim().length).toBeGreaterThan(10);
    }
  });

  it("resolves aliases and multi-word keywords without false-positive substring matches", () => {
    expect(resolveIconSlugFromText("NumPy Arrays & Vectorization")).toBe("numpy");
    expect(resolveIconSlugFromText("Async I/O with Node.js")).toBe("nodedotjs");
    expect(resolveIconSlugFromText("Deploying Workloads to k8s")).toBe("kubernetes");
    expect(resolveIconSlugFromText("React Three Fiber Scenes")).toBe("threedotjs");
    expect(resolveIconSlugFromText("Styling with Tailwind CSS")).toBe("tailwindcss");
    expect(resolveIconSlugFromText("Classic ML with scikit-learn")).toBe("scikitlearn");
    expect(resolveIconSlugFromText("Concurrency in Go")).toBe("go");

    // Must not false-match "go" inside "Algorithms" or "c" inside "Caching"
    expect(resolveIconSlugFromText("Graph Algorithms & Traversal")).toBeNull();
    expect(resolveIconSlugFromText("Distributed Caching Patterns")).toBeNull();
  });

  it("computes WCAG contrast and auto-switches low-contrast brand colors", () => {
    // React (#61DAFB) is too bright on #FFFFFF (< 3.0:1) -> switches to mono dark ink
    expect(computeContrastRatio("#61DAFB", "#FFFFFF")).toBeLessThan(
      MIN_ICON_CONTRAST_RATIO,
    );
    const reactOnWhite = resolveIconColor({
      brandHex: ICON_REGISTRY.react.hex,
      variant: "color",
      surfaceHex: "#FFFFFF",
    });
    expect(reactOnWhite.effectiveVariant).toBe("mono");
    expect(reactOnWhite.fill).toBe("#18181B");

    // React (#61DAFB) on dark OpenCode surface (#201d1d) stays vibrant brand color
    const reactOnDark = resolveIconColor({
      brandHex: ICON_REGISTRY.react.hex,
      variant: "color",
      surfaceHex: "#201d1d",
    });
    expect(reactOnDark.effectiveVariant).toBe("color");
    expect(reactOnDark.fill).toBe(ICON_REGISTRY.react.hex);

    // Next.js (#000000) on dark surface (#201d1d) has low contrast -> switches to onDark ink
    const nextOnDark = resolveIconColor({
      brandHex: ICON_REGISTRY.nextdotjs.hex,
      variant: "color",
      surfaceHex: "#201d1d",
    });
    expect(nextOnDark.effectiveVariant).toBe("onDark");
    expect(nextOnDark.fill).toBe("#FDFCFC");

    // Next.js (#000000) on white surface keeps brand black
    const nextOnWhite = resolveIconColor({
      brandHex: ICON_REGISTRY.nextdotjs.hex,
      variant: "color",
      surfaceHex: "#FFFFFF",
    });
    expect(nextOnWhite.effectiveVariant).toBe("color");
    expect(nextOnWhite.fill).toBe("#000000");

    // TypeScript (#3178C6) has sufficient contrast on #FFFFFF
    const tsOnWhite = resolveIconColor({
      brandHex: ICON_REGISTRY.typescript.hex,
      variant: "color",
      surfaceHex: "#FFFFFF",
    });
    expect(tsOnWhite.effectiveVariant).toBe("color");
    expect(tsOnWhite.fill).toBe("#3178C6");
  });
});

describe("TopicIcon", () => {
  it("renders inline SVG path from registry slug without external URLs", () => {
    const html = renderToStaticMarkup(
      <TopicIcon slug="pytorch" size={24} surfaceHex="#FFFFFF" />,
    );
    expect(html).toContain('data-icon-source="registry"');
    expect(html).toContain('data-icon-slug="pytorch"');
    expect(html).toContain('width="24"');
    expect(html).toContain('height="24"');
    expect(html).toContain(`d="${ICON_REGISTRY.pytorch.svgPath}"`);
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain("<title>");
  });

  it("renders title and aria-label when standalone", () => {
    const html = renderToStaticMarkup(
      <TopicIcon slug="python" standalone title="Python Fundamentals" />,
    );
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Python Fundamentals"');
    expect(html).toContain("<title>Python Fundamentals</title>");
    expect(html).not.toContain('aria-hidden="true"');
  });

  it("falls back through keyword -> category Lucide icon -> deterministic monogram badge", () => {
    // 1. Keyword match from title when slug is missing
    const keywordHtml = renderToStaticMarkup(
      <TopicIcon title="Containerizing Services with Docker" />,
    );
    expect(keywordHtml).toContain('data-icon-source="keyword"');
    expect(keywordHtml).toContain('data-icon-slug="docker"');

    // 2. Category Lucide fallback when neither slug nor title matches a technology
    const categoryAssertions: Array<[string, string]> = [
      ["language", "language"],
      ["data", "data"],
      ["ml", "ml"],
      ["design", "design"],
      ["devops", "devops"],
      ["security", "security"],
      ["concept", "concept"],
    ];
    for (const [category, expectedAttr] of categoryAssertions) {
      const catHtml = renderToStaticMarkup(
        <TopicIcon
          title="Abstract System Foundations"
          category={category}
          standalone
        />,
      );
      expect(catHtml).toContain('data-icon-source="category"');
      expect(catHtml).toContain(`data-icon-category="${expectedAttr}"`);
      expect(catHtml).toContain("<svg");
      expect(catHtml).toContain('role="img"');
    }

    // 3. Monogram fallback with deterministic styling when no slug/keyword/category exists
    const monoA = renderToStaticMarkup(
      <TopicIcon title="Information Architecture" size={28} />,
    );
    const monoB = renderToStaticMarkup(
      <TopicIcon title="Information Architecture" size={28} />,
    );
    expect(monoA).toBe(monoB);
    expect(monoA).toContain('data-icon-source="monogram"');
    expect(monoA).toContain(">IA<");
    expect(monoA).toContain('aria-hidden="true"');
  });
});
