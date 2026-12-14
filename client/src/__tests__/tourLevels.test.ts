import { describe, expect, it } from "vitest";
import {
  BASE_FOG_FAR,
  BASE_FOG_NEAR,
  OVERVIEW_LAYER_ARC_HEIGHT,
  collectLayerNeighborhoodIds,
  computeDrawerViewOffsetX,
  computeFlightArcY,
  computeFlightFogRange,
  computeLayerPose,
  computeModulePose,
  computeOverviewPose,
} from "../scene/tourLevels.ts";
import type { LearningNode } from "../types/learningPath.ts";
import { computeGraphLayout } from "../utils/layoutEngine.ts";

function makeNode(id: string, prerequisites: string[]): LearningNode {
  return {
    id,
    title: `Module ${id}`,
    description: `Covers ${id}`,
    prerequisites,
    estimatedHours: 3,
    status: prerequisites.length === 0 ? "available" : "locked",
    isRemedial: false,
    resources: [
      { title: "Docs", url: "https://developer.mozilla.org", type: "docs" },
    ],
    checkpointQuiz: [
      { question: "Q?", options: ["A", "B"], correctIndex: 0 },
    ],
  };
}

function distanceBetween(
  a: [number, number, number],
  b: [number, number, number]
): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

describe("tourLevels", () => {
  const nodes: LearningNode[] = [
    makeNode("l0-a", []),
    makeNode("l0-b", []),
    makeNode("l1-a", ["l0-a"]),
    makeNode("l1-b", ["l0-a", "l0-b"]),
    makeNode("l2-a", ["l1-a", "l1-b"]),
    makeNode("l3-a", ["l2-a"]),
  ];
  const layout = computeGraphLayout(nodes);

  it("computes an elevated 3/4 overview pose wider than layer and module poses", () => {
    const overview = computeOverviewPose(layout);
    const layer1 = computeLayerPose(nodes, layout, 1);

    const overviewDist = distanceBetween(overview.position, overview.target);
    const layerDist = distanceBetween(layer1.position, layer1.target);

    expect(overview.position[0]).toBeGreaterThan(overview.target[0]);
    expect(overview.position[1]).toBeGreaterThan(overview.target[1]);
    expect(overview.position[2]).toBeGreaterThan(overview.target[2]);
    expect(overviewDist).toBeGreaterThan(layerDist);
  });

  it("collects layer nodes plus direct parents and children for LAYER framing", () => {
    const neighborhood = collectLayerNeighborhoodIds(nodes, layout.positions, 1);
    expect(neighborhood.sort()).toEqual(["l0-a", "l0-b", "l1-a", "l1-b", "l2-a"]);
    expect(neighborhood).not.toContain("l3-a");

    const overview = computeOverviewPose(layout);
    const layer = computeLayerPose(nodes, layout, 1);
    const overviewElevation = Math.atan2(
      overview.position[1] - overview.target[1],
      Math.hypot(
        overview.position[0] - overview.target[0],
        overview.position[2] - overview.target[2]
      )
    );
    const layerElevation = Math.atan2(
      layer.position[1] - layer.target[1],
      Math.hypot(
        layer.position[0] - layer.target[0],
        layer.position[2] - layer.target[2]
      )
    );
    expect(layerElevation).toBeLessThan(overviewElevation);
  });

  it("computes MODULE pose ~9-11 units away at 25 degree elevation", () => {
    const pos = layout.positions["l1-a"];
    const modulePose = computeModulePose(pos);

    const dist = distanceBetween(modulePose.position, modulePose.target);
    expect(dist).toBeGreaterThanOrEqual(9);
    expect(dist).toBeLessThanOrEqual(11);

    const horizontalDist = Math.hypot(
      modulePose.position[0] - modulePose.target[0],
      modulePose.position[2] - modulePose.target[2]
    );
    const elevationDeg =
      (Math.atan2(modulePose.position[1] - modulePose.target[1], horizontalDist) *
        180) /
      Math.PI;
    expect(elevationDeg).toBeCloseTo(25, 1);
  });

  it("computes horizontal setViewOffset shift for the 440px drawer on desktop", () => {
    expect(computeDrawerViewOffsetX(1280, false)).toBe(0);
    expect(computeDrawerViewOffsetX(640, true)).toBe(0);
    expect(computeDrawerViewOffsetX(1440, true)).toBe(220);
  });

  it("computes +1.5 mid-flight arc for overview <-> layer and eases depth fog density", () => {
    expect(computeFlightArcY("overview", "layer", 0)).toBeCloseTo(0, 5);
    expect(computeFlightArcY("overview", "layer", 0.5)).toBeCloseTo(
      OVERVIEW_LAYER_ARC_HEIGHT,
      5
    );
    expect(computeFlightArcY("layer", "overview", 0.5)).toBeCloseTo(
      OVERVIEW_LAYER_ARC_HEIGHT,
      5
    );
    expect(computeFlightArcY("overview", "layer", 1)).toBeCloseTo(0, 5);
    expect(computeFlightArcY("layer", "module", 0.5)).toBe(0);

    const startFog = computeFlightFogRange(0);
    const midFog = computeFlightFogRange(0.5);
    const endFog = computeFlightFogRange(1);

    expect(startFog.near).toBeCloseTo(BASE_FOG_NEAR, 5);
    expect(startFog.far).toBeCloseTo(BASE_FOG_FAR, 5);
    expect(midFog.near).toBeLessThan(BASE_FOG_NEAR);
    expect(midFog.far).toBeLessThan(BASE_FOG_FAR);
    expect(endFog.near).toBeCloseTo(BASE_FOG_NEAR, 5);
    expect(endFog.far).toBeCloseTo(BASE_FOG_FAR, 5);
  });
});
