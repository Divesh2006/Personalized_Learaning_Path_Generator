import * as THREE from "three";
import type { TourView } from "../store/pathStore.ts";
import type { LearningNode, NodeCoordinates } from "../types/learningPath.ts";
import type { ComputedGraphLayout } from "../utils/layoutEngine.ts";

export type Vec3Tuple = [number, number, number];

export interface CameraPose {
  position: Vec3Tuple;
  target: Vec3Tuple;
}

export const FLIGHT_DURATION_MS = 1100;
export const OVERVIEW_LAYER_ARC_HEIGHT = 1.5;
export const MODULE_DRAWER_WIDTH_PX = 440;
export const BASE_FOG_NEAR = 30;
export const BASE_FOG_FAR = 68;
export const FLIGHT_FOG_PEAK_NEAR = 18;
export const FLIGHT_FOG_PEAK_FAR = 44;

const OVERVIEW_AZIMUTH_RAD = (32 * Math.PI) / 180;
const OVERVIEW_ELEVATION_RAD = (24 * Math.PI) / 180;
const LAYER_AZIMUTH_RAD = (20 * Math.PI) / 180;
const LAYER_ELEVATION_RAD = (13 * Math.PI) / 180;
const MODULE_AZIMUTH_RAD = (22 * Math.PI) / 180;
const MODULE_ELEVATION_RAD = (25 * Math.PI) / 180;
const MODULE_DISTANCE = 10;

export function easeInOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped < 0.5
    ? 4 * clamped * clamped * clamped
    : 1 - Math.pow(-2 * clamped + 2, 3) / 2;
}

function sphericalOffset(
  distance: number,
  azimuthRad: number,
  elevationRad: number
): Vec3Tuple {
  const cosEl = Math.cos(elevationRad);
  const x = distance * Math.sin(azimuthRad) * cosEl;
  const y = distance * Math.sin(elevationRad);
  const z = distance * Math.cos(azimuthRad) * cosEl;
  return [x, y, z];
}

function computeDistanceToFitBox(
  box: THREE.Box3,
  azimuthRad: number,
  elevationRad: number,
  fovDeg: number,
  aspect: number,
  padding = 1.6
): { center: Vec3Tuple; distance: number } {
  const centerVec = new THREE.Vector3();
  box.getCenter(centerVec);

  const paddedBox = box.clone().expandByScalar(padding);
  const size = new THREE.Vector3();
  paddedBox.getSize(size);

  // Project box extents onto view-aligned width/height/depth axes for the elevated angle.
  const cosAz = Math.abs(Math.cos(azimuthRad));
  const sinAz = Math.abs(Math.sin(azimuthRad));
  const cosEl = Math.abs(Math.cos(elevationRad));
  const sinEl = Math.abs(Math.sin(elevationRad));

  const projectedWidth = size.x * cosAz + size.z * sinAz;
  const projectedHeight = size.y * cosEl + (size.z * cosAz + size.x * sinAz) * sinEl;
  const projectedDepth = (size.z * cosAz + size.x * sinAz) * cosEl + size.y * sinEl;

  const vFovRad = (fovDeg * Math.PI) / 180;
  const tanHalfVFov = Math.tan(vFovRad / 2);
  const tanHalfHFov = tanHalfVFov * Math.max(0.6, aspect);

  const distForHeight = projectedHeight / (2 * tanHalfVFov);
  const distForWidth = projectedWidth / (2 * tanHalfHFov);
  const distance = Math.max(10, Math.max(distForHeight, distForWidth) + projectedDepth * 0.5);

  return {
    center: [
      Number(centerVec.x.toFixed(3)),
      Number(centerVec.y.toFixed(3)),
      Number(centerVec.z.toFixed(3)),
    ],
    distance: Number(distance.toFixed(3)),
  };
}

/**
 * Computes a Box3 covering the full graph for CameraControls fitToBox / framing.
 */
export function buildOverviewBox(layout: ComputedGraphLayout): THREE.Box3 {
  const min = new THREE.Vector3(...layout.bounds.min);
  const max = new THREE.Vector3(...layout.bounds.max);
  return new THREE.Box3(min, max).expandByScalar(1.4);
}

/**
 * OVERVIEW: Wide, elevated 3/4 framing fitted to the full graph bounding box.
 */
export function computeOverviewPose(
  layout: ComputedGraphLayout,
  fovDeg = 42,
  aspect = 16 / 9
): CameraPose {
  const box = buildOverviewBox(layout);
  const { center, distance } = computeDistanceToFitBox(
    box,
    OVERVIEW_AZIMUTH_RAD,
    OVERVIEW_ELEVATION_RAD,
    fovDeg,
    aspect,
    0.8
  );
  const [ox, oy, oz] = sphericalOffset(
    distance,
    OVERVIEW_AZIMUTH_RAD,
    OVERVIEW_ELEVATION_RAD
  );

  return {
    position: [
      Number((center[0] + ox).toFixed(3)),
      Number((center[1] + oy).toFixed(3)),
      Number((center[2] + oz).toFixed(3)),
    ],
    target: center,
  };
}

/**
 * Collects all nodes in `layerIndex` along with their direct prerequisite parents
 * and direct dependent children.
 */
