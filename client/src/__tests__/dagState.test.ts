import { describe, expect, it } from "vitest";
import type { LearningNode, LearningPath } from "../types/learningPath.ts";
import {
  canInsertRemedialNode,
  computePathProgress,
  evaluateQuizAttempt,
  getRemedialDepthForTarget,
  initializeLearningPathStatuses,
  insertRemedialNode,
  isSafeHttpUrl,
  markNodeCompletedAndPropagate,
  sanitizeHttpsUrl,
  sanitizeResourceUrl,
} from "../utils/dagState.ts";

function makeQuiz(question: string) {
  return [
    { question: `${question} Q1`, options: ["A", "B", "C"], correctIndex: 0 },
    { question: `${question} Q2`, options: ["A", "B", "C"], correctIndex: 1 },
    { question: `${question} Q3`, options: ["A", "B", "C"], correctIndex: 2 },
  ];
}

function makeSamplePath(): LearningPath {
  return {
    pathId: "550e8400-e29b-41d4-a716-446655440000",
    topic: "Full-Stack Web Dev",
    level: "beginner",
    weeklyHours: 8,
    nodes: [
      {
        id: "n1",
        title: "HTML Foundations",
        description: "Semantic structure",
        prerequisites: [],
        estimatedHours: 3,
        status: "locked", // intentionally wrong; initializer must unlock
        isRemedial: false,
        resources: [
          { title: "MDN", url: "https://developer.mozilla.org", type: "docs" },
        ],
        checkpointQuiz: makeQuiz("HTML"),
      },
      {
        id: "n2",
        title: "JavaScript Core",
        description: "Async and closures",
        prerequisites: [],
        estimatedHours: 5,
        status: "locked",
        isRemedial: false,
        resources: [
          { title: "MDN JS", url: "https://developer.mozilla.org", type: "docs" },
        ],
        checkpointQuiz: makeQuiz("JS"),
      },
      {
        id: "n3",
        title: "DOM & Fetch",
        description: "Requires both n1 and n2",
        prerequisites: ["n1", "n2"],
        estimatedHours: 4,
        status: "available", // intentionally wrong; initializer must lock
        isRemedial: false,
        resources: [
          { title: "Fetch", url: "https://developer.mozilla.org", type: "docs" },
        ],
        checkpointQuiz: makeQuiz("DOM"),
      },
      {
        id: "n4",
        title: "React State",
        description: "Component state",
        prerequisites: ["n3"],
        estimatedHours: 6,
        status: "locked",
        isRemedial: false,
        resources: [
          { title: "React", url: "https://react.dev", type: "docs" },
        ],
        checkpointQuiz: makeQuiz("React"),
      },
    ],
  };
}

function makeRemedial(id: string): LearningNode {
  return {
    id,
    title: `Remedial ${id}`,
    description: "Bridges gap",
    prerequisites: [],
    estimatedHours: 1.5,
    status: "available",
    isRemedial: true,
    resources: [{ title: "Docs", url: "https://web.dev", type: "docs" }],
    checkpointQuiz: [
      { question: "Rem Q1", options: ["Right", "Wrong"], correctIndex: 0 },
      { question: "Rem Q2", options: ["Wrong", "Right"], correctIndex: 1 },
    ],
  };
}

