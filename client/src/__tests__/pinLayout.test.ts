import { describe, expect, it } from "vitest";
import {
  BASE_LEADER_HEIGHT_PX,
  boxesOverlap,
  resolvePinLayout,
} from "../scene/pinLayout.ts";
import {
  computeLayerPose,
  computeModulePose,
  computeOverviewPose,
} from "../scene/tourLevels.ts";
import type { LearningNode, NodeCoordinates } from "../types/learningPath.ts";
import { computeGraphLayout } from "../utils/layoutEngine.ts";

function makeDagNodes(count: 6 | 10 | 14): LearningNode[] {
  const specs: Array<[string, string, string[]]> =
    count === 6
      ? [
          ["m1", "HTML Semantics & Landmarks", []],
          ["m2", "JavaScript Async & Closures", []],
          ["m3", "CSS Grid & Responsive Layout", ["m1"]],
          ["m4", "Browser DOM & Fetch API", ["m1", "m2"]],
          ["m5", "Node & Express REST Services", ["m2"]],
          ["m6", "React State & Full-Stack Deploy", ["m3", "m4", "m5"]],
        ]
      : count === 10
        ? [
            ["m1", "Semantic HTML", []],
            ["m2", "JavaScript Core", []],
            ["m3", "CSS Grid & Flex", ["m1"]],
            ["m4", "DOM & Fetch", ["m1", "m2"]],
            ["m5", "Node & Express", ["m2"]],
            ["m6", "TypeScript Types", ["m2"]],
            ["m7", "PostgreSQL Modeling", ["m5"]],
            ["m8", "React Hooks & State", ["m3", "m4", "m6"]],
            ["m9", "Auth & Security", ["m5", "m7"]],
            ["m10", "Production CI/CD", ["m8", "m9"]],
          ]
        : [
            ["m1", "Python Scientific Stack", []],
            ["m2", "Linear Algebra", []],
            ["m3", "Discrete Probability", []],
            ["m4", "Data Cleaning & Pandas", ["m1"]],
            ["m5", "Optimization & Gradients", ["m2", "m3"]],
            ["m6", "Feature Engineering", ["m1", "m4"]],
            ["m7", "Supervised Regression", ["m4", "m5"]],
            ["m8", "Trees & Ensembles", ["m5", "m6"]],
            ["m9", "Model Validation & Metrics", ["m7", "m8"]],
            ["m10", "Neural Networks", ["m5", "m7"]],
            ["m11", "Convolutional & Sequence Models", ["m10"]],
            ["m12", "Attention & Transformers", ["m10", "m11"]],
            ["m13", "Experiment Tracking", ["m9", "m12"]],
            ["m14", "Production Serving & Drift", ["m12", "m13"]],
          ];

  return specs.map(([id, title, prerequisites]) => ({
    id,
    title,
    description: `Covers ${title}`,
    prerequisites,
    estimatedHours: 4,
    status: prerequisites.length === 0 ? "available" : "locked",
    isRemedial: false,
    resources: [
      { title: "Docs", url: "https://developer.mozilla.org", type: "docs" },
    ],
    checkpointQuiz: [
      { question: `Quiz ${id}`, options: ["A", "B"], correctIndex: 0 },
    ],
  }));
}

function assertZeroOverlaps(
  pins: ReturnType<typeof resolvePinLayout>,
  label: string
) {
  const entries = Object.values(pins);
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      expect(
        boxesOverlap(entries[i].box, entries[j].box, 0),
        `${label}: ${entries[i].box.nodeId} overlapped ${entries[j].box.nodeId}`
      ).toBe(false);
    }
  }
}

