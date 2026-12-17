import { randomUUID } from "node:crypto";
import { GoogleGenAI } from "@google/genai";
import { FALLBACK_PATHS } from "../data/fallbackPaths.js";
import {
  GENERATE_RESPONSE_SCHEMA,
  GENERATE_SYSTEM_INSTRUCTION,
  RECALIBRATE_RESPONSE_SCHEMA,
  RECALIBRATE_SYSTEM_INSTRUCTION,
  buildGeneratePrompt,
  buildRecalibratePrompt,
  resolveGeminiModel,
} from "../prompts/syllabus.js";
import {
  inferTopicCategory,
  resolveIconKey,
  type GenerateRequest,
  type GenerateResponse,
  type LearningNode,
  type LearningPath,
  type NodeSummary,
  type ParsedSyllabus,
  type RecalibrateRequest,
  type RecalibrateResponse,
  type ResourceLink,
} from "../schemas/index.js";

export { resolveIconKey };
import {
  ValidationError,
  validateLearningPath,
  validateRecalibrateAgainstGraph,
} from "./validators.js";
import { createPapersService, type PapersService } from "./papersService.js";

const DEFAULT_TIMEOUT_MS = 9000;

export class InvalidTargetNodeError extends Error {
  constructor(nodeId: string) {
    super(`Failed node "${nodeId}" does not exist in currentNodes`);
    this.name = "InvalidTargetNodeError";
  }
}

export interface GeminiJsonCaller {
  (params: {
    model: string;
    systemInstruction: string;
    prompt: string;
    responseSchema: unknown;
    abortSignal: AbortSignal;
  }): Promise<string>;
}

export interface CurriculumServiceOptions {
  apiKey?: () => string | undefined;
  timeoutMs?: number;
  callGemini?: GeminiJsonCaller;
  papersService?: PapersService;
}

const FALLBACK_KEYWORD_RULES: Array<{
  pathIndex: number;
  keywords: string[];
}> = [
  {
    pathIndex: 0, // Full-Stack Web Dev
    keywords: [
      "web",
      "full-stack",
      "fullstack",
      "full stack",
      "frontend",
      "backend",
      "react",
      "node",
      "express",
      "javascript",
      "typescript",
      "html",
      "css",
      "sql",
      "postgres",
      "postgresql",
      "api",
      "rest",
      "http",
      "vite",
      "next",
      "software",
      "devops",
    ],
  },
  {
    pathIndex: 1, // Machine Learning
    keywords: [
      "machine learning",
      "ml",
      "ai",
      "artificial intelligence",
      "deep learning",
      "neural",
      "pytorch",
      "tensorflow",
      "scikit",
      "sklearn",
      "pandas",
      "numpy",
      "python",
      "data science",
      "regression",
      "classification",
      "transformer",
      "llm",
      "nlp",
      "computer vision",
      "statistics",
      "linear algebra",
      "model",
    ],
  },
  {
    pathIndex: 2, // UI/UX Engineering
    keywords: [
      "ui",
      "ux",
      "ui/ux",
      "design",
      "figma",
      "accessibility",
      "a11y",
      "wcag",
      "typography",
      "color",
      "contrast",
      "usability",
      "prototype",
      "prototyping",
      "wireframe",
      "design system",
      "tailwind",
      "motion",
      "animation",
      "layout",
      "grid",
      "user experience",
      "interface",
    ],
  },
];

function scoreKeywords(text: string, keywords: string[], weight: number): number {
  const lower = text.toLowerCase();
  let score = 0;
  for (const keyword of keywords) {
    if (keyword.length <= 3) {
      const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (new RegExp(`\\b${escaped}\\b`, "i").test(lower)) {
        score += weight;
      }
    } else if (lower.includes(keyword)) {
      score += weight;
    }
  }
  return score;
}

export function matchFallbackPath(
  topic: string,
  goal = "",
  weeklyHours?: number
): LearningPath {
  let bestIndex = 0;
  let bestScore = -1;

  for (const rule of FALLBACK_KEYWORD_RULES) {
    const score =
      scoreKeywords(topic, rule.keywords, 3) +
      scoreKeywords(goal, rule.keywords, 1);
    if (score > bestScore) {
      bestScore = score;
      bestIndex = rule.pathIndex;
    }
  }

  const matched = FALLBACK_PATHS[bestIndex];
  const cloned = structuredClone(matched);
  cloned.pathId = randomUUID();
  if (typeof weeklyHours === "number" && Number.isInteger(weeklyHours)) {
    cloned.weeklyHours = Math.min(60, Math.max(1, weeklyHours));
  }

  return validateLearningPath(cloned);
}

