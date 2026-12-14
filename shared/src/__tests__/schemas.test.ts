import { describe, expect, it } from "vitest";
import {
  GenerateRequestSchema,
  HealthResponseSchema,
  LearningPathSchema,
  RecalibrateRequestSchema,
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
});