export function collectLayerNeighborhoodIds(
  nodes: LearningNode[],
  positions: Record<string, NodeCoordinates>,
  layerIndex: number
): string[] {
  const layerIds = new Set<string>();
  for (const node of nodes) {
    if (positions[node.id]?.layer === layerIndex) {
      layerIds.add(node.id);
    }
  }

  if (layerIds.size === 0) {
    return nodes.map((n) => n.id);
  }

  const neighborhood = new Set<string>(layerIds);
  for (const node of nodes) {
    if (layerIds.has(node.id)) {
      for (const prereqId of node.prerequisites) {
        if (positions[prereqId]) {
          neighborhood.add(prereqId);
        }
      }
    }
    if (node.prerequisites.some((prereqId) => layerIds.has(prereqId))) {
      neighborhood.add(node.id);
    }
  }

  return Array.from(neighborhood);
}

/**
 * LAYER: Closer, lower-angle framing covering one layer plus its direct parents and children.
 */
export function computeLayerPose(
  nodes: LearningNode[],
  layout: ComputedGraphLayout,
  layerIndex: number,
  fovDeg = 42,
  aspect = 16 / 9
): CameraPose {
  const ids = collectLayerNeighborhoodIds(nodes, layout.positions, layerIndex);
  const box = new THREE.Box3();
  const layerCenterAccum = new THREE.Vector3();
  let layerCount = 0;

  for (const id of ids) {
    const pos = layout.positions[id];
    if (!pos) continue;
    const vec = new THREE.Vector3(pos.x, pos.y, pos.z);
    box.expandByPoint(vec);
    if (pos.layer === layerIndex) {
      layerCenterAccum.add(vec);
      layerCount++;
    }
  }

  if (box.isEmpty()) {
    return computeOverviewPose(layout, fovDeg, aspect);
  }

  const { center, distance } = computeDistanceToFitBox(
    box,
    LAYER_AZIMUTH_RAD,
    LAYER_ELEVATION_RAD,
    fovDeg,
    aspect,
    0.9
  );

  // Bias target Y slightly toward the active layer while framing direct parents/children.
  const layerCenterY =
    layerCount > 0 ? layerCenterAccum.y / layerCount : center[1];
  const target: Vec3Tuple = [
    center[0],
    Number((center[1] * 0.45 + layerCenterY * 0.55).toFixed(3)),
    center[2],
  ];

  const closerDistance = Math.max(8, distance * 0.84);
  const [ox, oy, oz] = sphericalOffset(
    closerDistance,
    LAYER_AZIMUTH_RAD,
    LAYER_ELEVATION_RAD
  );

  return {
    position: [
      Number((target[0] + ox).toFixed(3)),
      Number((target[1] + oy).toFixed(3)),
      Number((target[2] + oz).toFixed(3)),
    ],
    target,
  };
}

/**
 * MODULE: 10 units (~9-11 range) from the node at 25 degree elevation.
 */
export function computeModulePose(nodePosition: NodeCoordinates): CameraPose {
  const [ox, oy, oz] = sphericalOffset(
    MODULE_DISTANCE,
    MODULE_AZIMUTH_RAD,
    MODULE_ELEVATION_RAD
  );

  return {
    position: [
      Number((nodePosition.x + ox).toFixed(3)),
      Number((nodePosition.y + oy).toFixed(3)),
      Number((nodePosition.z + oz).toFixed(3)),
    ],
    target: [nodePosition.x, nodePosition.y, nodePosition.z],
  };
}

/**
 * Computes horizontal lens-shift offsetX for PerspectiveCamera.setViewOffset
 * so the module target sits centered in the visible canvas (width minus 440px drawer).
 */
export function computeDrawerViewOffsetX(
  canvasWidth: number,
  isModuleOpen: boolean,
  drawerWidthPx = MODULE_DRAWER_WIDTH_PX
): number {
  if (!isModuleOpen || canvasWidth < 768) {
    return 0;
  }
  return Math.min(drawerWidthPx / 2, canvasWidth * 0.28);
}

/**
 * Returns the vertical mid-flight arc (+1.5 units peak) for overview <-> layer flights.
 */
export function computeFlightArcY(
  fromView: TourView,
  toView: TourView,
  progress: number
): number {
  const isOverviewLayerPair =
    (fromView === "overview" && toView === "layer") ||
    (fromView === "layer" && toView === "overview");
  if (!isOverviewLayerPair) {
    return 0;
  }
  const clamped = Math.max(0, Math.min(1, progress));
  return Math.sin(Math.PI * clamped) * OVERVIEW_LAYER_ARC_HEIGHT;
}

/**
 * Eases depth fog near/far boundaries closer mid-flight and back to resting bounds.
 */
export function computeFlightFogRange(progress: number): {
  near: number;
  far: number;
} {
  const clamped = Math.max(0, Math.min(1, progress));
  const pulse = Math.sin(Math.PI * clamped);
  return {
    near: BASE_FOG_NEAR - (BASE_FOG_NEAR - FLIGHT_FOG_PEAK_NEAR) * pulse,
    far: BASE_FOG_FAR - (BASE_FOG_FAR - FLIGHT_FOG_PEAK_FAR) * pulse,
  };
}
