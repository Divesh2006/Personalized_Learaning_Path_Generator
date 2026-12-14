import { describe, expect, it } from "vitest";
import type { LearningPath, NodeSummary } from "../schemas/index.js";
import {
  ValidationError,
  detectGraphCycle,
  isSafeHttpUrl,
  validateLearningPath,
  validateRecalibrateAgainstGraph,
} from "../services/validators.js";

function makeValidPath(): LearningPath {
  return {
    pathId: "550e8400-e29b-41d4-a716-446655440000",
    topic: "Distributed Systems",
    level: "intermediate",
    goal: "Master consensus and fault tolerance",
    weeklyHours: 8,
    nodes: [
      {
        id: "n1",
        title: "Network Partitions",
        description: "Understand partial failures and asynchronous networks.",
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
            question: "What happens during a network partition?",
            options: ["Nodes cannot communicate reliably", "Disks double speed"],
            correctIndex: 0,
          },
        ],
      },
      {
        id: "n2",
        title: "Raft Consensus",
        description: "Leader election and replicated log safety.",
        prerequisites: ["n1"],
        estimatedHours: 4,
        status: "locked",
        isRemedial: false,
        resources: [
          {
            title: "Raft Paper",
            url: "http://example.com/raft",
            type: "docs",
          },
        ],
        checkpointQuiz: [
          {
            question: "Who appends new log entries in Raft?",
            options: ["Any follower", "The elected leader"],
            correctIndex: 1,
          },
        ],
      },
    ],
  };
}