interface DraftSyllabusUnit {
  title: string;
  topics: string[];
  estimatedWeeks?: number;
}

function selectSyllabusResources(contextText: string): ResourceLink[] {
  const lower = contextText.toLowerCase();

  if (
    /\b(kubernetes|docker|cloud|terraform|ci\/cd|linux|network|distributed|consensus|raft|kafka)\b/.test(
      lower
    )
  ) {
    return [
      {
        title: "Kubernetes & Cloud Native Documentation",
        url: "https://kubernetes.io/docs/home/",
        type: "docs",
      },
      {
        title: "MIT Distributed Systems Reference",
        url: "https://pdos.csail.mit.edu/6.824/",
        type: "course",
      },
    ];
  }

  return selectRemedialResources(contextText);
}

function normalizeUnitsForSyllabusDag(
  syllabus: ParsedSyllabus
): DraftSyllabusUnit[] {
  const sorted = [...syllabus.units]
    .sort((a, b) => a.order - b.order)
    .map((unit) => ({
      title: unit.title,
      topics: [...unit.topics],
      estimatedWeeks: unit.estimatedWeeks,
    }));

  // Compress > 14 units into at most 14 grouped modules while preserving order.
  while (sorted.length > 14) {
    const merged: DraftSyllabusUnit[] = [];
    for (let i = 0; i < sorted.length; i += 2) {
      const first = sorted[i];
      const second = sorted[i + 1];
      if (!second) {
        merged.push(first);
      } else {
        merged.push({
          title: `${first.title} & ${second.title}`.slice(0, 160),
          topics: [...first.topics, ...second.topics].slice(0, 12),
          estimatedWeeks:
            (first.estimatedWeeks ?? 1) + (second.estimatedWeeks ?? 1),
        });
      }
    }
    sorted.splice(0, sorted.length, ...merged);
  }

  // Expand < 6 units cleanly using sub-topics and exam milestones.
  const expanded: DraftSyllabusUnit[] = [];
  for (const unit of sorted) {
    if (sorted.length < 6 && unit.topics.length >= 4 && expanded.length < 10) {
      const mid = Math.ceil(unit.topics.length / 2);
      expanded.push({
        title: `${unit.title}: Foundations`.slice(0, 160),
        topics: unit.topics.slice(0, mid),
        estimatedWeeks: unit.estimatedWeeks
          ? Math.max(0.5, unit.estimatedWeeks / 2)
          : undefined,
      });
      expanded.push({
        title: `${unit.title}: Applied Practice`.slice(0, 160),
        topics: unit.topics.slice(mid),
        estimatedWeeks: unit.estimatedWeeks
          ? Math.max(0.5, unit.estimatedWeeks / 2)
          : undefined,
      });
    } else {
      expanded.push(unit);
    }
  }

  const exams = syllabus.exams ?? [];
  for (const exam of exams) {
    if (expanded.length >= 14) break;
    expanded.push({
      title: exam.weekOrDate
        ? `${exam.title} (${exam.weekOrDate})`.slice(0, 160)
        : exam.title,
      topics: [`Review & assessment: ${exam.title}`],
      estimatedWeeks: 1,
    });
  }

  let padIndex = 1;
  while (expanded.length < 6) {
    const sourceUnit = expanded[expanded.length - 1];
    expanded.push({
      title:
        padIndex === 1
          ? `${syllabus.courseTitle}: Synthesis & Review`.slice(0, 160)
          : `${sourceUnit.title} — Practice ${padIndex}`.slice(0, 160),
      topics: sourceUnit.topics.slice(0, 3),
      estimatedWeeks: 1,
    });
    padIndex++;
  }

  return expanded.slice(0, 14);
}

/**
 * Deterministic syllabus-to-DAG fallback builder used when Gemini is unavailable
 * or falls back, ensuring uploaded syllabi always produce a custom DAG.
 */
