import type { LearningNode, LearningPath } from "../types/learningPath.ts";

export const MAX_REMEDIAL_DEPTH_PER_ORIGINAL = 2;

export interface QuizEvaluationResult {
  passed: boolean;
  correctCount: number;
  totalCount: number;
  requiredCount: number;
  firstFailedQuestion: string | null;
}

export interface PathProgressMetrics {
  totalNodes: number;
  completedNodes: number;
  availableNodes: number;
  lockedNodes: number;
  remedialNodes: number;
  completionPercent: number;
  totalEstimatedHours: number;
  completedHours: number;
  remainingHours: number;
  estimatedWeeksRemaining: number;
}

/**
 * Validates that a URL uses strictly http:// or https:// with a non-empty host.
 * Blocks javascript:, data:, vbscript:, file:, and malformed/relative URLs.
 */
export function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      parsed.hostname.length > 0
    );
  } catch {
    return false;
  }
}

/**
 * Returns the trimmed URL if strictly http:// or https://, otherwise null.
 */
export function sanitizeResourceUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  return isSafeHttpUrl(trimmed) ? trimmed : null;
}

/**
 * Validates that a paper URL uses strictly https:// with a non-empty host.
 */
export function sanitizeHttpsUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" && parsed.hostname.length > 0
      ? trimmed
      : null;
  } catch {
    return null;
  }
}

/**
 * Recomputes node availability across the DAG:
 * - Already completed nodes remain completed
 * - Nodes with empty prerequisites become available (if not completed)
 * - Nodes whose prerequisites are ALL completed become available
 * - All other nodes become locked
 */
export function recomputeNodeStatuses(nodes: LearningNode[]): LearningNode[] {
  const statusById = new Map<string, LearningNode["status"]>(
    nodes.map((node) => [node.id, node.status])
  );

  let changed = true;
  let nextNodes = nodes.map((node) => ({ ...node }));

  // Iterate until status stabilizes in case upstream completion state changed.
  while (changed) {
    changed = false;
    nextNodes = nextNodes.map((node) => {
      if (node.status === "completed") {
        statusById.set(node.id, "completed");
        return node;
      }

      const allPrereqsCompleted = node.prerequisites.every(
        (prereqId) => statusById.get(prereqId) === "completed"
      );
      const nextStatus = allPrereqsCompleted ? "available" : "locked";
      if (nextStatus !== node.status) {
        changed = true;
      }
      statusById.set(node.id, nextStatus);
      return { ...node, status: nextStatus };
    });
  }

  return nextNodes;
}

/**
 * Normalizes initial availability when a path is first generated or loaded.
 */
export function initializeLearningPathStatuses(
  path: LearningPath
): LearningPath {
  return {
    ...path,
    nodes: recomputeNodeStatuses(
      path.nodes.map((node) => ({
        ...node,
        status: node.status === "completed" ? "completed" : "locked",
      }))
    ),
  };
}

/**
 * Required number of correct answers to pass a checkpoint quiz.
 * - 1 or 2 questions: all must be correct
 * - 3+ questions: at least ceil(total * 0.66) (e.g. 2/3, 3/4, 4/5)
 */
export function getRequiredQuizCorrectCount(totalQuestions: number): number {
  if (totalQuestions <= 2) {
    return Math.max(1, totalQuestions);
  }
  return Math.ceil(totalQuestions * 0.66);
}

/**
 * Evaluates a user's selected option indexes against a node's checkpoint quiz.
 */
export function evaluateQuizAttempt(
  node: LearningNode,
  selectedOptionIndices: number[]
): QuizEvaluationResult {
  const totalCount = node.checkpointQuiz.length;
  const requiredCount = getRequiredQuizCorrectCount(totalCount);

  let correctCount = 0;
  let firstFailedQuestion: string | null = null;

  for (let i = 0; i < totalCount; i++) {
    const question = node.checkpointQuiz[i];
    const chosen = selectedOptionIndices[i];
    if (chosen === question.correctIndex) {
      correctCount++;
    } else if (firstFailedQuestion === null) {
      firstFailedQuestion = question.question;
    }
  }

  return {
    passed: correctCount >= requiredCount,
    correctCount,
    totalCount,
    requiredCount,
    firstFailedQuestion,
  };
}

/**
 * Marks a target node as completed (only if currently available/completed)
 * and propagates unlock transitions to downstream dependent nodes.
 */
export function markNodeCompletedAndPropagate(
  nodes: LearningNode[],
  nodeId: string
): LearningNode[] {
  const target = nodes.find((n) => n.id === nodeId);
  if (!target || target.status === "locked") {
    return nodes;
  }

  const updated = nodes.map((node) =>
    node.id === nodeId ? { ...node, status: "completed" as const } : node
  );

  return recomputeNodeStatuses(updated);
}

/**
 * Resolves the remedial depth associated with a target node's original non-remedial module.
 * Handles both failing an original node directly and failing an already-inserted remedial node.
 */