describe("validators", () => {
  describe("isSafeHttpUrl", () => {
    it("accepts http and https URLs and blocks unsafe schemes", () => {
      expect(isSafeHttpUrl("https://developer.mozilla.org/en-US/")).toBe(true);
      expect(isSafeHttpUrl("http://localhost:3000/docs")).toBe(true);

      expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
      expect(isSafeHttpUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
      expect(isSafeHttpUrl("vbscript:msgbox(1)")).toBe(false);
      expect(isSafeHttpUrl("ftp://example.com/file")).toBe(false);
      expect(isSafeHttpUrl("/relative/path")).toBe(false);
      expect(isSafeHttpUrl("not a url")).toBe(false);
    });
  });

  describe("validateLearningPath", () => {
    it("accepts a valid acyclic learning path", () => {
      const valid = makeValidPath();
      expect(validateLearningPath(valid)).toEqual(valid);
    });

    it("rejects unsafe resource URLs such as javascript: and data:", () => {
      const badJs = makeValidPath();
      badJs.nodes[0].resources[0].url = "javascript:alert('xss')";
      expect(() => validateLearningPath(badJs)).toThrow(ValidationError);

      const badData = makeValidPath();
      badData.nodes[1].resources[0].url = "data:text/plain;base64,SGVsbG8=";
      expect(() => validateLearningPath(badData)).toThrow(ValidationError);
    });

    it("rejects duplicate node IDs", () => {
      const dup = makeValidPath();
      dup.nodes[1].id = "n1";
      expect(() => validateLearningPath(dup)).toThrow(/Duplicate node id/);
    });

    it("rejects nonexistent prerequisite IDs", () => {
      const missing = makeValidPath();
      missing.nodes[1].prerequisites = ["does-not-exist"];
      expect(() => validateLearningPath(missing)).toThrow(/unknown prerequisite/);
    });

    it("rejects self-referencing prerequisites", () => {
      const selfRef = makeValidPath();
      selfRef.nodes[0].prerequisites = ["n1"];
      expect(() => validateLearningPath(selfRef)).toThrow(ValidationError);
    });

    it("rejects multi-node cycles using Kahn's topological sort", () => {
      const twoCycle = makeValidPath();
      twoCycle.nodes[0].prerequisites = ["n2"];
      twoCycle.nodes[1].prerequisites = ["n1"];
      expect(() => validateLearningPath(twoCycle)).toThrow(/cycle/);

      expect(
        detectGraphCycle([
          { id: "a", prerequisites: ["c"] },
          { id: "b", prerequisites: ["a"] },
          { id: "c", prerequisites: ["b"] },
        ])
      ).toEqual(["a", "b", "c"]);
    });

    it("rejects quiz correctIndex outside options range", () => {
      const outOfBounds = makeValidPath();
      outOfBounds.nodes[0].checkpointQuiz[0].correctIndex = 5;
      expect(() => validateLearningPath(outOfBounds)).toThrow(ValidationError);

      const negative = makeValidPath();
      negative.nodes[0].checkpointQuiz[0].correctIndex = -1;
      expect(() => validateLearningPath(negative)).toThrow(ValidationError);
    });
  });

  describe("validateRecalibrateAgainstGraph", () => {
    const currentNodes: NodeSummary[] = [
      {
        id: "n1",
        title: "Network Partitions",
        prerequisites: [],
        status: "completed",
        isRemedial: false,
      },
      {
        id: "n2",
        title: "Raft Consensus",
        prerequisites: ["n1"],
        status: "available",
        isRemedial: false,
      },
      {
        id: "n3",
        title: "Distributed Transactions",
        prerequisites: ["n2"],
        status: "locked",
        isRemedial: false,
      },
    ];

    it("accepts a valid remedial node insertion", () => {
      const validRecal = {
        newNode: {
          id: "rem-n2-1",
          title: "Quorums & Majority Voting",
          description: "Review why odd cluster sizes preserve majority quorums.",
          prerequisites: ["n1"],
          estimatedHours: 1.5,
          status: "available",
          isRemedial: true,
          resources: [
            {
              title: "Distributed Quorum Basics",
              url: "https://example.com/quorum",
              type: "article",
            },
          ],
          checkpointQuiz: [
            {
              question: "What is the quorum size for a 5-node Raft cluster?",
              options: ["2", "3", "5"],
              correctIndex: 1,
            },
          ],
        },
        updatedPrerequisites: {
          targetNodeId: "n2",
          addPrereqId: "rem-n2-1",
        },
        source: "live",
      };

      const parsed = validateRecalibrateAgainstGraph(
        validRecal,
        currentNodes,
        "n2"
      );
      expect(parsed.newNode.id).toBe("rem-n2-1");
    });

    it("rejects a remedial node that introduces a cycle via downstream dependency", () => {
      const cyclicRecal = {
        newNode: {
          id: "rem-n2-bad",
          title: "Cyclic Prerequisite",
          description: "Depends on n3 which already depends on n2.",
          prerequisites: ["n3"],
          estimatedHours: 1,
          status: "available",
          isRemedial: true,
          resources: [
            {
              title: "Docs",
              url: "https://example.com/docs",
              type: "docs",
            },
          ],
          checkpointQuiz: [
            {
              question: "Test?",
              options: ["A", "B"],
              correctIndex: 0,
            },
          ],
        },
        updatedPrerequisites: {
          targetNodeId: "n2",
          addPrereqId: "rem-n2-bad",
        },
        source: "live",
      };

      expect(() =>
        validateRecalibrateAgainstGraph(cyclicRecal, currentNodes, "n2")
      ).toThrow(/cycle/);
    });

    it("rejects duplicate remedial node IDs", () => {
      const duplicateIdRecal = {
        newNode: {
          id: "n1",
          title: "Duplicate",
          description: "Collides with existing n1.",
          prerequisites: [],
          estimatedHours: 1,
          status: "available",
          isRemedial: true,
          resources: [
            {
              title: "Docs",
              url: "https://example.com/docs",
              type: "docs",
            },
          ],
          checkpointQuiz: [
            {
              question: "Test?",
              options: ["A", "B"],
              correctIndex: 0,
            },
          ],
        },
        updatedPrerequisites: {
          targetNodeId: "n2",
          addPrereqId: "n1",
        },
        source: "fallback",
      };

      expect(() =>
        validateRecalibrateAgainstGraph(duplicateIdRecal, currentNodes, "n2")
      ).toThrow(/already exists/);
    });
  });
});