export function buildFallbackSyllabusPath(req: GenerateRequest): LearningPath {
  const syllabus = req.syllabusContext;
  if (!syllabus) {
    return matchFallbackPath(req.topic, req.goal, req.weeklyHours);
  }

  const units = normalizeUnitsForSyllabusDag(syllabus);
  const clampedHours = Math.min(60, Math.max(1, req.weeklyHours));

  const nodes: LearningNode[] = units.map((unit, index) => {
    const id = `syl-${index + 1}`;
    const prerequisites: string[] = [];

    if (index === 0) {
      // Entry node has no prerequisites.
    } else if (index === 1 && units.length >= 6) {
      // Create a second parallel entry track for realistic branching.
      prerequisites.push();
    } else if (index === 2 && units.length >= 6) {
      prerequisites.push("syl-1");
    } else if (index === 3 && units.length >= 6) {
      prerequisites.push("syl-1", "syl-2");
    } else if (index === units.length - 1 && index >= 3) {
      prerequisites.push(`syl-${index}`, `syl-${index - 1}`);
    } else {
      prerequisites.push(`syl-${index}`);
    }

    const topicSummary = unit.topics.slice(0, 4).join(", ");
    const leadTopic = unit.topics[0] ?? unit.title;
    const altTopic = unit.topics[1] ?? "core syllabus concepts";
    const estimatedHours = unit.estimatedWeeks
      ? Math.min(
          24,
          Math.max(2, Math.round(unit.estimatedWeeks * clampedHours * 0.5))
        )
      : Math.min(10, Math.max(2, Math.round(clampedHours * 0.5)));

    const iconKey = resolveIconKey(unit.title, `${req.topic} ${topicSummary}`);
    const category = inferTopicCategory(
      unit.title,
      `${req.topic} ${topicSummary}`
    );

    return {
      id,
      title: unit.title.slice(0, 160),
      description: `Covers ${topicSummary}. Aligned with uploaded syllabus "${syllabus.courseTitle}".`.slice(
        0,
        1000
      ),
      prerequisites,
      estimatedHours,
      status: prerequisites.length === 0 ? "available" : "locked",
      isRemedial: false,
      ...(iconKey ? { iconKey } : {}),
      category,
      resources: selectSyllabusResources(
        `${req.topic} ${unit.title} ${topicSummary}`
      ),
      checkpointQuiz: [
        {
          question: `Which core focus belongs directly to "${unit.title}"?`,
          options: [
            leadTopic.slice(0, 300),
            "Unrelated legacy hardware assembly",
            "Skipping prerequisite verification checks",
          ],
          correctIndex: 0,
        },
        {
          question: `How should "${altTopic.slice(0, 120)}" be verified before moving downstream?`,
          options: [
            "Apply the unit's concepts in a concrete exercise and verify outputs against requirements",
            "Ignore edge cases and move directly to final exams",
            "Bypass all prerequisite dependencies",
          ],
          correctIndex: 0,
        },
      ],
    };
  });

  const pathIconKey = resolveIconKey(
    req.topic,
    `${syllabus.courseTitle} ${req.goal}`
  );
  const pathCategory = inferTopicCategory(
    req.topic,
    `${syllabus.courseTitle} ${req.goal}`
  );

  return validateLearningPath({
    pathId: randomUUID(),
    topic: req.topic,
    level: req.level,
    goal: req.goal,
    weeklyHours: clampedHours,
    ...(pathIconKey ? { iconKey: pathIconKey } : {}),
    category: pathCategory,
    nodes,
  });
}

function selectRemedialResources(contextText: string): ResourceLink[] {
  const lower = contextText.toLowerCase();

  if (
    /\b(pytorch|neural|gradient|tensor|transformer|ml|regression|scikit|numpy|pandas|matrix|bayes|classification)\b/.test(
      lower
    )
  ) {
    return [
      {
        title: "Google Machine Learning Crash Course",
        url: "https://developers.google.com/machine-learning/crash-course",
        type: "course",
      },
      {
        title: "scikit-learn User Guide",
        url: "https://scikit-learn.org/stable/user_guide.html",
        type: "docs",
      },
    ];
  }

  if (
    /\b(ui|ux|design|wcag|aria|typography|contrast|figma|layout|hierarchy|usability|motion|tailwind)\b/.test(
      lower
    )
  ) {
    return [
      {
        title: "web.dev: Learn Design & Accessibility",
        url: "https://web.dev/learn/design",
        type: "course",
      },
      {
        title: "W3C WAI: Accessibility Fundamentals",
        url: "https://www.w3.org/WAI/fundamentals/accessibility-intro/",
        type: "docs",
      },
    ];
  }

  return [
    {
      title: "MDN Web Docs: Core Developer Guides",
      url: "https://developer.mozilla.org/en-US/docs/Learn_web_development",
      type: "docs",
    },
    {
      title: "web.dev: Modern Web Fundamentals",
      url: "https://web.dev/learn",
      type: "course",
    },
  ];
}

