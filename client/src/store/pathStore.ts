import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import {
  generateLearningPath,
  recalibrateLearningPath,
} from "../api/client.ts";
import type {
  DataSource,
  GenerateRequest,
  LearningPath,
  NodeSummary,
} from "../types/learningPath.ts";
import {
  canInsertRemedialNode,
  evaluateQuizAttempt,
  initializeLearningPathStatuses,
  insertRemedialNode,
  markNodeCompletedAndPropagate,
  type QuizEvaluationResult,
} from "../utils/dagState.ts";

export const PATH_STORE_STORAGE_KEY = "plpg-learning-path-store-v1";

const memoryFallbackMap = new Map<string, string>();

const safeBrowserStorage: StateStorage = {
  getItem(name: string): string | null {
    if (typeof window !== "undefined" && window.localStorage) {
      return window.localStorage.getItem(name);
    }
    return memoryFallbackMap.get(name) ?? null;
  },
  setItem(name: string, value: string): void {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(name, value);
      return;
    }
    memoryFallbackMap.set(name, value);
  },
  removeItem(name: string): void {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.removeItem(name);
      return;
    }
    memoryFallbackMap.delete(name);
  },
};

export function quizAnswerKey(pathId: string, nodeId: string): string {
  return `${pathId}::${nodeId}`;
}

export interface RecalibrationNotice {
  targetNodeId: string;
  newNodeId?: string;
  source?: DataSource;
  capped: boolean;
  message: string;
}

export interface QuizSubmissionOutcome {
  evaluation: QuizEvaluationResult;
  completed: boolean;
  recalibrated: boolean;
  capped: boolean;
  newNodeId?: string;
}

export interface PersistedPathState {
  savedPaths: LearningPath[];
  activePathId: string | null;
  quizAnswersByNode: Record<string, number[]>;
}

export type TourView = "overview" | "layer" | "module";

export interface PathStoreState extends PersistedPathState {
  selectedNodeId: string | null;
  tourView: TourView;
  previousBrowseView: "overview" | "layer";
  activeLayerIndex: number;
  isGenerating: boolean;
  isRecalibrating: boolean;
  error: string | null;
  dataSourceByPathId: Record<string, DataSource>;
  lastRecalibrationNotice: RecalibrationNotice | null;

  generatePath: (input: GenerateRequest) => Promise<LearningPath | null>;
  selectPath: (pathId: string) => void;
  deletePath: (pathId: string) => void;
  selectNode: (nodeId: string | null) => void;
  setTourOverview: () => void;
  setTourLayer: (layerIndex: number) => void;
  setTourModule: (nodeId: string, layerIndex?: number) => void;
  setQuizAnswer: (
    nodeId: string,
    questionIndex: number,
    optionIndex: number
  ) => void;
  submitNodeQuiz: (
    nodeId: string,
    answers?: number[]
  ) => Promise<QuizSubmissionOutcome | null>;
  clearLocalData: () => void;
  clearError: () => void;
  clearRecalibrationNotice: () => void;
}

function toNodeSummaries(path: LearningPath): NodeSummary[] {
  return path.nodes.map((node) => ({
    id: node.id,
    title: node.title,
    prerequisites: node.prerequisites,
    status: node.status,
    isRemedial: node.isRemedial,
  }));
}