describe("pinLayout", () => {
  it("enforces LOD rules across overview, layer, and module views", () => {
    const nodes = makeDagNodes(6);
    const layout = computeGraphLayout(nodes);

    const overviewPins = resolvePinLayout({
      nodes,
      positions: layout.positions,
      cameraPose: computeOverviewPose(layout),
      tourView: "overview",
      activeLayerIndex: 0,
      selectedNodeId: null,
      viewportWidth: 1280,
      viewportHeight: 800,
    });
    expect(
      Object.values(overviewPins).every((pin) => pin.lodMode === "badge")
    ).toBe(true);

    const layer1Pins = resolvePinLayout({
      nodes,
      positions: layout.positions,
      cameraPose: computeLayerPose(nodes, layout, 1),
      tourView: "layer",
      activeLayerIndex: 1,
      selectedNodeId: null,
      viewportWidth: 1280,
      viewportHeight: 800,
    });
    for (const node of nodes) {
      const layer = layout.positions[node.id].layer;
      expect(layer1Pins[node.id].lodMode).toBe(
        layer === 1 ? "chip" : "badge"
      );
    }

    const modulePins = resolvePinLayout({
      nodes,
      positions: layout.positions,
      cameraPose: computeModulePose(layout.positions["m4"]),
      tourView: "module",
      activeLayerIndex: 1,
      selectedNodeId: "m4",
      viewportWidth: 1280,
      viewportHeight: 800,
    });
    for (const node of nodes) {
      expect(modulePins[node.id].lodMode).toBe(
        node.id === "m4" ? "card" : "badge"
      );
    }
  });

  it.each([6, 10, 14] as const)(
    "produces zero overlapping bounding boxes for %i-node paths across all zoom levels",
    (nodeCount) => {
      const nodes = makeDagNodes(nodeCount);
      const layout = computeGraphLayout(nodes);

      // Overview
      const overviewPins = resolvePinLayout({
        nodes,
        positions: layout.positions,
        cameraPose: computeOverviewPose(layout),
        tourView: "overview",
        activeLayerIndex: 0,
        selectedNodeId: null,
        viewportWidth: 1280,
        viewportHeight: 760,
      });
      assertZeroOverlaps(overviewPins, `${nodeCount}-node overview`);

      // Every layer
      for (let layer = 0; layer <= layout.maxLayer; layer++) {
        const layerPins = resolvePinLayout({
          nodes,
          positions: layout.positions,
          cameraPose: computeLayerPose(nodes, layout, layer),
          tourView: "layer",
          activeLayerIndex: layer,
          selectedNodeId: null,
          viewportWidth: 1280,
          viewportHeight: 760,
        });
        assertZeroOverlaps(layerPins, `${nodeCount}-node layer ${layer}`);
      }

      // Representative module views
      for (const node of [nodes[0], nodes[Math.floor(nodes.length / 2)], nodes[nodes.length - 1]]) {
        const modulePins = resolvePinLayout({
          nodes,
          positions: layout.positions,
          cameraPose: computeModulePose(layout.positions[node.id]),
          tourView: "module",
          activeLayerIndex: layout.positions[node.id].layer,
          selectedNodeId: node.id,
          viewportWidth: 1280,
          viewportHeight: 760,
        });
        assertZeroOverlaps(modulePins, `${nodeCount}-node module ${node.id}`);
      }
    }
  );

  it("auto-staggers leader line heights when two projected pins overlap", () => {
    const nodes = makeDagNodes(6).slice(0, 2);
    const stackedPositions: Record<string, NodeCoordinates> = {
      m1: { x: 0, y: 0.7, z: 0, layer: 0 },
      m2: { x: 0.05, y: 0.85, z: 0.05, layer: 0 },
    };

    const resolved = resolvePinLayout({
      nodes,
      positions: stackedPositions,
      cameraPose: { position: [0, 3, 14], target: [0, 0.8, 0] },
      tourView: "layer",
      activeLayerIndex: 0,
      selectedNodeId: null,
      viewportWidth: 1280,
      viewportHeight: 720,
    });

    assertZeroOverlaps(resolved, "co-located pins");
    const heights = Object.values(resolved).map((r) => r.leaderHeightPx);
    expect(Math.min(...heights)).toBe(BASE_LEADER_HEIGHT_PX);
    expect(Math.max(...heights)).toBeGreaterThan(BASE_LEADER_HEIGHT_PX);
  });
});
