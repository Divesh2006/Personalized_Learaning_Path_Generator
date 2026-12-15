import * as THREE from "three";
import type { TourView } from "../store/pathStore.ts";
import type { LearningNode, NodeCoordinates } from "../types/learningPath.ts";
import { type CameraPose, computeDrawerViewOffsetX } from "./tourLevels.ts";

export type PinLodMode = "badge" | "chip" | "card";

export interface ScreenBox {
  nodeId: string;
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface PinResolution {
  lodMode: PinLodMode;
  leaderHeightPx: number;
  screenX: number;
  screenY: number;
  box: ScreenBox;
}

export interface ResolvePinLayoutParams {
  nodes: LearningNode[];
  positions: Record<string, NodeCoordinates>;
  cameraPose: CameraPose;
  tourView: TourView;
  activeLayerIndex: number;
  selectedNodeId: string | null;
  viewportWidth: number;
  viewportHeight: number;
  fovDeg?: number;
}

export const BASE_LEADER_HEIGHT_PX = 28;
export const HOVER_LEADER_EXTENSION_PX = 12;
export const STAGGER_STEP_PX = 34;

const BADGE_SIZE_PX = 28;
const CHIP_HEIGHT_PX = 28;
const CARD_WIDTH_PX = 216;
const CARD_HEIGHT_PX = 68;
const PIN_ANCHOR_OFFSET_Y = 0.29;
const BOX_MARGIN_PX = 6;

export function getPinLodMode(
  node: LearningNode,
  layer: number,
  tourView: TourView,
  activeLayerIndex: number,
  selectedNodeId: string | null
): PinLodMode {
  if (tourView === "module") {
    return node.id === selectedNodeId ? "card" : "badge";
  }
  if (tourView === "layer") {
    return layer === activeLayerIndex ? "chip" : "badge";
  }
  return "badge";
}

function estimateChipWidth(title: string): number {
  const clampedChars = Math.min(24, Math.max(8, title.length));
  return Math.min(184, Math.round(72 + clampedChars * 6.2));
}

export function computePinLabelBox(
  nodeId: string,
  title: string,
  screenX: number,
  screenY: number,
  leaderHeightPx: number,
  lodMode: PinLodMode
): ScreenBox {
  const badgeCenterY = screenY - leaderHeightPx - BADGE_SIZE_PX / 2;

  if (lodMode === "card") {
    const halfW = CARD_WIDTH_PX / 2;
    return {
      nodeId,
      left: screenX - halfW,
      top: screenY - leaderHeightPx - CARD_HEIGHT_PX,
      right: screenX + halfW,
      bottom: screenY - leaderHeightPx,
    };
  }

  if (lodMode === "chip") {
    const chipWidth = estimateChipWidth(title);
    const halfH = Math.max(BADGE_SIZE_PX, CHIP_HEIGHT_PX) / 2;
    return {
      nodeId,
      left: screenX - BADGE_SIZE_PX / 2,
      top: badgeCenterY - halfH,
      right: screenX + BADGE_SIZE_PX / 2 + chipWidth,
      bottom: badgeCenterY + halfH,
    };
  }

  // "badge" mode
  const halfBadge = BADGE_SIZE_PX / 2;
  return {
    nodeId,
    left: screenX - halfBadge,
    top: badgeCenterY - halfBadge,
    right: screenX + halfBadge,
    bottom: badgeCenterY + halfBadge,
  };
}

export function boxesOverlap(
  a: ScreenBox,
  b: ScreenBox,
  marginPx = BOX_MARGIN_PX
): boolean {
  return !(
    a.right + marginPx <= b.left ||
    b.right + marginPx <= a.left ||
    a.bottom + marginPx <= b.top ||
    b.bottom + marginPx <= a.top
  );
}

/**
 * Projects 3D node pin anchors into 2D screen coordinates for the active camera pose
 * and automatically staggers leader line heights upward so zero visible labels overlap.
 */
export function resolvePinLayout({
  nodes,
  positions,
  cameraPose,
  tourView,
  activeLayerIndex,
  selectedNodeId,
  viewportWidth,
  viewportHeight,
  fovDeg = 42,
}: ResolvePinLayoutParams): Record<string, PinResolution> {
  const safeW = Math.max(320, viewportWidth);
  const safeH = Math.max(240, viewportHeight);

  const camera = new THREE.PerspectiveCamera(fovDeg, safeW / safeH, 0.1, 150);
  camera.position.set(...cameraPose.position);
  camera.lookAt(...cameraPose.target);

  const offsetX = computeDrawerViewOffsetX(
    safeW,
    tourView === "module" && Boolean(selectedNodeId)
  );
  if (offsetX > 0) {
    camera.setViewOffset(safeW, safeH, offsetX, 0, safeW, safeH);
  }
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();

  interface ProjectedPin {
    node: LearningNode;
    screenX: number;
    screenY: number;
    lodMode: PinLodMode;
    depth: number;
  }

  const projected: ProjectedPin[] = [];
  const vec = new THREE.Vector3();

  for (const node of nodes) {
    const pos = positions[node.id];
    if (!pos) continue;

    vec.set(pos.x, pos.y + PIN_ANCHOR_OFFSET_Y, pos.z);
    const camSpace = vec.clone().applyMatrix4(camera.matrixWorldInverse);
    vec.project(camera);

    const screenX = (vec.x * 0.5 + 0.5) * safeW;
    const screenY = (-vec.y * 0.5 + 0.5) * safeH;
    const lodMode = getPinLodMode(
      node,
      pos.layer,
      tourView,
      activeLayerIndex,
      selectedNodeId
    );

    projected.push({
      node,
      screenX,
      screenY,
      lodMode,
      depth: -camSpace.z,
    });
  }

  // Place lower-on-screen pins (larger screenY) first so higher pins lift above them,
  // avoiding unnecessary leader-line crossings.
  projected.sort((a, b) => {
    if (Math.abs(b.screenY - a.screenY) > 1) {
      return b.screenY - a.screenY;
    }
    return a.screenX - b.screenX;
  });

  const placedBoxes: ScreenBox[] = [];
  const result: Record<string, PinResolution> = {};

  for (const item of projected) {
    let leaderHeightPx = BASE_LEADER_HEIGHT_PX;
    let candidateBox = computePinLabelBox(
      item.node.id,
      item.node.title,
      item.screenX,
      item.screenY,
      leaderHeightPx,
      item.lodMode
    );

    let guard = 0;
    while (guard < 40) {
      const colliding = placedBoxes.find((other) =>
        boxesOverlap(candidateBox, other)
      );
      if (!colliding) {
        break;
      }

      // Lift candidate strictly above the colliding box in one clean step.
      const desiredBottom = colliding.top - BOX_MARGIN_PX - 2;
      const neededHeight = Math.ceil(item.screenY - desiredBottom);

      const nextStep = Math.max(
        leaderHeightPx + STAGGER_STEP_PX,
        Math.ceil(neededHeight / 8) * 8
      );
      leaderHeightPx = nextStep;
      candidateBox = computePinLabelBox(
        item.node.id,
        item.node.title,
        item.screenX,
        item.screenY,
        leaderHeightPx,
        item.lodMode
      );
      guard++;
    }

    placedBoxes.push(candidateBox);
    result[item.node.id] = {
      lodMode: item.lodMode,
      leaderHeightPx,
      screenX: Number(item.screenX.toFixed(1)),
      screenY: Number(item.screenY.toFixed(1)),
      box: candidateBox,
    };
  }

  return result;
}