export const usePathStore = create<PathStoreState>()(
  persist(
    (set, get) => ({
      savedPaths: [],
      activePathId: null,
      quizAnswersByNode: {},
      selectedNodeId: null,
      tourView: "overview",
      previousBrowseView: "overview",
      activeLayerIndex: 0,
      isGenerating: false,
      isRecalibrating: false,
      error: null,
      dataSourceByPathId: {},
      lastRecalibrationNotice: null,

      async generatePath(input) {
        if (get().isGenerating) {
          return null;
        }
        set({
          isGenerating: true,
          error: null,
          lastRecalibrationNotice: null,
        });

        try {
          const response = await generateLearningPath(input);
          const normalizedPath = initializeLearningPathStatuses(response.path);

          set((state) => ({
            savedPaths: [normalizedPath, ...state.savedPaths],
            activePathId: normalizedPath.pathId,
            selectedNodeId: null,
            tourView: "overview",
            previousBrowseView: "overview",
            activeLayerIndex: 0,
            isGenerating: false,
            error: null,
            dataSourceByPathId: {
              ...state.dataSourceByPathId,
              [normalizedPath.pathId]: response.source,
            },
          }));

          return normalizedPath;
        } catch (err: unknown) {
          const message =
            err instanceof Error
              ? err.message
              : "Failed to generate learning path";
          set({ isGenerating: false, error: message });
          return null;
        }
      },

      selectPath(pathId) {
        const exists = get().savedPaths.some((p) => p.pathId === pathId);
        if (!exists) return;
        set({
          activePathId: pathId,
          selectedNodeId: null,
          tourView: "overview",
          previousBrowseView: "overview",
          activeLayerIndex: 0,
          error: null,
          lastRecalibrationNotice: null,
        });
      },

      deletePath(pathId) {
        set((state) => {
          const remaining = state.savedPaths.filter((p) => p.pathId !== pathId);
          const nextActiveId =
            state.activePathId === pathId
              ? (remaining[0]?.pathId ?? null)
              : state.activePathId;

          const prefix = `${pathId}::`;
          const nextQuizAnswers: Record<string, number[]> = {};
          for (const [key, value] of Object.entries(state.quizAnswersByNode)) {
            if (!key.startsWith(prefix)) {
              nextQuizAnswers[key] = value;
            }
          }

          const nextSources = { ...state.dataSourceByPathId };
          delete nextSources[pathId];

          return {
            savedPaths: remaining,
            activePathId: nextActiveId,
            selectedNodeId:
              state.activePathId === pathId ? null : state.selectedNodeId,
            tourView:
              state.activePathId === pathId ? "overview" : state.tourView,
            previousBrowseView:
              state.activePathId === pathId
                ? "overview"
                : state.previousBrowseView,
            activeLayerIndex:
              state.activePathId === pathId ? 0 : state.activeLayerIndex,
            quizAnswersByNode: nextQuizAnswers,
            dataSourceByPathId: nextSources,
            lastRecalibrationNotice: null,
          };
        });
      },

      selectNode(nodeId) {
        if (nodeId === null) {
          set((state) => ({
            selectedNodeId: null,
            tourView: state.previousBrowseView,
          }));
          return;
        }
        set((state) => ({
          selectedNodeId: nodeId,
          previousBrowseView:
            state.tourView === "layer" ? "layer" : state.previousBrowseView,
          tourView: "module",
        }));
      },

      setTourOverview() {
        set({
          tourView: "overview",
          previousBrowseView: "overview",
          selectedNodeId: null,
        });
      },

      setTourLayer(layerIndex) {
        set({
          tourView: "layer",
          previousBrowseView: "layer",
          activeLayerIndex: Math.max(0, Math.trunc(layerIndex)),
          selectedNodeId: null,
        });
      },

      setTourModule(nodeId, layerIndex) {
        set((state) => ({
          tourView: "module",
          selectedNodeId: nodeId,
          previousBrowseView:
            state.tourView === "layer" ? "layer" : state.previousBrowseView,
          activeLayerIndex:
            typeof layerIndex === "number"
              ? Math.max(0, Math.trunc(layerIndex))
              : state.activeLayerIndex,
        }));
      },

      setQuizAnswer(nodeId, questionIndex, optionIndex) {
        const { activePathId } = get();
        if (!activePathId) return;

        const key = quizAnswerKey(activePathId, nodeId);
        set((state) => {
          const existing = state.quizAnswersByNode[key] ?? [];
          const nextAnswers = [...existing];
          nextAnswers[questionIndex] = optionIndex;
          return {
            quizAnswersByNode: {
              ...state.quizAnswersByNode,
              [key]: nextAnswers,
            },
          };
        });
      },

      async submitNodeQuiz(nodeId, providedAnswers) {
        const state = get();
        if (state.isRecalibrating || state.isGenerating) {
          return null;
        }

        const activePath = state.savedPaths.find(
          (p) => p.pathId === state.activePathId
        );
        if (!activePath) {
          return null;
        }

        const targetNode = activePath.nodes.find((n) => n.id === nodeId);
        if (!targetNode || targetNode.status === "locked") {
          return null;
        }

        const answerStorageKey = quizAnswerKey(activePath.pathId, nodeId);
        const answers =
          providedAnswers ?? state.quizAnswersByNode[answerStorageKey] ?? [];
        const evaluation = evaluateQuizAttempt(targetNode, answers);

        set((prev) => ({
          error: null,
          quizAnswersByNode: {
            ...prev.quizAnswersByNode,
            [answerStorageKey]: [...answers],
          },
        }));

        if (evaluation.passed) {
          const updatedNodes = markNodeCompletedAndPropagate(
            activePath.nodes,
            nodeId
          );

          set((prev) => ({
            savedPaths: prev.savedPaths.map((p) =>
              p.pathId === activePath.pathId ? { ...p, nodes: updatedNodes } : p
            ),
            lastRecalibrationNotice: null,
          }));

          return {
            evaluation,
            completed: true,
            recalibrated: false,
            capped: false,
          };
        }

        // Quiz failed: enforce remedial depth cap of 2 per original node.
        if (!canInsertRemedialNode(activePath.nodes, nodeId)) {
          const notice: RecalibrationNotice = {
            targetNodeId: nodeId,
            capped: true,
            message:
              "Maximum remedial depth (2) reached for this module. Review the curated resources and retry the checkpoint.",
          };
          set({ lastRecalibrationNotice: notice });

          return {
            evaluation,
            completed: false,
            recalibrated: false,
            capped: true,
          };
        }

        // Automatically trigger /api/recalibrate and insert remedial module upstream.
        set({ isRecalibrating: true, error: null });

        try {
          const failedQuestion =
            evaluation.firstFailedQuestion ??
            targetNode.checkpointQuiz[0]?.question ??
            targetNode.title;

          const recalRes = await recalibrateLearningPath({
            pathId: activePath.pathId,
            failedNodeId: nodeId,
            failedQuestion,
            currentNodes: toNodeSummaries(activePath),
          });

          const latestPath = get().savedPaths.find(
            (p) => p.pathId === activePath.pathId
          );
          if (!latestPath) {
            set({ isRecalibrating: false });
            return null;
          }

          const insertion = insertRemedialNode(
            latestPath.nodes,
            nodeId,
            recalRes.newNode
          );

          if (!insertion.inserted) {
            set({
              isRecalibrating: false,
              lastRecalibrationNotice: insertion.capped
                ? {
                    targetNodeId: nodeId,
                    capped: true,
                    message:
                      "Maximum remedial depth (2) reached for this module.",
                  }
                : null,
            });
            return {
              evaluation,
              completed: false,
              recalibrated: false,
              capped: insertion.capped,
            };
          }

          set((prev) => {
            const nextAnswers = { ...prev.quizAnswersByNode };
            delete nextAnswers[answerStorageKey];

            return {
              savedPaths: prev.savedPaths.map((p) =>
                p.pathId === activePath.pathId
                  ? { ...p, nodes: insertion.nodes }
                  : p
              ),
              selectedNodeId: recalRes.newNode.id,
              tourView: "module",
              quizAnswersByNode: nextAnswers,
              isRecalibrating: false,
              lastRecalibrationNotice: {
                targetNodeId: nodeId,
                newNodeId: recalRes.newNode.id,
                source: recalRes.source,
                capped: false,
                message: `Inserted remedial module "${recalRes.newNode.title}" before "${targetNode.title}".`,
              },
            };
          });

          return {
            evaluation,
            completed: false,
            recalibrated: true,
            capped: false,
            newNodeId: recalRes.newNode.id,
          };
        } catch (err: unknown) {
          const message =
            err instanceof Error
              ? err.message
              : "Failed to recalibrate learning path";
          set({ isRecalibrating: false, error: message });
          return {
            evaluation,
            completed: false,
            recalibrated: false,
            capped: false,
          };
        }
      },

      clearLocalData() {
        set({
          savedPaths: [],
          activePathId: null,
          quizAnswersByNode: {},
          selectedNodeId: null,
          tourView: "overview",
          previousBrowseView: "overview",
          activeLayerIndex: 0,
          isGenerating: false,
          isRecalibrating: false,
          error: null,
          dataSourceByPathId: {},
          lastRecalibrationNotice: null,
        });
        usePathStore.persist.clearStorage();
      },

      clearError() {
        set({ error: null });
      },

      clearRecalibrationNotice() {
        set({ lastRecalibrationNotice: null });
      },
    }),
    {
      name: PATH_STORE_STORAGE_KEY,
      storage: createJSONStorage(() => safeBrowserStorage),
      partialize: (state): PersistedPathState => ({
        savedPaths: state.savedPaths,
        activePathId: state.activePathId,
        quizAnswersByNode: state.quizAnswersByNode,
      }),
      merge(persistedState, currentState) {
        const persisted = (persistedState ?? {}) as Partial<PersistedPathState>;
        const savedPaths = Array.isArray(persisted.savedPaths)
          ? persisted.savedPaths
          : [];
        const hasActive = savedPaths.some(
          (p) => p.pathId === persisted.activePathId
        );
        return {
          ...currentState,
          savedPaths,
          activePathId: hasActive
            ? (persisted.activePathId ?? null)
            : (savedPaths[0]?.pathId ?? null),
          quizAnswersByNode:
            persisted.quizAnswersByNode &&
            typeof persisted.quizAnswersByNode === "object"
              ? persisted.quizAnswersByNode
              : {},
        };
      },
    }
  )
);

export function selectActivePath(state: PathStoreState): LearningPath | null {
  if (!state.activePathId) return null;
  return (
    state.savedPaths.find((path) => path.pathId === state.activePathId) ?? null
  );
}
