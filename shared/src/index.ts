import { z } from "zod";
import {
  CURATED_ICON_SLUG_SET,
  TOPIC_CATEGORY_SET,
  TopicCategorySchema,
} from "./iconSlugs.js";

export * from "./iconSlugs.js";

function stripUndefinedMeta<T extends { iconKey?: unknown; category?: unknown }>(
  obj: T
): T {
  const copy = { ...obj };
  if (copy.iconKey === undefined) {
    delete copy.iconKey;
  }
  if (copy.category === undefined) {
    delete copy.category;
  }
  return copy;
}

/**
 * Accepts only slugs from the shared curated allowlist. Invalid slugs, URLs, or
 * SVG strings are silently dropped (`undefined`) instead of failing path generation.
 */
export const SanitizedIconKeySchema = z.preprocess((val) => {
  if (typeof val !== "string") return undefined;
  const cleaned = stripControlChars(val).toLowerCase();
  return CURATED_ICON_SLUG_SET.has(cleaned) ? cleaned : undefined;
}, z.string().optional());

/**
 * Accepts valid topic categories (case-insensitive) and silently drops unrecognized values.
 */
export const SanitizedCategorySchema = z.preprocess((val) => {
  if (typeof val !== "string") return undefined;
  const cleaned = stripControlChars(val).toLowerCase();
  return TOPIC_CATEGORY_SET.has(cleaned) ? cleaned : undefined;
}, TopicCategorySchema.optional());

/**
 * Strips ASCII/C0/C1 control characters and collapses outer whitespace.
 */
export function stripControlChars(input: string): string {
  // Remove C0 (0x00-0x1F), DEL (0x7F), and C1 (0x80-0x9F) control characters.
  return input.replace(/[\u0000-\u001F\u007F-\u009F]/g, " ").replace(/\s+/g, " ").trim();
}

function sanitizedBoundedString(minLength: number, maxLength: number) {
  return z
    .string()
    .transform(stripControlChars)
    .pipe(z.string().min(minLength).max(maxLength));
}

export const SkillLevelSchema = z.enum(["beginner", "intermediate", "advanced"]);
export type SkillLevel = z.infer<typeof SkillLevelSchema>;

export const NodeStatusSchema = z.enum(["locked", "available", "completed"]);
export type NodeStatus = z.infer<typeof NodeStatusSchema>;

export const ResourceTypeSchema = z.enum([
  "article",
  "video",
  "docs",
  "interactive",
  "course",
]);
export type ResourceType = z.infer<typeof ResourceTypeSchema>;

export const DataSourceSchema = z.enum(["live", "fallback"]);
export type DataSource = z.infer<typeof DataSourceSchema>;

export const QuizQuestionSchema = z.object({
  question: z.string().trim().min(1).max(500),
  options: z.array(z.string().trim().min(1).max(300)).min(2).max(6),
  correctIndex: z.number().int().min(0),
});
export type QuizQuestion = z.infer<typeof QuizQuestionSchema>;

export const QuizSchema = z.array(QuizQuestionSchema).min(1).max(5);
export type Quiz = z.infer<typeof QuizSchema>;

export const ResourceLinkSchema = z.object({
  title: z.string().trim().min(1).max(200),
  url: z.string().trim().min(1).max(2048),
  type: ResourceTypeSchema,
});
export type ResourceLink = z.infer<typeof ResourceLinkSchema>;

export function isHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === "https:" && parsed.hostname.length > 0;
  } catch {
    return false;
  }
}

export const PaperSchema = z.object({
  title: sanitizedBoundedString(1, 240),
  authors: z.array(sanitizedBoundedString(1, 100)).min(1).max(3),
  year: z.number().int().min(1900).max(2100),
  venue: sanitizedBoundedString(1, 160).optional(),
  url: z
    .string()
    .transform(stripControlChars)
    .pipe(
      z
        .string()
        .min(1)
        .max(2048)
        .refine(isHttpsUrl, "Paper URL must use strictly https://")
    ),
  citationCount: z.number().int().min(0).max(10_000_000).optional(),
});
export type Paper = z.infer<typeof PaperSchema>;

export const LearningNodeSchema = z
  .object({
    id: z.string().trim().min(1).max(64),
    title: z.string().trim().min(1).max(160),
    description: z.string().trim().min(1).max(1000),
    prerequisites: z.array(z.string().trim().min(1).max(64)).max(20),
    estimatedHours: z.number().positive().max(200),
    status: NodeStatusSchema,
    isRemedial: z.boolean(),
    iconKey: SanitizedIconKeySchema,
    category: SanitizedCategorySchema,
    resources: z.array(ResourceLinkSchema).min(1).max(10),
    papers: z.array(PaperSchema).max(3).optional(),
    checkpointQuiz: QuizSchema,
  })
  .transform(stripUndefinedMeta);
