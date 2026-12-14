import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  PATH_STORE_STORAGE_KEY,
  selectActivePath,
  usePathStore,
} from "../store/pathStore.ts";
import type {
  GenerateResponse,
  RecalibrateResponse,
} from "../types/learningPath.ts";

function installMockLocalStorage() {
  const backing = new Map<string, string>();
  const mockStorage = {
    get length() {
      return backing.size;
    },
    clear() {
      backing.clear();
    },
    getItem(key: string) {
      return backing.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      backing.set(key, value);
    },
    removeItem(key: string) {
      backing.delete(key);
    },
    key(index: number) {
      return Array.from(backing.keys())[index] ?? null;
    },
  };
  vi.stubGlobal("window", { localStorage: mockStorage });
  return backing;
}

function makeGeneratedPayload(): GenerateResponse {
  return {
    source: "fallback",
    path: {
      pathId: "550e8400-e29b-41d4-a716-446655440001",
      topic: "Full-Stack Web Dev",
      level: "beginner",
      goal: "Ship full-stack apps",
      weeklyHours: 10,
      nodes: [
        {
          id: "n1",
          title: "Semantic HTML",
          description: "HTML landmarks and forms.",
          prerequisites: [],
          estimatedHours: 3,
          status: "available",
          isRemedial: false,
          resources: [
            { title: "MDN", url: "https://developer.mozilla.org", type: "docs" },
          ],
          checkpointQuiz: [
            { question: "Q1?", options: ["A", "B", "C"], correctIndex: 0 },
            { question: "Q2?", options: ["A", "B", "C"], correctIndex: 1 },
            { question: "Q3?", options: ["A", "B", "C"], correctIndex: 2 },
          ],
        },
        {
          id: "n2",
          title: "CSS Grid & Flexbox",
          description: "Responsive layouts.",
          prerequisites: ["n1"],
          estimatedHours: 4,
          status: "locked",
          isRemedial: false,
          resources: [
            { title: "web.dev", url: "https://web.dev", type: "course" },
          ],
          checkpointQuiz: [
            { question: "CSS Q1?", options: ["A", "B", "C"], correctIndex: 0 },
            { question: "CSS Q2?", options: ["A", "B", "C"], correctIndex: 1 },
            { question: "CSS Q3?", options: ["A", "B", "C"], correctIndex: 2 },
          ],
        },
      ],
    },
  };
}