export function getRemedialDepthForTarget(
  nodes: LearningNode[],
  targetNodeId: string
): number {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const dependentsById = new Map<string, LearningNode[]>();
  for (const node of nodes) {
    for (const prereqId of node.prerequisites) {
      const list = dependentsById.get(prereqId) ?? [];
      list.push(node);
      dependentsById.set(prereqId, list);
    }
  }

  const target = byId.get(targetNodeId);
  if (!target) {
    return 0;
  }

  // If target is itself remedial, walk downstream through remedial nodes
  // until reaching the original non-remedial node it guards.
  let originalAnchorId = target.id;
  if (target.isRemedial) {
    const queue = [target.id];
    const visited = new Set<string>();
    while (queue.length > 0) {
      const currentId = queue.shift()!;
      if (visited.has(currentId)) continue;
      visited.add(currentId);

      const children = dependentsById.get(currentId) ?? [];
      for (const child of children) {
        if (!child.isRemedial) {
          originalAnchorId = child.id;
          queue.length = 0;
          break;
        }
        queue.push(child.id);
      }
    }
  }

  // Count remedial nodes attached upstream of originalAnchorId before hitting non-remedial nodes.
  let remedialCount = 0;
  const anchor = byId.get(originalAnchorId);
  if (!anchor) {
    return 0;
  }

  const upstreamQueue = [...anchor.prerequisites];
  const visitedUpstream = new Set<string>();
  while (upstreamQueue.length > 0) {
    const id = upstreamQueue.shift()!;
    if (visitedUpstream.has(id)) continue;
    visitedUpstream.add(id);

    const node = byId.get(id);
    if (!node || !node.isRemedial) {
      continue;
    }
    remedialCount++;
    for (const prereqId of node.prerequisites) {
      upstreamQueue.push(prereqId);
    }
  }

  return remedialCount;
}

export function canInsertRemedialNode(
  nodes: LearningNode[],
  targetNodeId: string
): boolean {
  return (
    getRemedialDepthForTarget(nodes, targetNodeId) <
    MAX_REMEDIAL_DEPTH_PER_ORIGINAL
  );
}

/**
 * Inserts a remedial node immediately upstream of targetNodeId:
 * - newNode.prerequisites = target's previous prerequisites
 * - target.prerequisites = [newNode.id]
 * - target becomes locked until newNode is completed
 * - capped at MAX_REMEDIAL_DEPTH_PER_ORIGINAL (2) per original node
 */
export function insertRemedialNode(
  nodes: LearningNode[],
  targetNodeId: string,
  incomingNode: LearningNode
): { nodes: LearningNode[]; inserted: boolean; capped: boolean } {
  const target = nodes.find((n) => n.id === targetNodeId);
  if (!target) {
    return { nodes, inserted: false, capped: false };
  }

  if (!canInsertRemedialNode(nodes, targetNodeId)) {
    return { nodes, inserted: false, capped: true };
  }

  if (nodes.some((n) => n.id === incomingNode.id)) {
    return { nodes, inserted: false, capped: false };
  }

  const previousPrereqs = [...target.prerequisites];
  const normalizedNewNode: LearningNode = {
    ...incomingNode,
    isRemedial: true,
    prerequisites: previousPrereqs,
    status: "available",
  };

  const nextNodes = nodes.map((node) => {
    if (node.id === targetNodeId) {
      return {
        ...node,
        prerequisites: [normalizedNewNode.id],
        status: "locked" as const,
      };
    }
    return node;
  });

  const targetIndex = nextNodes.findIndex((n) => n.id === targetNodeId);
  const withInserted = [
    ...nextNodes.slice(0, targetIndex),
    normalizedNewNode,
    ...nextNodes.slice(targetIndex),
  ];

  return {
    nodes: recomputeNodeStatuses(withInserted),
    inserted: true,
    capped: false,
  };
}

/**
 * Computes completion and remaining-time telemetry for a learning path.
 */
export function computePathProgress(path: LearningPath): PathProgressMetrics {
  const totalNodes = path.nodes.length;
  let completedNodes = 0;
  let availableNodes = 0;
  let lockedNodes = 0;
  let remedialNodes = 0;
  let totalEstimatedHours = 0;
  let completedHours = 0;

  for (const node of path.nodes) {
    totalEstimatedHours += node.estimatedHours;
    if (node.isRemedial) {
      remedialNodes++;
    }
    if (node.status === "completed") {
      completedNodes++;
      completedHours += node.estimatedHours;
    } else if (node.status === "available") {
      availableNodes++;
    } else {
      lockedNodes++;
    }
  }

  const remainingHours = Math.max(
    0,
    Number((totalEstimatedHours - completedHours).toFixed(1))
  );
  const completionPercent =
    totalNodes === 0 ? 0 : Math.round((completedNodes / totalNodes) * 100);
  const estimatedWeeksRemaining =
    path.weeklyHours > 0
      ? Number((remainingHours / path.weeklyHours).toFixed(1))
      : 0;

  return {
    totalNodes,
    completedNodes,
    availableNodes,
    lockedNodes,
    remedialNodes,
    completionPercent,
    totalEstimatedHours: Number(totalEstimatedHours.toFixed(1)),
    completedHours: Number(completedHours.toFixed(1)),
    remainingHours,
    estimatedWeeksRemaining,
  };
}