function makeUniqueRemedialId(
  targetNodeId: string,
  existingIds: Set<string>
): string {
  const safeBase =
    targetNodeId
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 24) || "node";

  let counter = 1;
  while (counter < 1000) {
    const candidate = `rem-${safeBase}-${counter}`;
    if (!existingIds.has(candidate)) {
      return candidate;
    }
    counter++;
  }
  return `rem-${randomUUID().slice(0, 12)}`;
}

export function buildFallbackRemedialResponse(
  req: RecalibrateRequest,
  targetNode: NodeSummary
): RecalibrateResponse {
  const existingIds = new Set(req.currentNodes.map((n) => n.id));
  const remedialId = makeUniqueRemedialId(targetNode.id, existingIds);

  const shortQuestion =
    req.failedQuestion.length > 140
      ? `${req.failedQuestion.slice(0, 137)}...`
      : req.failedQuestion;

  const title = `Prerequisite Review: ${targetNode.title}`.slice(0, 160);
  const remedialContext = `${targetNode.title} ${req.failedQuestion}`;
  const remedialIconKey = resolveIconKey(title, req.failedQuestion);
  const remedialCategory = inferTopicCategory(targetNode.title, req.failedQuestion);

  const newNode: LearningNode = {
    id: remedialId,
    title,
    description: `Targeted reinforcement created after missing "${shortQuestion}". Strengthen the underlying mental model for ${targetNode.title} before retrying its checkpoint.`,
    prerequisites: [...targetNode.prerequisites],
    estimatedHours: 1.5,
    status: "available",
    isRemedial: true,
    ...(remedialIconKey ? { iconKey: remedialIconKey } : {}),
    category: remedialCategory,
    resources: selectRemedialResources(remedialContext),
    checkpointQuiz: [
      {
        question: `What is the main objective before advancing into "${targetNode.title}"?`,
        options: [
          `Verify the core prerequisite concepts behind: ${shortQuestion}`,
          "Skip prerequisite fundamentals and memorize syntax without context",
          "Disable validation checks across dependent modules",
        ],
        correctIndex: 0,
      },
      {
        question:
          "How should you apply the curated reference guide when troubleshooting a missed concept?",
        options: [
          "Trace a small concrete example and verify how inputs map to expected behavior",
          "Assume the first guess works without testing edge cases",
          "Ignore prerequisite relationships in the graph",
        ],
        correctIndex: 0,
      },
    ],
  };

  return validateRecalibrateAgainstGraph(
    {
      newNode,
      updatedPrerequisites: {
        targetNodeId: targetNode.id,
        addPrereqId: remedialId,
      },
      source: "fallback",
    },
    req.currentNodes,
    req.failedNodeId
  );
}

function defaultGeminiCallerFactory(apiKey: string): GeminiJsonCaller {
  const ai = new GoogleGenAI({ apiKey });
  return async ({
    model,
    systemInstruction,
    prompt,
    responseSchema,
    abortSignal,
  }) => {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: responseSchema as never,
        temperature: 0.2,
        abortSignal,
      },
    });
    return response.text ?? "";
  };
}

function isAbortOrTimeoutError(err: unknown, signal: AbortSignal): boolean {
  if (signal.aborted) {
    return true;
  }
  if (err instanceof Error) {
    return (
      err.name === "AbortError" ||
      err.name === "TimeoutError" ||
      /aborted|timeout/i.test(err.message)
    );
  }
  return false;
}

