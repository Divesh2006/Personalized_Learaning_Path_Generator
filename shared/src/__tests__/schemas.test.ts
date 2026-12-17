import { describe, expect, it } from "vitest";
import {
  CURATED_ICON_SLUG_SET,
  GenerateRequestSchema,
  HealthResponseSchema,
  LearningPathSchema,
  PaperSchema,
  RecalibrateRequestSchema,
  resolveIconKey,
  stripControlChars,
} from "../index.js";

describe("shared schemas", () => {
  it("strips control characters and trims strings cleanly", () => {
    expect(stripControlChars("  Distributed\n\tSystems\x00  ")).toBe(
      "Distributed Systems"
    );
  });

  it("validates GenerateRequestSchema bounds", () => {
    const parsed = GenerateRequestSchema.parse({
      topic: "  TypeScript\x07 ",
      level: "intermediate",
      goal: "Build full-stack apps",
      weeklyHours: 10,
    });
    expect(parsed.topic).toBe("TypeScript");

    expect(() =>
      GenerateRequestSchema.parse({
        topic: "\n\t  ",
        level: "beginner",
        goal: "Learn basics",
        weeklyHours: 5,
      })
    ).toThrow();

    expect(() =>
      GenerateRequestSchema.parse({
        topic: "React",
        level: "beginner",
        goal: "Learn basics",
        weeklyHours: 61,
      })
    ).toThrow();

    const withSyllabus = GenerateRequestSchema.parse({
      topic: "CS 240: Distributed Systems",
      level: "advanced",
      goal: "Master consensus and replication.",
      weeklyHours: 10,
      syllabusContext: {
        courseTitle: "CS 240: Distributed Systems",
        level: "advanced",
        units: [
          {
            order: 1,
            title: "Logical Clocks",
            topics: ["Lamport Timestamps", "Vector Clocks"],
            estimatedWeeks: 2,
          },
        ],
        exams: [{ title: "Midterm Exam", weekOrDate: "Week 6" }],
        confidence: "high",
        warnings: [],
      },
    });
    expect(withSyllabus.syllabusContext?.units).toHaveLength(1);
    expect(withSyllabus.syllabusContext?.exams?.[0].title).toBe("Midterm Exam");
  });

  it("validates LearningPathSchema and RecalibrateRequestSchema", () => {
    const pathId = "550e8400-e29b-41d4-a716-446655440000";
    const path = LearningPathSchema.parse({
      pathId,
      topic: "Distributed Systems",
      level: "intermediate",
      weeklyHours: 6,
      nodes: [
        {
          id: "node-1",
          title: "CAP Theorem",
          description: "Consistency, availability, and partition tolerance.",
          prerequisites: [],
          estimatedHours: 3,
          status: "available",
          isRemedial: false,
          resources: [
            {
              title: "CAP Twelve Years Later",
              url: "https://example.com/cap",
              type: "article",
            },
          ],
          checkpointQuiz: [
            {
              question: "During a partition, choose between:",
              options: ["Consistency & Availability", "CPU & RAM"],
              correctIndex: 0,
            },
          ],
        },
      ],
    });
    expect(path.nodes).toHaveLength(1);

    const recal = RecalibrateRequestSchema.parse({
      pathId,
      failedNodeId: "node-1",
      failedQuestion: "During a partition, choose between:",
      currentNodes: [
        {
          id: "node-1",
          title: "CAP Theorem",
          prerequisites: [],
          status: "available",
          isRemedial: false,
        },
      ],
    });
    expect(recal.failedNodeId).toBe("node-1");

    const health = HealthResponseSchema.parse({
      status: "ok",
      timestamp: new Date().toISOString(),
      version: "1.0.0",
      geminiConfigured: false,
    });
    expect(health.status).toBe("ok");
  });

  it("validates optional PaperSchema with https-only URLs and bounded authors", () => {
    const validPaper = PaperSchema.parse({
      title: "Attention Is\x00 All You Need",
      authors: ["A. Vaswani", "N. Shazeer", "N. Parmar"],
      year: 2017,
      venue: "NeurIPS",
      url: "https://arxiv.org/pdf/1706.03762.pdf",
      citationCount: 90000,
    });
    expect(validPaper.title).toBe("Attention Is All You Need");

    // Rejects http:// (must be strictly https://) and > 3 authors
    expect(() =>
      PaperSchema.parse({
        title: "Insecure Link",
        authors: ["Author 1"],
        year: 2024,
        url: "http://example.com/paper.pdf",
      })
    ).toThrow();

    expect(() =>
      PaperSchema.parse({
        title: "Too Many Authors",
        authors: ["A1", "A2", "A3", "A4"],
        year: 2024,
        url: "https://example.com/paper.pdf",
      })
    ).toThrow();
  });

  it("keeps allowlisted iconKey/category, silently drops invalid or unsafe values, and resolves icon aliases", () => {
    const path = LearningPathSchema.parse({
      pathId: "550e8400-e29b-41d4-a716-446655440000",
      topic: "ML Systems",
      level: "intermediate",
      weeklyHours: 8,
      iconKey: "PyTorch",
      category: "ML",
      nodes: [
        {
          id: "n-valid",
          title: "NumPy Foundations",
          description: "Vectorized math.",
          prerequisites: [],
          estimatedHours: 2,
          status: "available",
          isRemedial: false,
          iconKey: "numpy",
          category: "ml",
          resources: [
            { title: "NumPy", url: "https://numpy.org", type: "docs" },
          ],
          checkpointQuiz: [
            { question: "Q1?", options: ["A", "B"], correctIndex: 0 },
          ],
        },
        {
          id: "n-dropped",
          title: "Evil URL Icon",
          description: "Should drop bogus iconKey and bogus category silently.",
          prerequisites: ["n-valid"],
          estimatedHours: 2,
          status: "locked",
          isRemedial: false,
          iconKey: "https://evil.example/icon.svg",
          category: "unknown-category",
          resources: [
            { title: "Docs", url: "https://example.com/docs", type: "docs" },
          ],
          checkpointQuiz: [
            { question: "Q2?", options: ["A", "B"], correctIndex: 0 },
          ],
        },
        {
          id: "n-svg",
          title: "SVG Payload",
          description: "Should drop inline SVG payload.",
          prerequisites: ["n-valid"],
          estimatedHours: 2,
          status: "locked",
          isRemedial: false,
          iconKey: "<svg><script>alert(1)</script></svg>",
          resources: [
            { title: "Docs", url: "https://example.com/docs2", type: "docs" },
          ],
          checkpointQuiz: [
            { question: "Q3?", options: ["A", "B"], correctIndex: 0 },
          ],
        },
      ],
    });

    expect(path.iconKey).toBe("pytorch");
    expect(path.category).toBe("ml");
    expect(path.nodes[0].iconKey).toBe("numpy");
    expect(path.nodes[1].iconKey).toBeUndefined();
    expect("iconKey" in path.nodes[1]).toBe(false);
    expect(path.nodes[1].category).toBeUndefined();
    expect(path.nodes[2].iconKey).toBeUndefined();

    expect(resolveIconKey("NumPy Vectorization", "Data Science")).toBe("numpy");
    expect(resolveIconKey("PyTorch Autograd", "Deep Learning")).toBe("pytorch");
    expect(resolveIconKey("Node Middleware", "Web")).toBe("nodedotjs");
    expect(resolveIconKey("Scaling k8s Clusters", "Cloud")).toBe("kubernetes");
    expect(resolveIconKey("Conceptual Foundations", "React Architecture")).toBe(
      "react"
    );
    expect(resolveIconKey("https://evil.com/numpy.svg")).toBeUndefined();
    expect(CURATED_ICON_SLUG_SET.has("pytorch")).toBe(true);
  });
});
