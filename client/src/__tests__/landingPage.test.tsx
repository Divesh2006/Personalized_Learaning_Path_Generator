import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CURATED_TEMPLATES } from "../data/presets.ts";
import { CustomPathForm } from "../ui/CustomPathForm.tsx";
import { HeroDagStudio } from "../ui/HeroDagStudio.tsx";
import { LandingPage } from "../ui/LandingPage.tsx";
import {
  deriveFormValuesFromSyllabus,
  validateSyllabusFile,
} from "../utils/syllabusUpload.ts";

describe("LandingPage & HeroDagStudio", () => {
  it("renders unified theme tokens, interactive 3D hero studio, template catalog, and builder", () => {
    const html = renderToStaticMarkup(
      <LandingPage
        hasSavedPath={false}
        isGenerating={false}
        error={null}
        onGenerate={vi.fn()}
        onClearError={vi.fn()}
      />,
    );

    // Unified CSS variable tokens, accessible labels, counters, slider, privacy, and accent CTA
    expect(html).toContain("bg-[var(--plpg-bg-canvas)]");
    expect(html).toContain("bg-[var(--plpg-bg-surface)]");
    expect(html).toContain("border-[var(--plpg-border-subtle)]");
    expect(html).toContain("text-[var(--plpg-text-primary)]");
    expect(html).toContain("bg-[var(--plpg-accent-solid)]");
    expect(html).not.toContain("bg-[#f8f7f7]");
    expect(html).toContain("hrs/week");
    expect(html).toContain("Upload syllabus");
    expect(html).toContain('type="file"');
    expect(html).toContain('accept=".pdf,.docx,.txt,.md"');
    expect(html).not.toContain("Coming soon");
    expect(html).toContain("Builds a researched path in seconds. Works even if the AI is unavailable.");
    expect(html).toContain("Don&#x27;t enter sensitive, proprietary or personal information.");
    expect(html).toContain("/100");
    expect(html).toContain("/200");
    expect(html).toContain('noValidate=""');
    expect(html).toContain("rounded-[12px]");

    // Interactive 3D Hero Studio controls and simulation triggers
    expect(html).toContain("Drag canvas to orbit");
    expect(html).toContain("3D preview");
    expect(html).toContain("Pass quiz");
    expect(html).toContain("Miss quiz (remedial)");

    // Filterable 3D template catalog cards & silhouettes
    expect(html).toContain("Interactive path templates");
    expect(html).toContain("All (6)");
    expect(html).toContain("Distributed Systems");
    expect(html).toContain("Cloud &amp; Kubernetes");
    expect(html).toContain("Transformers &amp; LLMs");
    expect(html).toContain("Copy prompt");

    // Feature list & builder heading
    expect(html).toContain("Kahn topological ordering");
    expect(html).toContain("Generate a custom path");

    // Curated inline icons present inside hero and gallery
    expect(html).toContain('data-icon-slug="typescript"');
    expect(html).toContain('data-icon-slug="pytorch"');
    expect(html).toContain('data-icon-slug="kubernetes"');
  });

  it("renders projected 3D SVG graph nodes for every curated template without clipping", () => {
    for (const template of CURATED_TEMPLATES) {
      const studioHtml = renderToStaticMarkup(
        <HeroDagStudio
          activeTemplate={template}
          isGenerating={false}
          onSelectTemplate={vi.fn()}
          onLaunchTemplate={vi.fn()}
        />,
      );
      expect(studioHtml).toContain("Interactive 3D prerequisite graph preview for");
      expect(studioHtml).toContain(template.filename);

      // Verify every pin <rect y="..."> stays cleanly within the SVG viewBox [0..380]
      const pinYs = Array.from(studioHtml.matchAll(/<rect x="[^"]+" y="([^"]+)"/g)).map(
        (m) => Number.parseFloat(m[1]),
      );
      expect(pinYs.length).toBe(template.previewNodes.length);
      for (const py of pinYs) {
        expect(py).toBeGreaterThanOrEqual(4);
        expect(py).toBeLessThanOrEqual(360);
      }
    }
  });

  it("renders CustomPathForm loading state, real labels, radiogroup, and textarea", () => {
    const loadingHtml = renderToStaticMarkup(
      <CustomPathForm
        isGenerating
        serverError={null}
        onGenerate={vi.fn()}
        onClearError={vi.fn()}
      />,
    );

    expect(loadingHtml).toContain("Generating path...");
    expect(loadingHtml).toContain("<textarea");
    expect(loadingHtml).toContain('role="radiogroup"');
    expect(loadingHtml).toContain('type="range"');
    expect(loadingHtml).toContain('for="landing-topic-input"');
    expect(loadingHtml).toContain('for="landing-goal-input"');
    expect(loadingHtml).toContain('for="landing-hours-input"');
  });

  it("shows Resume canvas control when user already has a saved path", () => {
    const html = renderToStaticMarkup(
      <LandingPage
        hasSavedPath
        savedPathTopic="Machine Learning"
        isGenerating={false}
        error={null}
        onGenerate={vi.fn()}
        onResumeWorkspace={vi.fn()}
        onClearError={vi.fn()}
      />,
    );

    expect(html).toContain("Resume canvas");
    expect(html).toContain("Resume Machine Learning");
  });

  it("validates syllabus file extension/size and derives bounded form defaults", () => {
    const validMd = new File(["# Intro"], "course.md", { type: "text/markdown" });
    expect(validateSyllabusFile(validMd)).toBeNull();

    const invalidExe = new File(["MZ"], "malware.exe", {
      type: "application/octet-stream",
    });
    expect(validateSyllabusFile(invalidExe)).toMatch(/Unsupported file type/i);

    const derived = deriveFormValuesFromSyllabus({
      courseTitle: "CS 240: Distributed Systems",
      level: "advanced",
      units: [
        { order: 1, title: "Logical Clocks", topics: ["Lamport"] },
        { order: 2, title: "Raft Consensus", topics: ["Leader Election"] },
      ],
      exams: [{ title: "Final Exam", weekOrDate: "Week 12" }],
      confidence: "high",
      warnings: [],
    });
    expect(derived.topic).toBe("CS 240: Distributed Systems");
    expect(derived.level).toBe("advanced");
    expect(derived.goal).toContain("Logical Clocks");
    expect(derived.goal).toContain("Final Exam");
    expect(derived.goal.length).toBeLessThanOrEqual(200);
  });
});