function isRateLimitOrUpstreamUnavailable(err: unknown): boolean {
  if (!err || typeof err !== "object") {
    return false;
  }
  const record = err as { status?: unknown; code?: unknown; message?: unknown };
  if (record.status === 429 || record.code === 429) {
    return true;
  }
  if (typeof record.message === "string") {
    return /\b429\b|resource_exhausted|rate limit|quota|ECONNREFUSED|ENOTFOUND|fetch failed/i.test(
      record.message
    );
  }
  return false;
}

async function runWithTimeout<T>(
  timeoutMs: number,
  controller: AbortController,
  task: (signal: AbortSignal) => Promise<T>
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      const timeoutErr = new Error(
        `Gemini request timed out after ${timeoutMs}ms`
      );
      timeoutErr.name = "AbortError";
      controller.abort(timeoutErr);
      reject(timeoutErr);
    }, timeoutMs);
  });

  try {
    return await Promise.race([task(controller.signal), timeoutPromise]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

function normalizeGeneratedPathCandidate(
  raw: unknown,
  req: GenerateRequest
): unknown {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return raw;
  }
  const obj = raw as Record<string, unknown>;
  const rawNodes = Array.isArray(obj.nodes)
    ? obj.nodes.map((node) => {
        if (!node || typeof node !== "object" || Array.isArray(node)) {
          return node;
        }
        const n = node as Record<string, unknown>;
        const prereqs = Array.isArray(n.prerequisites) ? n.prerequisites : [];
        return {
          ...n,
          isRemedial: false,
          status: prereqs.length === 0 ? "available" : "locked",
        };
      })
    : obj.nodes;

  return {
    ...obj,
    pathId: randomUUID(),
    topic: req.topic,
    level: req.level,
    goal: req.goal,
    weeklyHours: req.weeklyHours,
    nodes: rawNodes,
  };
}

function enrichNodeIconMetadata(
  node: LearningNode,
  fallbackContext?: string | null
): LearningNode {
  const iconKey = node.iconKey ?? resolveIconKey(node.title, fallbackContext);
  const category = node.category ?? inferTopicCategory(node.title, fallbackContext);
  return {
    ...node,
    ...(iconKey ? { iconKey } : {}),
    category,
  };
}

function enrichPathIconMetadata(
  path: LearningPath,
  req: GenerateRequest
): LearningPath {
  const pathIconKey = path.iconKey ?? resolveIconKey(path.topic, req.goal);
  const pathCategory = path.category ?? inferTopicCategory(path.topic, req.goal);
  return {
    ...path,
    ...(pathIconKey ? { iconKey: pathIconKey } : {}),
    category: pathCategory,
    nodes: path.nodes.map((node) => enrichNodeIconMetadata(node, req.topic)),
  };
}

function formatValidationHint(err: unknown): string {
  if (err instanceof ValidationError) {
    return err.issues.slice(0, 5).join("; ") || err.message;
  }
  if (err instanceof Error) {
    return err.message;
  }
  return "Malformed JSON output";
}

export function createCurriculumService(
  options: CurriculumServiceOptions = {}
) {
  const getApiKey = options.apiKey ?? (() => process.env.GEMINI_API_KEY?.trim());
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const papersService =
    options.papersService ??
    (process.env.VITEST ? undefined : createPapersService());

  function resolveCaller(): GeminiJsonCaller | null {
    if (options.callGemini) {
      return options.callGemini;
    }
    const apiKey = getApiKey();
    if (!apiKey) {
      return null;
    }
    return defaultGeminiCallerFactory(apiKey);
  }

  async function maybeEnrichWithPapers(
    path: LearningPath,
    req: GenerateRequest
  ): Promise<LearningPath> {
    if (!papersService) {
      return path;
    }
    try {
      const enriched = await papersService.enrichPath(path, req.goal, req.level);
      return validateLearningPath(enriched);
    } catch {
      return path;
    }
  }

  function buildDeterministicFallback(req: GenerateRequest): LearningPath {
    return req.syllabusContext
      ? buildFallbackSyllabusPath(req)
      : matchFallbackPath(req.topic, req.goal, req.weeklyHours);
  }

  async function generatePath(req: GenerateRequest): Promise<GenerateResponse> {
    const caller = resolveCaller();
    if (!caller) {
      const fallbackPath = buildDeterministicFallback(req);
      return {
        path: await maybeEnrichWithPapers(fallbackPath, req),
        source: "fallback",
      };
    }

    const model = resolveGeminiModel();
    let retryHint: string | undefined;

    for (let attempt = 0; attempt < 2; attempt++) {
      const controller = new AbortController();
      try {
        const rawText = await runWithTimeout(
          timeoutMs,
          controller,
          (signal) =>
            caller({
              model,
              systemInstruction: GENERATE_SYSTEM_INSTRUCTION,
              prompt: buildGeneratePrompt(req, retryHint),
              responseSchema: GENERATE_RESPONSE_SCHEMA,
              abortSignal: signal,
            })
        );

        if (!rawText || !rawText.trim()) {
          throw new ValidationError("Gemini returned empty response", [
            "Empty response body",
          ]);
        }

        const parsedJson: unknown = JSON.parse(rawText);
        const normalized = normalizeGeneratedPathCandidate(parsedJson, req);
        const validated = validateLearningPath(normalized);

        if (validated.nodes.length < 6 || validated.nodes.length > 14) {
          throw new ValidationError(
            "Generated learning path module count out of bounds",
            [
              `Expected 6 to 14 modules, received ${validated.nodes.length}`,
            ]
          );
        }

        const iconEnriched = validateLearningPath(
          enrichPathIconMetadata(validated, req)
        );

        return {
          path: await maybeEnrichWithPapers(iconEnriched, req),
          source: "live",
        };
      } catch (err: unknown) {
        if (
          isAbortOrTimeoutError(err, controller.signal) ||
          isRateLimitOrUpstreamUnavailable(err)
        ) {
          break;
        }
        // Invalid JSON / Zod / DAG / URL / node-count error: retry ONCE, then fall back.
        retryHint = formatValidationHint(err);
      }
    }

    const fallbackPath = buildDeterministicFallback(req);
    return {
      path: await maybeEnrichWithPapers(fallbackPath, req),
      source: "fallback",
    };
  }

  async function recalibratePath(
    req: RecalibrateRequest
  ): Promise<RecalibrateResponse> {
    const targetNode = req.currentNodes.find(
      (node) => node.id === req.failedNodeId
    );
    if (!targetNode) {
      throw new InvalidTargetNodeError(req.failedNodeId);
    }

    const caller = resolveCaller();
    if (!caller) {
      return buildFallbackRemedialResponse(req, targetNode);
    }

    const model = resolveGeminiModel();
    let retryHint: string | undefined;

    for (let attempt = 0; attempt < 2; attempt++) {
      const controller = new AbortController();
      try {
        const rawText = await runWithTimeout(
          timeoutMs,
          controller,
          (signal) =>
            caller({
              model,
              systemInstruction: RECALIBRATE_SYSTEM_INSTRUCTION,
              prompt: buildRecalibratePrompt(
                req,
                targetNode.prerequisites,
                retryHint
              ),
              responseSchema: RECALIBRATE_RESPONSE_SCHEMA,
              abortSignal: signal,
            })
        );

        if (!rawText || !rawText.trim()) {
          throw new ValidationError("Gemini returned empty recalibration output", [
            "Empty response body",
          ]);
        }

        const parsedJson: unknown = JSON.parse(rawText);
        if (
          !parsedJson ||
          typeof parsedJson !== "object" ||
          Array.isArray(parsedJson)
        ) {
          throw new ValidationError("Gemini recalibration output is not an object", [
            "Expected JSON object",
          ]);
        }

        const candidate = {
          ...(parsedJson as Record<string, unknown>),
          source: "live" as const,
        };

        const validated = validateRecalibrateAgainstGraph(
          candidate,
          req.currentNodes,
          req.failedNodeId
        );

        return {
          ...validated,
          newNode: enrichNodeIconMetadata(
            validated.newNode,
            `${targetNode.title} ${req.failedQuestion}`
          ),
        };
      } catch (err: unknown) {
        if (
          isAbortOrTimeoutError(err, controller.signal) ||
          isRateLimitOrUpstreamUnavailable(err)
        ) {
          break;
        }
        retryHint = formatValidationHint(err);
      }
    }

    return buildFallbackRemedialResponse(req, targetNode);
  }

  return {
    generatePath,
    recalibratePath,
  };
}

export type CurriculumService = ReturnType<typeof createCurriculumService>;
