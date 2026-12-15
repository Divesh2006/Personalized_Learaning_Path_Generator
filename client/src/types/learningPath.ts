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
  Quiz,
  QuizQuestion,
  RecalibrateRequest,
  RecalibrateResponse,
  ResourceLink,
  ResourceType,
  SkillLevel,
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
