import {
  LearningNodeSchema,
  LearningPathSchema,
  RecalibrateResponseSchema,
  type LearningNode,
  type LearningPath,
  type NodeSummary,
  type RecalibrateResponse,
} from "../schemas/index.js";

export class ValidationError extends Error {
  public readonly issues: string[];

  constructor(message: string, issues: string[]) {
    super(issues.length > 0 ? `${message}: ${issues.join("; ")}` : message);
    this.name = "ValidationError";
    this.issues = issues;
  }
}

/**
 * Checks that a string is a syntactically valid http:// or https:// URL.
 * Rejects javascript:, data:, file:, relative paths, and empty hosts.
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

interface TopologicalNodeLike {
  id: string;
  prerequisites: string[];
}

/**
 * Runs Kahn's topological sort across a set of nodes.
 * Returns any cycle/unresolvable node IDs if the graph is not a strict DAG.
 */
export function detectGraphCycle(nodes: TopologicalNodeLike[]): string[] {
  const inDegree = new Map<string, number>();
  const dependents = new Map<string, string[]>();

  for (const node of nodes) {
    inDegree.set(node.id, 0);
    dependents.set(node.id, []);
  }

  for (const node of nodes) {
    const seenPrereqs = new Set<string>();
    for (const prereqId of node.prerequisites) {
      if (seenPrereqs.has(prereqId)) {
        continue;
      }
      seenPrereqs.add(prereqId);
      const list = dependents.get(prereqId);
      if (list) {
        list.push(node.id);
        inDegree.set(node.id, (inDegree.get(node.id) ?? 0) + 1);
      }
    }
  }

  const queue: string[] = [];
  for (const [id, degree] of inDegree.entries()) {
    if (degree === 0) {
      queue.push(id);
    }
  }

  let visitedCount = 0;
  let head = 0;
  while (head < queue.length) {
    const currentId = queue[head++];
    visitedCount++;

    for (const dependentId of dependents.get(currentId) ?? []) {
      const nextDegree = (inDegree.get(dependentId) ?? 0) - 1;
      inDegree.set(dependentId, nextDegree);
      if (nextDegree === 0) {
        queue.push(dependentId);
      }
    }
  }

  if (visitedCount === nodes.length) {
    return [];
  }

  const cyclicIds: string[] = [];
  for (const [id, degree] of inDegree.entries()) {
    if (degree > 0) {
      cyclicIds.push(id);
    }
  }
  return cyclicIds;
}

function collectNodeSemanticIssues(
  node: LearningNode,
  validNodeIds: Set<string>
): string[] {
  const issues: string[] = [];

  for (const resource of node.resources) {
    if (!isSafeHttpUrl(resource.url)) {
      issues.push(
        `Node "${node.id}" has unsafe or invalid URL "${resource.url}"`
      );
    }
  }

  for (const paper of node.papers ?? []) {
    try {
      const parsedUrl = new URL(paper.url);
      if (parsedUrl.protocol !== "https:" || !parsedUrl.hostname) {
        issues.push(
          `Node "${node.id}" paper "${paper.title}" must use https://`
        );
      }
    } catch {
      issues.push(
        `Node "${node.id}" paper "${paper.title}" has invalid URL`
      );
    }
  }

  for (const [qIndex, question] of node.checkpointQuiz.entries()) {
    if (
      !Number.isInteger(question.correctIndex) ||
      question.correctIndex < 0 ||
      question.correctIndex >= question.options.length
    ) {
      issues.push(
        `Node "${node.id}" quiz[${qIndex}] correctIndex (${question.correctIndex}) is outside options range [0..${question.options.length - 1}]`
      );
    }
  }

  const seenPrereqs = new Set<string>();
  for (const prereqId of node.prerequisites) {
    if (prereqId === node.id) {
      issues.push(`Node "${node.id}" cannot list itself as a prerequisite`);
      continue;
    }
    if (!validNodeIds.has(prereqId)) {
      issues.push(
        `Node "${node.id}" references unknown prerequisite "${prereqId}"`
      );
      continue;
    }
    if (seenPrereqs.has(prereqId)) {
      issues.push(
        `Node "${node.id}" lists duplicate prerequisite "${prereqId}"`
      );
    }
    seenPrereqs.add(prereqId);
  }

  return issues;
}

/**
 * Validates a full LearningPath payload:
 * 1. Conforms to shared LearningPathSchema
 * 2. All node IDs are unique
 * 3. All resource URLs are strictly http:// or https://
 * 4. All quiz correctIndex values are within options bounds
 * 5. All prerequisite IDs exist and contain no self-references or duplicates
 * 6. Graph is strictly acyclic via Kahn's topological sort
 */
