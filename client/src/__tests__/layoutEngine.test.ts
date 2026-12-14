import { describe, expect, it } from "vitest";
import type { LearningNode } from "../types/learningPath.ts";
import { computeGraphLayout } from "../utils/layoutEngine.ts";

function makeNode(
  id: string,
  prerequisites: string[],
  isRemedial = false
): LearningNode {
  return {
    id,
    title: `Module ${id}`,
    description: `Covers ${id}`,
    prerequisites,
    estimatedHours: 3,
    status: prerequisites.length === 0 ? "available" : "locked",
    isRemedial,
    resources: [
      { title: "Docs", url: "https://developer.mozilla.org", type: "docs" },
    ],
    checkpointQuiz: [
      { question: "Q?", options: ["A", "B"], correctIndex: 0 },
    ],
  };
}

describe("computeGraphLayout", () => {
  it("orders every dependent node strictly above its prerequisites along Y", () => {
    const nodes = [
      makeNode("m1", []),
      makeNode("m2", []),
      makeNode("m3", ["m1"]),
      makeNode("m4", ["m1", "m2"]),
      makeNode("m5", ["m2"]),
      makeNode("m6", ["m3", "m4"]),
      makeNode("m7", ["m4", "m5"]),
      makeNode("m8", ["m6", "m7"]),
    ];

    const layout = computeGraphLayout(nodes);

    for (const node of nodes) {
      const childPos = layout.positions[node.id];
      expect(childPos).toBeDefined();
      for (const prereqId of node.prerequisites) {
        const parentPos = layout.positions[prereqId];
        expect(childPos.layer).toBeGreaterThan(parentPos.layer);
        expect(childPos.y).toBeGreaterThan(parentPos.y);
      }
    }
  });

  it("prevents overlapping node coordinates on multi-branch 12-node graphs", () => {
    const nodes = [
      makeNode("r1", []),
      makeNode("r2", []),
      makeNode("r3", []),
      makeNode("l1-a", ["r1"]),
      makeNode("l1-b", ["r1", "r2"]),
      makeNode("l1-c", ["r2", "r3"]),
      makeNode("l1-d", ["r3"]),
      makeNode("l2-a", ["l1-a", "l1-b"]),
      makeNode("l2-b", ["l1-b", "l1-c"]),
      makeNode("l2-c", ["l1-c", "l1-d"]),
      makeNode("cap-1", ["l2-a", "l2-b"]),
      makeNode("cap-2", ["l2-b", "l2-c"]),
    ];

    const layout = computeGraphLayout(nodes);
    const coords = Object.values(layout.positions);

    for (let i = 0; i < coords.length; i++) {
      for (let j = i + 1; j < coords.length; j++) {
        const dist = Math.hypot(
          coords[i].x - coords[j].x,
          coords[i].y - coords[j].y,
          coords[i].z - coords[j].z
        );
        expect(dist).toBeGreaterThanOrEqual(2.5);
      }
    }
  });

  it("produces deterministic coordinates and cleanly inserts remedial layers", () => {
    const base = [
      makeNode("a", []),
      makeNode("b", ["a"]),
      makeNode("c", ["b"]),
    ];
    const layout1 = computeGraphLayout(base);
    const layout2 = computeGraphLayout(base);
    expect(layout1).toEqual(layout2);

    // Insert remedial node between a and b
    const withRemedial = [
      makeNode("a", []),
      makeNode("rem-b-1", ["a"], true),
      makeNode("b", ["rem-b-1"]),
      makeNode("c", ["b"]),
    ];
    const updated = computeGraphLayout(withRemedial);
    expect(updated.positions["a"].layer).toBe(0);
    expect(updated.positions["rem-b-1"].layer).toBe(1);
    expect(updated.positions["b"].layer).toBe(2);
    expect(updated.positions["c"].layer).toBe(3);
  });
});
