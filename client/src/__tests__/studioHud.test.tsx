import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { LearningPath } from "../types/learningPath.ts";
import { StudioHud } from "../ui/StudioHud.tsx";

const MOCK_PATH: LearningPath = {
  pathId: "550e8400-e29b-41d4-a716-446655440000",
  topic: "Full-Stack Web Dev",
  level: "beginner",
  weeklyHours: 8,
  goal: "Build full-stack apps",
  nodes: [
    {
      id: "web-1",
      title: "HTML & CSS",
      description: "Core markup and layout",
      estimatedHours: 6,
      prerequisites: [],
      status: "available",
      isRemedial: false,
      resources: [{ title: "MDN", url: "https://developer.mozilla.org", type: "docs" }],
      checkpointQuiz: [
        {
          question: "What does HTML stand for?",
          options: [
            "HyperText Markup Language",
            "Home Tool Markup Language",
            "Hyperlinks Text Marking",
          ],
          correctIndex: 0,
        },
      ],
    },
  ],
};

describe("StudioHud layout", () => {
  it("centers the workspace actions toolbar horizontally at top-center", () => {
    const html = renderToStaticMarkup(
      <StudioHud
        activePath={MOCK_PATH}
        savedPaths={[MOCK_PATH]}
        dataSource="fallback"
        viewMode="3d"
        tourView="overview"
        activeLayerIndex={0}
        maxLayerIndex={2}
        theme="studio"
        onChangeTheme={vi.fn()}
        onChangeViewMode={vi.fn()}
        onSelectPath={vi.fn()}
        onSelectOverview={vi.fn()}
        onSelectLayer={vi.fn()}
        onOpenNewPath={vi.fn()}
        onResetCamera={vi.fn()}
        onClearLocalData={vi.fn()}
      />,
    );

    expect(html).toContain('aria-label="Workspace actions"');
    expect(html).toContain("justify-self-center");
    expect(html).toContain("row-start-1");
    expect(html).toContain("min-[1680px]:grid-cols-[1fr_auto_1fr]");
    expect(html).toContain("min-[1680px]:col-start-2");
    expect(html).toContain("min-[1680px]:col-start-1");
  });

  it("shifts the top-center toolbar clearance when NodeDrawer is open", () => {
    const html = renderToStaticMarkup(
      <StudioHud
        activePath={MOCK_PATH}
        savedPaths={[MOCK_PATH]}
        viewMode="3d"
        tourView="module"
        activeLayerIndex={0}
        maxLayerIndex={2}
        drawerOpen
        theme="opencode"
        onChangeTheme={vi.fn()}
        onChangeViewMode={vi.fn()}
        onSelectPath={vi.fn()}
        onSelectOverview={vi.fn()}
        onSelectLayer={vi.fn()}
        onOpenNewPath={vi.fn()}
        onResetCamera={vi.fn()}
        onClearLocalData={vi.fn()}
      />,
    );

    expect(html).toContain("md:pr-[28rem]");
    expect(html).not.toContain("min-[1680px]:grid-cols-[1fr_auto_1fr]");
  });
});