describe("dagState", () => {
  it("validates http/https URLs and blocks unsafe schemes", () => {
    expect(isSafeHttpUrl("https://react.dev/learn")).toBe(true);
    expect(isSafeHttpUrl("http://localhost:3000")).toBe(true);
    expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpUrl("data:text/html,<svg onload=alert(1)>")).toBe(false);
    expect(sanitizeResourceUrl("  https://web.dev/learn  ")).toBe(
      "https://web.dev/learn"
    );
    expect(sanitizeResourceUrl("javascript:void(0)")).toBeNull();
    expect(sanitizeHttpsUrl("https://arxiv.org/abs/1706.03762")).toBe(
      "https://arxiv.org/abs/1706.03762"
    );
    expect(sanitizeHttpsUrl("http://example.com/paper.pdf")).toBeNull();
  });

  it("initializes availability strictly from prerequisites and propagates unlocks", () => {
    const initialized = initializeLearningPathStatuses(makeSamplePath());
    expect(initialized.nodes.map((n) => [n.id, n.status])).toEqual([
      ["n1", "available"],
      ["n2", "available"],
      ["n3", "locked"],
      ["n4", "locked"],
    ]);

    // Locked node cannot be marked completed
    const blocked = markNodeCompletedAndPropagate(initialized.nodes, "n3");
    expect(blocked.find((n) => n.id === "n3")?.status).toBe("locked");

    // Completing n1 alone keeps n3 locked because n2 is incomplete
    const afterN1 = markNodeCompletedAndPropagate(initialized.nodes, "n1");
    expect(afterN1.find((n) => n.id === "n1")?.status).toBe("completed");
    expect(afterN1.find((n) => n.id === "n3")?.status).toBe("locked");

    // Completing n2 unlocks n3, while n4 remains locked
    const afterN2 = markNodeCompletedAndPropagate(afterN1, "n2");
    expect(afterN2.find((n) => n.id === "n3")?.status).toBe("available");
    expect(afterN2.find((n) => n.id === "n4")?.status).toBe("locked");
  });

  it("evaluates quiz attempts accurately and reports first failed question", () => {
    const node = makeSamplePath().nodes[0];
    const passAll = evaluateQuizAttempt(node, [0, 1, 2]);
    expect(passAll.passed).toBe(true);
    expect(passAll.correctCount).toBe(3);

    const passTwoOfThree = evaluateQuizAttempt(node, [0, 1, 0]);
    expect(passTwoOfThree.passed).toBe(true);
    expect(passTwoOfThree.correctCount).toBe(2);

    const fail = evaluateQuizAttempt(node, [1, 1, 0]);
    expect(fail.passed).toBe(false);
    expect(fail.correctCount).toBe(1);
    expect(fail.firstFailedQuestion).toBe("HTML Q1");
  });

  it("enforces remedial insertion rule and caps depth at 2 per original node", () => {
    let nodes = initializeLearningPathStatuses(makeSamplePath()).nodes;
    nodes = markNodeCompletedAndPropagate(nodes, "n1");
    nodes = markNodeCompletedAndPropagate(nodes, "n2");
    expect(nodes.find((n) => n.id === "n3")?.status).toBe("available");

    // 1st remedial before n3: rem1 inherits ["n1", "n2"]; n3 becomes ["rem1"] & locked
    const first = insertRemedialNode(nodes, "n3", makeRemedial("rem-1"));
    expect(first.inserted).toBe(true);
    expect(first.capped).toBe(false);

    const rem1 = first.nodes.find((n) => n.id === "rem-1")!;
    const n3AfterFirst = first.nodes.find((n) => n.id === "n3")!;
    expect(rem1.prerequisites).toEqual(["n1", "n2"]);
    expect(rem1.status).toBe("available");
    expect(n3AfterFirst.prerequisites).toEqual(["rem-1"]);
    expect(n3AfterFirst.status).toBe("locked");
    expect(getRemedialDepthForTarget(first.nodes, "n3")).toBe(1);

    // 2nd remedial inserted before rem1 (chaining gap): depth reaches 2
    const second = insertRemedialNode(first.nodes, "rem-1", makeRemedial("rem-2"));
    expect(second.inserted).toBe(true);
    expect(getRemedialDepthForTarget(second.nodes, "n3")).toBe(2);
    expect(getRemedialDepthForTarget(second.nodes, "rem-2")).toBe(2);
    expect(canInsertRemedialNode(second.nodes, "rem-2")).toBe(false);

    // 3rd remedial attempt for same original node n3 is capped
    const third = insertRemedialNode(second.nodes, "rem-2", makeRemedial("rem-3"));
    expect(third.inserted).toBe(false);
    expect(third.capped).toBe(true);

    // Completing rem-2 -> rem-1 -> n3 unlocks downstream cleanly
    let progressed = markNodeCompletedAndPropagate(second.nodes, "rem-2");
    expect(progressed.find((n) => n.id === "rem-1")?.status).toBe("available");
    progressed = markNodeCompletedAndPropagate(progressed, "rem-1");
    expect(progressed.find((n) => n.id === "n3")?.status).toBe("available");

    // Another original node (n4) still has depth 0 and allows its own remedial chain
    progressed = markNodeCompletedAndPropagate(progressed, "n3");
    expect(canInsertRemedialNode(progressed, "n4")).toBe(true);
  });

  it("computes progress and remaining hours telemetry accurately", () => {
    const path = initializeLearningPathStatuses(makeSamplePath());
    const afterN1: LearningPath = {
      ...path,
      nodes: markNodeCompletedAndPropagate(path.nodes, "n1"),
    };

    const metrics = computePathProgress(afterN1);
    expect(metrics.totalNodes).toBe(4);
    expect(metrics.completedNodes).toBe(1);
    expect(metrics.completionPercent).toBe(25);
    expect(metrics.totalEstimatedHours).toBe(18);
    expect(metrics.completedHours).toBe(3);
    expect(metrics.remainingHours).toBe(15);
    expect(metrics.estimatedWeeksRemaining).toBe(1.9);
  });
});
