import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ApiClientError,
  fetchHealth,
  generateLearningPath,
  parseSyllabusFile,
  recalibrateLearningPath,
} from "../api/client.ts";

describe("client API wrappers", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("parses valid /api/health responses via shared HealthResponseSchema", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          status: "ok",
          timestamp: "2026-12-15T00:00:00.000Z",
          version: "1.0.0",
          geminiConfigured: false,
        }),
      })
    );

    const res = await fetchHealth();
    expect(res.status).toBe("ok");
    expect(res.geminiConfigured).toBe(false);
  });

  it("rejects malformed health payloads", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ status: "broken" }),
      })
    );

    await expect(fetchHealth()).rejects.toThrow();
  });

  it("throws ApiClientError with server message on 429 rate-limit responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 429,
        json: async () => ({
          error: "Too many path generation requests.",
        }),
      })
    );

    await expect(
      generateLearningPath({
        topic: "React",
        level: "beginner",
        goal: "Build UI",
        weeklyHours: 6,
      })
    ).rejects.toMatchObject({
      name: "ApiClientError",
      status: 429,
    } satisfies Partial<ApiClientError>);
  });

  it("validates recalibrate response payloads via shared schema", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          source: "fallback",
          newNode: {
            id: "rem-n1-1",
            title: "Review",
            description: "Review concepts",
            prerequisites: [],
            estimatedHours: 1,
            status: "available",
            isRemedial: true,
            resources: [
              { title: "MDN", url: "https://developer.mozilla.org", type: "docs" },
            ],
            checkpointQuiz: [
              { question: "Q?", options: ["A", "B"], correctIndex: 0 },
            ],
          },
          updatedPrerequisites: {
            targetNodeId: "n1",
            addPrereqId: "rem-n1-1",
          },
        }),
      })
    );

    const res = await recalibrateLearningPath({
      pathId: "550e8400-e29b-41d4-a716-446655440000",
      failedNodeId: "n1",
      failedQuestion: "Q?",
      currentNodes: [
        {
          id: "n1",
          title: "Intro",
          prerequisites: [],
          status: "available",
          isRemedial: false,
        },
      ],
    });
    expect(res.newNode.id).toBe("rem-n1-1");
  });

  it("retries once on transient fetch failure and reports an actionable ApiClientError when server is unreachable", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          status: "ok",
          timestamp: "2026-12-15T00:00:00.000Z",
          version: "1.0.0",
          geminiConfigured: false,
        }),
      });
    vi.stubGlobal("fetch", fetchMock);

    const recovered = await fetchHealth();
    expect(recovered.status).toBe("ok");
    expect(fetchMock).toHaveBeenCalledTimes(2);

    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("Failed to fetch"))
    );
    await expect(
      generateLearningPath({
        topic: "React",
        level: "beginner",
        goal: "Build UI",
        weeklyHours: 6,
      })
    ).rejects.toThrow(/npm run dev/i);
  });

  it("uploads syllabus FormData via parseSyllabusFile and handles 413/422 errors", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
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
        exams: [{ title: "Midterm", weekOrDate: "Week 6" }],
        confidence: "high",
        warnings: [],
        source: "fallback",
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const file = new File(["Unit 1: Logical Clocks"], "syllabus.txt", {
      type: "text/plain",
    });
    const parsed = await parseSyllabusFile(file);
    expect(parsed.courseTitle).toBe("CS 240: Distributed Systems");
    expect(parsed.units).toHaveLength(1);

    const [calledUrl, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(calledUrl).toBe("/api/syllabus/parse");
    expect(init.body).toBeInstanceOf(FormData);
    expect(
      (init.headers as Record<string, string>)["Content-Type"]
    ).toBeUndefined();

    // 413 Payload Too Large
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 413,
        json: async () => ({ error: "Uploaded syllabus file exceeds 5MB limit." }),
      })
    );
    await expect(parseSyllabusFile(file)).rejects.toMatchObject({
      name: "ApiClientError",
      status: 413,
    } satisfies Partial<ApiClientError>);

    // 422 Unprocessable Entity with warnings
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 422,
        json: async () => ({
          error: "Unable to extract instructional units from uploaded syllabus.",
          warnings: ["No structured units detected."],
        }),
      })
    );
    await expect(parseSyllabusFile(file)).rejects.toMatchObject({
      name: "ApiClientError",
      status: 422,
      message: expect.stringContaining("No structured units detected."),
    } satisfies Partial<ApiClientError>);
  });
});