describe("usePathStore", () => {
  let backingStorage: Map<string, string>;

  beforeEach(() => {
    backingStorage = installMockLocalStorage();
    usePathStore.getState().clearLocalData();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("persists only savedPaths, activePathId, and quizAnswersByNode via partialize", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => makeGeneratedPayload(),
      })
    );

    await usePathStore.getState().generatePath({
      topic: "Full-Stack Web Dev",
      level: "beginner",
      goal: "Ship full-stack apps",
      weeklyHours: 10,
    });

    // Trigger transient error/selection flags and confirm they are excluded from localStorage
    usePathStore.setState({
      error: "Transient network hiccup",
      isGenerating: true,
      isRecalibrating: true,
    });
    usePathStore.getState().setQuizAnswer("n1", 0, 2);

    const rawPersisted = backingStorage.get(PATH_STORE_STORAGE_KEY);
    expect(rawPersisted).toBeDefined();
    const parsed = JSON.parse(rawPersisted!) as {
      state: Record<string, unknown>;
    };

    expect(Object.keys(parsed.state).sort()).toEqual([
      "activePathId",
      "quizAnswersByNode",
      "savedPaths",
    ]);
    expect(parsed.state.error).toBeUndefined();
    expect(parsed.state.isGenerating).toBeUndefined();
    expect(parsed.state.isRecalibrating).toBeUndefined();
  });

  it("unlocks downstream modules on quiz pass and recalibrates automatically on quiz fail (capped at 2)", async () => {
    const genRes = makeGeneratedPayload();
    let recalCounter = 0;

    const fetchMock = vi.fn().mockImplementation(async (url: string) => {
      if (url === "/api/generate") {
        return {
          ok: true,
          status: 200,
          json: async () => genRes,
        };
      }
      if (url === "/api/recalibrate") {
        recalCounter++;
        const payload: RecalibrateResponse = {
          source: "fallback",
          newNode: {
            id: `rem-${recalCounter}`,
            title: `Remedial Step ${recalCounter}`,
            description: "Targeted review",
            prerequisites: recalCounter === 1 ? ["n1"] : ["n1"],
            estimatedHours: 1,
            status: "available",
            isRemedial: true,
            resources: [
              { title: "web.dev", url: "https://web.dev", type: "docs" },
            ],
            checkpointQuiz: [
              { question: "Rem Q1?", options: ["Right", "Wrong"], correctIndex: 0 },
              { question: "Rem Q2?", options: ["Wrong", "Right"], correctIndex: 1 },
            ],
          },
          updatedPrerequisites: {
            targetNodeId: recalCounter === 1 ? "n2" : "rem-1",
            addPrereqId: `rem-${recalCounter}`,
          },
        };
        return {
          ok: true,
          status: 200,
          json: async () => payload,
        };
      }
      throw new Error(`Unexpected URL ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    await usePathStore.getState().generatePath({
      topic: "Full-Stack Web Dev",
      level: "beginner",
      goal: "Build apps",
      weeklyHours: 10,
    });

    // Pass n1 quiz -> n2 becomes available
    const passOutcome = await usePathStore
      .getState()
      .submitNodeQuiz("n1", [0, 1, 2]);
    expect(passOutcome?.completed).toBe(true);
    let active = selectActivePath(usePathStore.getState())!;
    expect(active.nodes.find((n) => n.id === "n2")?.status).toBe("available");

    // Fail n2 quiz -> triggers /api/recalibrate #1 -> rem-1 inserted, n2 locked
    const fail1 = await usePathStore
      .getState()
      .submitNodeQuiz("n2", [2, 0, 0]);
    expect(fail1?.recalibrated).toBe(true);
    expect(fail1?.newNodeId).toBe("rem-1");
    active = selectActivePath(usePathStore.getState())!;
    expect(active.nodes.find((n) => n.id === "n2")?.prerequisites).toEqual([
      "rem-1",
    ]);
    expect(active.nodes.find((n) => n.id === "n2")?.status).toBe("locked");
    expect(usePathStore.getState().selectedNodeId).toBe("rem-1");

    // Fail rem-1 quiz -> triggers /api/recalibrate #2 -> rem-2 inserted before rem-1
    const fail2 = await usePathStore
      .getState()
      .submitNodeQuiz("rem-1", [1, 0]);
    expect(fail2?.recalibrated).toBe(true);
    expect(fail2?.newNodeId).toBe("rem-2");
    expect(recalCounter).toBe(2);

    // Fail rem-2 quiz -> depth cap (2) blocks 3rd /api/recalibrate request
    const fail3 = await usePathStore
      .getState()
      .submitNodeQuiz("rem-2", [1, 0]);
    expect(fail3?.capped).toBe(true);
    expect(fail3?.recalibrated).toBe(false);
    expect(recalCounter).toBe(2);
  });

  it("wipes persisted storage cleanly on clearLocalData", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => makeGeneratedPayload(),
      })
    );

    await usePathStore.getState().generatePath({
      topic: "Full-Stack Web Dev",
      level: "beginner",
      goal: "Build apps",
      weeklyHours: 10,
    });
    expect(usePathStore.getState().savedPaths).toHaveLength(1);
    expect(backingStorage.has(PATH_STORE_STORAGE_KEY)).toBe(true);

    usePathStore.getState().clearLocalData();
    expect(usePathStore.getState().savedPaths).toHaveLength(0);
    expect(usePathStore.getState().activePathId).toBeNull();
    expect(backingStorage.has(PATH_STORE_STORAGE_KEY)).toBe(false);
  });

  it("transitions tourView across overview, layer, and module without persisting transient tour state", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => makeGeneratedPayload(),
      })
    );

    await usePathStore.getState().generatePath({
      topic: "Full-Stack Web Dev",
      level: "beginner",
      goal: "Build apps",
      weeklyHours: 10,
    });

    expect(usePathStore.getState().tourView).toBe("overview");
    expect(usePathStore.getState().selectedNodeId).toBeNull();

    usePathStore.getState().setTourLayer(1);
    expect(usePathStore.getState().tourView).toBe("layer");
    expect(usePathStore.getState().activeLayerIndex).toBe(1);

    usePathStore.getState().setTourModule("n2", 1);
    expect(usePathStore.getState().tourView).toBe("module");
    expect(usePathStore.getState().selectedNodeId).toBe("n2");

    // Closing drawer returns to previous browse view (layer)
    usePathStore.getState().selectNode(null);
    expect(usePathStore.getState().tourView).toBe("layer");
    expect(usePathStore.getState().selectedNodeId).toBeNull();

    usePathStore.getState().setTourOverview();
    expect(usePathStore.getState().tourView).toBe("overview");

    const rawPersisted = backingStorage.get(PATH_STORE_STORAGE_KEY);
    const parsed = JSON.parse(rawPersisted!) as {
      state: Record<string, unknown>;
    };
    expect(parsed.state.tourView).toBeUndefined();
    expect(parsed.state.activeLayerIndex).toBeUndefined();
  });
});
