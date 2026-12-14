import type { LearningNode, NodeCoordinates } from "../types/learningPath.ts";

export interface GraphBounds {
  min: [number, number, number];
  max: [number, number, number];
  center: [number, number, number];
  radius: number;
}

export interface ComputedGraphLayout {
  positions: Record<string, NodeCoordinates>;
  maxLayer: number;
  bounds: GraphBounds;
}

const LAYER_STEP_Y = 2.8;
const BASE_Y = 0.7;
const NODE_SPACING_X = 3.5;

/**
 * Computes topological layer depth (longest path from root prerequisites)
 * using cycle-guarded DFS memoization.
 */
function computeTopologicalLayers(nodes: LearningNode[]): Map<string, number> {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const memo = new Map<string, number>();
  const visiting = new Set<string>();

  function getLayer(nodeId: string): number {
    const cached = memo.get(nodeId);
    if (cached !== undefined) {
      return cached;
    }
    if (visiting.has(nodeId)) {
      return 0;
    }
    visiting.add(nodeId);

    const node = byId.get(nodeId);
    let maxParentLayer = -1;
    if (node) {
      for (const prereqId of node.prerequisites) {
        if (byId.has(prereqId)) {
          maxParentLayer = Math.max(maxParentLayer, getLayer(prereqId));
        }
      }
    }

    visiting.delete(nodeId);
    const layer = maxParentLayer + 1;
    memo.set(nodeId, layer);
    return layer;
  }

  for (const node of nodes) {
    getLayer(node.id);
  }

  return memo;
}

/**
 * Computes a deterministic, collision-free 3D layered DAG layout:
 * - Y-axis encodes topological depth (foundations at the bottom, synthesis above)
 * - X/Z-axis uses parent-barycenter ordering and a shallow studio arc per layer
 *   to reduce edge crossings and prevent node overlap
 */
export function computeGraphLayout(nodes: LearningNode[]): ComputedGraphLayout {
  if (nodes.length === 0) {
    return {
      positions: {},
      maxLayer: 0,
      bounds: {
        min: [0, 0, 0],
        max: [0, 0, 0],
        center: [0, 0.7, 0],
        radius: 5,
      },
    };
  }

  const layers = computeTopologicalLayers(nodes);
  const originalOrder = new Map(nodes.map((node, index) => [node.id, index]));

  let maxLayer = 0;
  const nodesByLayer = new Map<number, LearningNode[]>();
  for (const node of nodes) {
    const layer = layers.get(node.id) ?? 0;
    maxLayer = Math.max(maxLayer, layer);
    const bucket = nodesByLayer.get(layer) ?? [];
    bucket.push(node);
    nodesByLayer.set(layer, bucket);
  }

  const positions: Record<string, NodeCoordinates> = {};

  for (let layer = 0; layer <= maxLayer; layer++) {
    const bucket = nodesByLayer.get(layer) ?? [];

    // Order nodes in higher layers by parent average X (barycenter) to minimize edge crossings.
    bucket.sort((a, b) => {
      const avgParentX = (node: LearningNode): number | null => {
        const xs = node.prerequisites
          .map((id) => positions[id]?.x)
          .filter((val): val is number => val !== undefined);
        if (xs.length === 0) return null;
        return xs.reduce((acc, v) => acc + v, 0) / xs.length;
      };

      const ax = avgParentX(a);
      const bx = avgParentX(b);
      if (ax !== null && bx !== null && Math.abs(ax - bx) > 0.001) {
        return ax - bx;
      }
      if (a.isRemedial !== b.isRemedial) {
        return a.isRemedial ? -1 : 1;
      }
      return (originalOrder.get(a.id) ?? 0) - (originalOrder.get(b.id) ?? 0);
    });

    const count = bucket.length;
    const y = Number((BASE_Y + layer * LAYER_STEP_Y).toFixed(3));

    // When a layer has a single node with parents, nudge lightly toward parent centroid
    // while keeping total width balanced around X = 0.
    bucket.forEach((node, idx) => {
      let x = (idx - (count - 1) / 2) * NODE_SPACING_X;
      let z = 0;

      if (count === 1 && node.prerequisites.length > 0) {
        const parentXs = node.prerequisites
          .map((id) => positions[id]?.x)
          .filter((val): val is number => val !== undefined);
        if (parentXs.length > 0) {
          const avgX =
            parentXs.reduce((sum, val) => sum + val, 0) / parentXs.length;
          x = Number((avgX * 0.65).toFixed(3));
        }
        z = node.isRemedial ? 0.65 : 0;
      } else if (count > 1) {
        const normalized = idx / (count - 1) - 0.5; // -0.5 .. +0.5
        // Gentle concave arc in Z so horizontal siblings separate cleanly in 3D space.
        z = Number(
          ((-Math.cos(normalized * Math.PI) + 0.5) * 1.6).toFixed(3)
        );
      }

      positions[node.id] = {
        x: Number(x.toFixed(3)),
        y,
        z,
        layer,
      };
    });
  }

  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  for (const pos of Object.values(positions)) {
    minX = Math.min(minX, pos.x);
    minY = Math.min(minY, pos.y);
    minZ = Math.min(minZ, pos.z);
    maxX = Math.max(maxX, pos.x);
    maxY = Math.max(maxY, pos.y);
    maxZ = Math.max(maxZ, pos.z);
  }

  const centerX = Number(((minX + maxX) / 2).toFixed(3));
  const centerY = Number(((minY + maxY) / 2).toFixed(3));
  const centerZ = Number(((minZ + maxZ) / 2).toFixed(3));

  const spanX = maxX - minX;
  const spanY = maxY - minY;
  const spanZ = maxZ - minZ;
  const radius = Number(
    Math.max(5, Math.hypot(spanX, spanY, spanZ) * 0.5 + 2.5).toFixed(3)
  );

  return {
    positions,
    maxLayer,
    bounds: {
      min: [minX, minY, minZ],
      max: [maxX, maxY, maxZ],
      center: [centerX, centerY, centerZ],
      radius,
    },
  };
}
