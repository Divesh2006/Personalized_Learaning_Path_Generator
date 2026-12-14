import { describe, expect, it } from "vitest";
import { FALLBACK_PATHS } from "../data/fallbackPaths.js";
import { isSafeHttpUrl, validateLearningPath } from "../services/validators.js";

describe("fallback learning paths", () => {
  it("provides exactly the 3 required topics", () => {
    expect(FALLBACK_PATHS.map((p) => p.topic)).toEqual([
      "Full-Stack Web Dev",
      "Machine Learning",
      "UI/UX Engineering",
    ]);
  });

  it("passes full DAG, schema, URL, and quiz validators for every fallback path", () => {
    const pathIds = new Set<string>();

    for (const path of FALLBACK_PATHS) {
      const validated = validateLearningPath(path);
      expect(validated).toEqual(path);

      expect(pathIds.has(validated.pathId)).toBe(false);
      pathIds.add(validated.pathId);

      // 8-12 modules per fallback path
      expect(validated.nodes.length).toBeGreaterThanOrEqual(8);
      expect(validated.nodes.length).toBeLessThanOrEqual(12);

      // Verify multi-branch DAG structure (multiple roots or converging edges)
      const hasMultiPrereqNode = validated.nodes.some(
        (node) => node.prerequisites.length >= 2
      );
      expect(hasMultiPrereqNode).toBe(true);

      for (const node of validated.nodes) {
        // Every fallback node starts un-remediated with 3 checkpoint quiz questions
        expect(node.isRemedial).toBe(false);
        expect(node.checkpointQuiz).toHaveLength(3);
        expect(node.resources.length).toBeGreaterThanOrEqual(2);

        for (const res of node.resources) {
          expect(isSafeHttpUrl(res.url)).toBe(true);
        }

        // Root nodes start available; dependent nodes start locked
        if (node.prerequisites.length === 0) {
          expect(node.status).toBe("available");
        } else {
          expect(node.status).toBe("locked");
        }
      }
    }
  });
});
