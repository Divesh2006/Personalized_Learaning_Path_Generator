import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "../app.js";
import {
  GenerateResponseSchema,
  RecalibrateResponseSchema,
} from "../schemas/index.js";
import { createCurriculumService } from "../services/curriculumService.js";

describe("POST /api/generate and POST /api/recalibrate", () => {
  it("validates /api/generate bounds, strips control characters, and returns fallback path", async () => {
    const app = createApp({
      curriculumService: createCurriculumService({ apiKey: () => undefined }),
    });

    const badTopic = await request(app).post("/api/generate").send({
      topic: "a".repeat(101),
      level: "beginner",
      goal: "Build apps",
      weeklyHours: 10,
    });
    expect(badTopic.status).toBe(400);

    const badGoal = await request(app).post("/api/generate").send({
      topic: "React",
      level: "beginner",
      goal: "g".repeat(201),
      weeklyHours: 10,
    });
    expect(badGoal.status).toBe(400);

    const badHours = await request(app).post("/api/generate").send({
      topic: "React",
      level: "beginner",
      goal: "Learn hooks",
      weeklyHours: 65,
    });
    expect(badHours.status).toBe(400);

    const controlOnly = await request(app).post("/api/generate").send({
      topic: "\x00\n\t ",
      level: "beginner",
      goal: "Learn hooks",
      weeklyHours: 5,
    });
    expect(controlOnly.status).toBe(400);

    const okRes = await request(app).post("/api/generate").send({
      topic: "  Machine\tLearning\x07  ",
      level: "intermediate",
      goal: "Train\nPyTorch models",
      weeklyHours: 12,
    });
    expect(okRes.status).toBe(200);
    const parsed = GenerateResponseSchema.parse(okRes.body);
    expect(parsed.source).toBe("fallback");
    expect(parsed.path.topic).toBe("Machine Learning");
    expect(parsed.path.weeklyHours).toBe(12);
  });

  it("enforces 16kb body limit on /api/generate and /api/recalibrate", async () => {
    const app = createApp({
      curriculumService: createCurriculumService({ apiKey: () => undefined }),
    });

    const res = await request(app)
      .post("/api/generate")
      .send({
        topic: "Web Dev",
        level: "beginner",
        goal: "x".repeat(20 * 1024),
        weeklyHours: 5,
      });

    expect(res.status).toBe(413);
  });

  it("validates /api/recalibrate and returns deterministic remedial node when offline", async () => {
    const app = createApp({
      curriculumService: createCurriculumService({ apiKey: () => undefined }),
    });

    const missingNode = await request(app)
      .post("/api/recalibrate")
      .send({
        pathId: "550e8400-e29b-41d4-a716-446655440000",
        failedNodeId: "missing-id",
        failedQuestion: "What is closure?",
        currentNodes: [
          {
            id: "fs-1",
            title: "Semantic HTML",
            prerequisites: [],
            status: "completed",
            isRemedial: false,
          },
        ],
      });
    expect(missingNode.status).toBe(400);

    const okRes = await request(app)
      .post("/api/recalibrate")
      .send({
        pathId: "550e8400-e29b-41d4-a716-446655440000",
        failedNodeId: "fs-3",
        failedQuestion: "When should you prefer CSS Grid over Flexbox?",
        currentNodes: [
          {
            id: "fs-1",
            title: "Semantic HTML",
            prerequisites: [],
            status: "completed",
            isRemedial: false,
          },
          {
            id: "fs-3",
            title: "Modern CSS Layout: Flexbox & Grid",
            prerequisites: ["fs-1"],
            status: "available",
            isRemedial: false,
          },
        ],
      });

    expect(okRes.status).toBe(200);
    const parsed = RecalibrateResponseSchema.parse(okRes.body);
    expect(parsed.source).toBe("fallback");
    expect(parsed.newNode.isRemedial).toBe(true);
    expect(parsed.newNode.prerequisites).toEqual(["fs-1"]);
    expect(parsed.updatedPrerequisites).toEqual({
      targetNodeId: "fs-3",
      addPrereqId: parsed.newNode.id,
    });
  });

  it("enforces separate rate limits (10 on /generate, 30 on /recalibrate)", async () => {
    const app = createApp({
      curriculumService: createCurriculumService({ apiKey: () => undefined }),
    });

    const validGenPayload = {
      topic: "Web Dev",
      level: "beginner",
      goal: "Build a portfolio",
      weeklyHours: 8,
    };

    for (let i = 0; i < 10; i++) {
      const res = await request(app).post("/api/generate").send(validGenPayload);
      expect(res.status).toBe(200);
    }

    const eleventhGen = await request(app)
      .post("/api/generate")
      .send(validGenPayload);
    expect(eleventhGen.status).toBe(429);

    // Separate limiter: /api/recalibrate allows 30 requests despite /generate being exhausted.
    const validRecalPayload = {
      pathId: "550e8400-e29b-41d4-a716-446655440000",
      failedNodeId: "n1",
      failedQuestion: "What is HTML?",
      currentNodes: [
        {
          id: "n1",
          title: "HTML",
          prerequisites: [],
          status: "available",
          isRemedial: false,
        },
      ],
    };

    for (let i = 0; i < 30; i++) {
      const res = await request(app)
        .post("/api/recalibrate")
        .send(validRecalPayload);
      expect(res.status).toBe(200);
    }

    const thirtyFirstRecal = await request(app)
      .post("/api/recalibrate")
      .send(validRecalPayload);
    expect(thirtyFirstRecal.status).toBe(429);
  });

  it("never leaks GEMINI_API_KEY in responses or error messages", async () => {
    const secret = "AIzaSy-DO-NOT-EXPOSE-SECRET-12345";
    const callGemini = vi.fn().mockRejectedValue(new Error(`Upstream error for ${secret}`));

    const app = createApp({
      curriculumService: createCurriculumService({
        apiKey: () => secret,
        callGemini,
      }),
    });

    const genRes = await request(app).post("/api/generate").send({
      topic: "Web Dev",
      level: "beginner",
      goal: "Learn TypeScript",
      weeklyHours: 6,
    });
    expect(genRes.status).toBe(200);
    expect(JSON.stringify(genRes.body)).not.toContain(secret);

    const healthRes = await request(app).get("/api/health");
    expect(healthRes.status).toBe(200);
    expect(JSON.stringify(healthRes.body)).not.toContain(secret);
  });

  it("generates a syllabus-aligned DAG when /api/generate receives optional syllabusContext", async () => {
    const app = createApp({
      curriculumService: createCurriculumService({ apiKey: () => undefined }),
    });

    const res = await request(app)
      .post("/api/generate")
      .send({
        topic: "CS 101: Algorithms",
        level: "intermediate",
        goal: "Master graphs and dynamic programming",
        weeklyHours: 8,
        syllabusContext: {
          courseTitle: "CS 101: Algorithms",
          level: "intermediate",
          units: [
            { order: 1, title: "Asymptotic Analysis", topics: ["Big-O", "Recurrences"] },
            { order: 2, title: "Divide and Conquer", topics: ["Mergesort", "Quicksort"] },
            { order: 3, title: "Graph Traversal", topics: ["BFS", "DFS", "Topological Sort"] },
            { order: 4, title: "Shortest Paths", topics: ["Dijkstra", "Bellman-Ford"] },
            { order: 5, title: "Dynamic Programming", topics: ["Memoization", "Knapsack"] },
            { order: 6, title: "NP-Completeness", topics: ["Reductions", "SAT"] },
          ],
          confidence: "high",
          warnings: [],
        },
      });

    expect(res.status).toBe(200);
    const parsed = GenerateResponseSchema.parse(res.body);
    expect(parsed.source).toBe("fallback");
    expect(parsed.path.topic).toBe("CS 101: Algorithms");
    expect(parsed.path.nodes.some((n) => n.title === "Graph Traversal")).toBe(true);
  });
});
