export type {
  DataSource,
  GenerateRequest,
  GenerateResponse,
  HealthResponse,
  LearningNode,
  LearningPath,
  NodeStatus,
  NodeSummary,
  Paper,
  ParsedSyllabus,
  Quiz,
  QuizQuestion,
  RecalibrateRequest,
  RecalibrateResponse,
  ResourceLink,
  ResourceType,
  SkillLevel,
  SyllabusConfidence,
  SyllabusExam,
  SyllabusUnit,
  UpdatedPrerequisites,
} from "@plpg/shared";

export interface NodeCoordinates {
  x: number;
  y: number;
  z: number;
  layer: number;
}

export interface PositionedLearningNode {
  id: string;
  position: NodeCoordinates;
}