export function validateLearningPath(candidate: unknown): LearningPath {
  const parsed = LearningPathSchema.safeParse(candidate);
  if (!parsed.success) {
    const zodIssues = parsed.error.issues.map(
      (issue) => `${issue.path.join(".") || "root"}: ${issue.message}`
    );
    throw new ValidationError("LearningPath schema validation failed", zodIssues);
  }

  const pathData = parsed.data;
  const issues: string[] = [];
  const nodeIds = new Set<string>();

  for (const node of pathData.nodes) {
    if (nodeIds.has(node.id)) {
      issues.push(`Duplicate node id "${node.id}"`);
    } else {
      nodeIds.add(node.id);
    }
  }

  for (const node of pathData.nodes) {
    issues.push(...collectNodeSemanticIssues(node, nodeIds));
  }

  const cyclicIds = detectGraphCycle(pathData.nodes);
  if (cyclicIds.length > 0) {
    issues.push(
      `Dependency graph contains a cycle involving: ${cyclicIds.join(", ")}`
    );
  }

  if (issues.length > 0) {
    throw new ValidationError("LearningPath semantic validation failed", issues);
  }

  return pathData;
}

/**
 * Validates a recalibration response (remedial node + prerequisite update)
 * against the submitted graph to ensure unique ID, safe URLs, valid quiz bounds,
 * valid prerequisite references, and acyclicity after insertion.
 */
export function validateRecalibrateAgainstGraph(
  candidate: unknown,
  currentNodes: NodeSummary[],
  expectedTargetNodeId: string
): RecalibrateResponse {
  const parsed = RecalibrateResponseSchema.safeParse(candidate);
  if (!parsed.success) {
    const zodIssues = parsed.error.issues.map(
      (issue) => `${issue.path.join(".") || "root"}: ${issue.message}`
    );
    throw new ValidationError(
      "RecalibrateResponse schema validation failed",
      zodIssues
    );
  }

  const response = parsed.data;
  const { newNode, updatedPrerequisites } = response;
  const issues: string[] = [];

  const existingIds = new Set(currentNodes.map((n) => n.id));
  if (existingIds.has(newNode.id)) {
    issues.push(`Remedial node id "${newNode.id}" already exists in graph`);
  }

  if (!newNode.isRemedial) {
    issues.push(`Remedial node "${newNode.id}" must have isRemedial=true`);
  }

  if (updatedPrerequisites.targetNodeId !== expectedTargetNodeId) {
    issues.push(
      `updatedPrerequisites.targetNodeId ("${updatedPrerequisites.targetNodeId}") must match failedNodeId ("${expectedTargetNodeId}")`
    );
  }

  if (updatedPrerequisites.addPrereqId !== newNode.id) {
    issues.push(
      `updatedPrerequisites.addPrereqId ("${updatedPrerequisites.addPrereqId}") must match newNode.id ("${newNode.id}")`
    );
  }

  if (!existingIds.has(updatedPrerequisites.targetNodeId)) {
    issues.push(
      `Target node "${updatedPrerequisites.targetNodeId}" does not exist in graph`
    );
  }

  // Validate newNode itself against the graph with its own ID added.
  const combinedIds = new Set(existingIds);
  combinedIds.add(newNode.id);

  // Also ensure LearningNodeSchema rules and semantic rules hold.
  const nodeCheck = LearningNodeSchema.safeParse(newNode);
  if (!nodeCheck.success) {
    for (const issue of nodeCheck.error.issues) {
      issues.push(`newNode.${issue.path.join(".")}: ${issue.message}`);
    }
  } else {
    issues.push(...collectNodeSemanticIssues(newNode, combinedIds));
  }

  // Simulate insertion: newNode takes target's prerequisites if not already set,
  // and targetNode depends on newNode.id.
  const simulatedGraph: TopologicalNodeLike[] = currentNodes.map((node) => {
    if (node.id === updatedPrerequisites.targetNodeId) {
      const mergedPrereqs = Array.from(
        new Set([...node.prerequisites, updatedPrerequisites.addPrereqId])
      );
      return { id: node.id, prerequisites: mergedPrereqs };
    }
    return { id: node.id, prerequisites: node.prerequisites };
  });
  simulatedGraph.push({ id: newNode.id, prerequisites: newNode.prerequisites });

  const cyclicIds = detectGraphCycle(simulatedGraph);
  if (cyclicIds.length > 0) {
    issues.push(
      `Inserting remedial node introduces a cycle involving: ${cyclicIds.join(", ")}`
    );
  }

  if (issues.length > 0) {
    throw new ValidationError(
      "RecalibrateResponse semantic validation failed",
      issues
    );
  }

  return response;
}
