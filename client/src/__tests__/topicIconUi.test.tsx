import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { LearningPath } from "../types/learningPath.ts";
import { ListView } from "../ui/ListView.tsx";
import { NodeDrawer } from "../ui/NodeDrawer.tsx";
import { OnboardingForm } from "../ui/OnboardingForm.tsx";
import { StudioHud } from "../ui/StudioHud.tsx";

const SAMPLE_PATH: LearningPath = {
  pathId: "550e8400-e29b-41d4-a716-446655440000",
  topic: "Machine Learning",
  level: "intermediate",
  weeklyHours: 8,
  iconKey: "pytorch",
  category: "ml",
  nodes: [
    {
      id: "ml-1",
      title: "Python Scientific Stack & NumPy",
      description: "Vectorized numerical arrays.",
      prerequisites: [],
      estimatedHours: 4,
      status: "available",
      isRemedial: false,
      iconKey: "numpy",
      category: "ml",
      resources: [
        { title: "NumPy Docs", url: "https://numpy.org/doc/", type: "docs" },
      ],
      checkpointQuiz: [
        {
          question: "Why vectorize operations in NumPy?",
          options: ["Runs in compiled C loops", "Uses HTML tables"],
          correctIndex: 0,
        },
      ],
    },
    {
      id: "ml-2",
      title: "Linear Algebra Foundations",
      description: "Matrices and gradients.",
      prerequisites: ["ml-1"],
      estimatedHours: 5,
      status: "locked",
      isRemedial: false,
      category: "ml",
      resources: [
        { title: "ML Crash Course", url: "https://developers.google.com/machine-learning/crash-course", type: "course" },
      ],
      checkpointQuiz: [
        {
          question: "Which direction decreases loss?",
          options: ["Negative gradient", "Positive gradient"],
          correctIndex: 0,
        },
      ],
    },
  ],
};

describe("TopicIcon UI wiring", () => {
  it("renders path logo inside StudioHud header", () => {
    const html = renderToStaticMarkup(
      <StudioHud
        activePath={SAMPLE_PATH}
        savedPaths={[SAMPLE_PATH]}
        viewMode="3d"
        tourView="overview"
        activeLayerIndex={0}
        maxLayerIndex={1}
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

    expect(html).toContain('data-icon-slug="pytorch"');
  });

  it("renders preset template logos inside OnboardingForm", () => {
    const html = renderToStaticMarkup(
      <OnboardingForm
        isGenerating={false}
        error={null}
        canDismiss={false}
        theme="opencode"
        onChangeTheme={vi.fn()}
        onGenerate={vi.fn()}
        onClearError={vi.fn()}
      />,
    );

    expect(html).toContain('data-icon-slug="typescript"');
    expect(html).toContain('data-icon-slug="pytorch"');
    expect(html).toContain('data-icon-slug="figma"');
  });

  it("renders module logos and category fallbacks inside ListView and NodeDrawer", () => {
    const listHtml = renderToStaticMarkup(
      <ListView
        nodes={SAMPLE_PATH.nodes}
        selectedNodeId="ml-1"
        theme="studio"
        onSelectNode={vi.fn()}
      />,
    );

    expect(listHtml).toContain('data-icon-slug="numpy"');
    expect(listHtml).toContain('data-icon-source="category"');
    expect(listHtml).toContain('data-icon-category="ml"');

    const drawerHtml = renderToStaticMarkup(
      <NodeDrawer
        node={SAMPLE_PATH.nodes[0]}
        layer={0}
        allNodes={SAMPLE_PATH.nodes}
        savedAnswers={[]}
        isRecalibrating={false}
        recalibrationNotice={null}
        error={null}
        theme="opencode"
        onClose={vi.fn()}
        onSelectNode={vi.fn()}
        onSelectAnswer={vi.fn()}
        onSubmitQuiz={vi.fn()}
      />,
    );

    expect(drawerHtml).toContain('data-icon-slug="numpy"');
  });
});
