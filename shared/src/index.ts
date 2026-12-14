import { z } from "zod";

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

export const LearningNodeSchema = z.object({
  id: z.string().trim().min(1).max(64),
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(1000),
  prerequisites: z.array(z.string().trim().min(1).max(64)).max(20),
  estimatedHours: z.number().positive().max(200),
  status: NodeStatusSchema,
  isRemedial: z.boolean(),
  resources: z.array(ResourceLinkSchema).min(1).max(10),
  checkpointQuiz: QuizSchema,
});
export type LearningNode = z.infer<typeof LearningNodeSchema>;

export const LearningPathSchema = z.object({
  pathId: z.string().uuid(),
  topic: z.string().trim().min(1).max(100),
  level: SkillLevelSchema,
  goal: z.string().trim().min(1).max(200).optional(),
  weeklyHours: z.number().int().min(1).max(60),
  nodes: z.array(LearningNodeSchema).min(1).max(30),
});
export type LearningPath = z.infer<typeof LearningPathSchema>;

export const GenerateRequestSchema = z.object({
  topic: sanitizedBoundedString(1, 100),
  level: SkillLevelSchema,
  goal: sanitizedBoundedString(1, 200),
  weeklyHours: z.number().int().min(1).max(60),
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