export type LearningNode = z.infer<typeof LearningNodeSchema>;

export const LearningPathSchema = z
  .object({
    pathId: z.string().uuid(),
    topic: z.string().trim().min(1).max(100),
    level: SkillLevelSchema,
    goal: z.string().trim().min(1).max(200).optional(),
    weeklyHours: z.number().int().min(1).max(60),
    iconKey: SanitizedIconKeySchema,
    category: SanitizedCategorySchema,
    nodes: z.array(LearningNodeSchema).min(1).max(30),
  })
  .transform(stripUndefinedMeta);
export type LearningPath = z.infer<typeof LearningPathSchema>;

export const SyllabusConfidenceSchema = z.enum(["high", "medium", "low"]);
export type SyllabusConfidence = z.infer<typeof SyllabusConfidenceSchema>;

export const SyllabusUnitSchema = z.object({
  title: sanitizedBoundedString(1, 160),
  topics: z.array(sanitizedBoundedString(1, 160)).min(1).max(30),
  estimatedWeeks: z.number().positive().max(52).optional(),
  order: z.number().int().min(1).max(50),
});
export type SyllabusUnit = z.infer<typeof SyllabusUnitSchema>;

export const SyllabusExamSchema = z.object({
  title: sanitizedBoundedString(1, 160),
  weekOrDate: sanitizedBoundedString(1, 80).optional(),
});
export type SyllabusExam = z.infer<typeof SyllabusExamSchema>;

export const ParsedSyllabusSchema = z.object({
  courseTitle: sanitizedBoundedString(1, 160),
  level: SkillLevelSchema.optional(),
  units: z.array(SyllabusUnitSchema).min(1).max(24),
  exams: z.array(SyllabusExamSchema).max(12).optional(),
  confidence: SyllabusConfidenceSchema,
  warnings: z.array(sanitizedBoundedString(1, 240)).max(10).default([]),
  source: DataSourceSchema.optional(),
});
export type ParsedSyllabus = z.infer<typeof ParsedSyllabusSchema>;

export const GenerateRequestSchema = z.object({
  topic: sanitizedBoundedString(1, 100),
  level: SkillLevelSchema,
  goal: sanitizedBoundedString(1, 200),
  weeklyHours: z.number().int().min(1).max(60),
  syllabusContext: ParsedSyllabusSchema.optional(),
});
export type GenerateRequest = z.infer<typeof GenerateRequestSchema>;

export const GenerateResponseSchema = z.object({
  path: LearningPathSchema,
  source: DataSourceSchema,
});
export type GenerateResponse = z.infer<typeof GenerateResponseSchema>;

export const NodeSummarySchema = z.object({
  id: z.string().trim().min(1).max(64),
  title: z.string().trim().min(1).max(160),
  prerequisites: z.array(z.string().trim().min(1).max(64)).max(20),
  status: NodeStatusSchema,
  isRemedial: z.boolean(),
});
export type NodeSummary = z.infer<typeof NodeSummarySchema>;

export const RecalibrateRequestSchema = z.object({
  pathId: z.string().uuid(),
  failedNodeId: sanitizedBoundedString(1, 64),
  failedQuestion: sanitizedBoundedString(1, 500),
  currentNodes: z.array(NodeSummarySchema).min(1).max(30),
});
export type RecalibrateRequest = z.infer<typeof RecalibrateRequestSchema>;

export const UpdatedPrerequisitesSchema = z.object({
  targetNodeId: z.string().trim().min(1).max(64),
  addPrereqId: z.string().trim().min(1).max(64),
});
export type UpdatedPrerequisites = z.infer<typeof UpdatedPrerequisitesSchema>;

export const RecalibrateResponseSchema = z.object({
  newNode: LearningNodeSchema,
  updatedPrerequisites: UpdatedPrerequisitesSchema,
  source: DataSourceSchema,
});
export type RecalibrateResponse = z.infer<typeof RecalibrateResponseSchema>;

export const HealthResponseSchema = z.object({
  status: z.literal("ok"),
  timestamp: z.string(),
  version: z.string(),
  geminiConfigured: z.boolean(),
});
export type HealthResponse = z.infer<typeof HealthResponseSchema>;
