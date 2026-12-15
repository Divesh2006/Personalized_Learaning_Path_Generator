import { Menu, X } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import {
  CURATED_TEMPLATES,
  type PresetTopicDefinition,
  type TemplateCategoryGroup,
} from "../data/presets.ts";
import { TopicIcon } from "../icons/index.ts";
import type { GenerateRequest } from "../types/learningPath.ts";
import { computeGraphLayout } from "../utils/layoutEngine.ts";
import { CustomPathForm, type CustomPathFormHandle } from "./CustomPathForm.tsx";
import { HeroDagStudio } from "./HeroDagStudio.tsx";

export interface LandingPageProps {
  hasSavedPath: boolean;
  savedPathTopic?: string | null;
  isGenerating: boolean;
  error: string | null;
  onGenerate: (input: GenerateRequest) => Promise<unknown>;
  onResumeWorkspace?: () => void;
  onSelectThemePreference?: (theme: "opencode" | "studio") => void;
  onClearError: () => void;
}

const MONO_FONT_FAMILY =
  '"Berkeley Mono", "IBM Plex Mono", "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

const GALLERY_FILTERS: ReadonlyArray<{
  id: "all" | TemplateCategoryGroup;
  label: string;
}> = [
  { id: "all", label: "All (6)" },
  { id: "web", label: "Web & Infra" },
  { id: "ai", label: "AI & ML" },
  { id: "design", label: "Design" },
];

const FEATURES: ReadonlyArray<{ name: string; description: string }> = [
  {
    name: "Kahn topological ordering",
    description:
      "Every curriculum validates unique module IDs, cycle-free prerequisites, and http/https resource URLs before rendering.",
  },
  {
    name: "Checkpoint-gated unlocking",
    description:
      "Downstream nodes remain locked until you answer the module quiz and pass the completion threshold.",
  },
  {
    name: "Quiz-triggered recalibration",
    description:
      "Failing a checkpoint generates a targeted remedial module upstream of the missed concept and updates prerequisites cleanly.",
  },
  {
    name: "Spatial graph and list inspection",
    description:
      "Navigate between overview, layer, and module camera poses in 3D or inspect every layer in keyboard-friendly list mode with localStorage persistence.",
  },
];

const PIPELINE_STEPS: ReadonlyArray<{
  step: string;
  stage: string;
  detail: string;
}> = [
  {
    step: "01",
    stage: "Constraints",
    detail: "Sanitizes topic, goal, skill level, and weekly hour budget in shared Zod schemas",
  },
  {
    step: "02",
    stage: "Synthesis",
    detail: "Generates 6 to 14 prerequisite-ordered modules via Gemini JSON mode with 1 retry and offline fallback",
  },
  {
    step: "03",
    stage: "Layout",
    detail: "Assigns layers and non-overlapping 3D coordinates plus curated inline vector logos",
  },
  {
    step: "04",
    stage: "Adapt",
    detail: "Inserts remedial prerequisites on failed checkpoints up to depth 2 per original module",
  },
];

/** Renders a miniature topological DAG silhouette directly from real layoutEngine coordinates. */
function MiniDagSilhouette({ template }: { template: PresetTopicDefinition }) {
  const layout = useMemo(
    () => computeGraphLayout(template.previewNodes),
    [template.previewNodes],
  );
  const w = 136;
  const h = 44;

  const coords = template.previewNodes.map((node) => {
    const pos = layout.positions[node.id] ?? { x: 0, y: 0.7, z: 0, layer: 0 };
    return { node, pos };
  });

  const minX = Math.min(...coords.map((c) => c.pos.x), -1);
  const maxX = Math.max(...coords.map((c) => c.pos.x), 1);
  const minY = Math.min(...coords.map((c) => c.pos.y), 0.7);
  const maxY = Math.max(...coords.map((c) => c.pos.y), 2);
  const spanX = Math.max(2, maxX - minX);
  const spanY = Math.max(1.5, maxY - minY);

  const mapPoint = (x: number, y: number) => ({
    sx: 14 + ((x - minX) / spanX) * (w - 28),
    sy: h - 10 - ((y - minY) / spanY) * (h - 20),
  });

  const pointById = new Map(
    coords.map(({ node, pos }) => [node.id, mapPoint(pos.x, pos.y)]),
  );

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width={w}
      height={h}
      aria-hidden="true"
      className="shrink-0 rounded-[4px] border border-[rgba(253,252,252,0.12)] bg-[#201d1d]"
    >
      {template.previewNodes.flatMap((node) => {
        const end = pointById.get(node.id);
        if (!end) return [];
        return node.prerequisites.map((prereqId) => {
          const start = pointById.get(prereqId);
          if (!start) return null;
          return (
            <line
              key={`${prereqId}-${node.id}`}
              x1={start.sx}
              y1={start.sy}
              x2={end.sx}
              y2={end.sy}
              stroke="#646262"
              strokeWidth={1.1}
            />
          );
        });
      })}
      {coords.map(({ node }) => {
        const pt = pointById.get(node.id)!;
        const fill =
          node.status === "completed"
            ? "#30d158"
            : node.status === "available"
              ? "#007aff"
              : "#646262";
        return (
          <circle
            key={node.id}
            cx={pt.sx}
            cy={pt.sy}
            r={3.2}
            fill={fill}
            stroke="#201d1d"
            strokeWidth={0.8}
          />
        );
      })}
    </svg>
  );
}

export function LandingPage({
  hasSavedPath,
  savedPathTopic,
  isGenerating,
  error,
  onGenerate,
  onResumeWorkspace,
  onSelectThemePreference,
  onClearError,
}: LandingPageProps) {
  const [activeTemplate, setActiveTemplate] = useState<PresetTopicDefinition>(
    CURATED_TEMPLATES[0],
  );
  const [galleryFilter, setGalleryFilter] = useState<"all" | TemplateCategoryGroup>("all");
  const [copiedTemplateId, setCopiedTemplateId] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const customFormRef = useRef<CustomPathFormHandle>(null);
  const heroSectionRef = useRef<HTMLElement>(null);

  const filteredTemplates = useMemo(
    () =>
      galleryFilter === "all"
        ? CURATED_TEMPLATES
        : CURATED_TEMPLATES.filter((t) => t.galleryGroup === galleryFilter),
    [galleryFilter],
  );

  const focusBuilder = () => {
    setMobileNavOpen(false);
    customFormRef.current?.focusTopicInput();
  };

  const launchPreset = async (preset: PresetTopicDefinition) => {
    onClearError();
    await onGenerate({
      topic: preset.topic,
      level: preset.level,
      weeklyHours: preset.weeklyHours,
      goal: preset.goal,
    });
  };

  const previewTemplateInHero = (template: PresetTopicDefinition) => {
    setActiveTemplate(template);
    heroSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const copyTemplatePrompt = async (template: PresetTopicDefinition) => {
    const promptSpec = JSON.stringify(
      {
        topic: template.topic,
        level: template.level,
        weeklyHours: template.weeklyHours,
        goal: template.goal,
      },
      null,
      2,
    );
    try {
      await navigator.clipboard?.writeText(promptSpec);
      setCopiedTemplateId(template.id);
      setTimeout(() => {
        setCopiedTemplateId((prev) => (prev === template.id ? null : prev));
      }, 1800);
    } catch {
      // Clipboard unavailable; apply directly into builder so nothing fails silently.
      customFormRef.current?.applyPreset(template);
    }
  };

  const enterWorkspaceWithTheme = async (targetTheme: "opencode" | "studio") => {
    onSelectThemePreference?.(targetTheme);
    if (hasSavedPath && onResumeWorkspace) {
      onResumeWorkspace();
      return;
    }
    await launchPreset(activeTemplate);
  };

  return (
    <div
      className="min-h-screen w-full overflow-x-hidden bg-[#201d1d] text-[#fdfcfc] antialiased"
      style={{ fontFamily: MONO_FONT_FAMILY }}
    >
      {/* Solid Sticky Navigation (no blur, no transparency, underlined 16px medium links) */}
      <header className="sticky top-0 z-20 border-b border-[rgba(253,252,252,0.12)] bg-[#201d1d]">
        <nav
          aria-label="Primary navigation"
          className="mx-auto flex max-w-[900px] items-center justify-between px-6 py-4"
        >
          <a
            href="#top"
            className="text-base font-bold leading-none text-[#fdfcfc] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#007aff]"
          >
            plpg/
          </a>

          <div className="hidden sm:flex items-center gap-6">
            <a
              href="#catalog"
              className="text-base font-medium text-[#fdfcfc] underline underline-offset-4 transition-colors duration-150 hover:text-[#007aff] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#007aff]"
            >
              Templates
            </a>
            <a
              href="#builder"
              className="text-base font-medium text-[#fdfcfc] underline underline-offset-4 transition-colors duration-150 hover:text-[#007aff] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#007aff]"
            >
              Builder
            </a>
            <a
              href="#features"
              className="text-base font-medium text-[#fdfcfc] underline underline-offset-4 transition-colors duration-150 hover:text-[#007aff] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#007aff]"
            >
              Features
            </a>
            <a
              href="#architecture"
              className="text-base font-medium text-[#fdfcfc] underline underline-offset-4 transition-colors duration-150 hover:text-[#007aff] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#007aff]"
            >
              Pipeline
            </a>

            {hasSavedPath && onResumeWorkspace ? (
              <button
                type="button"
                onClick={onResumeWorkspace}
                className="rounded-[4px] border border-[#646262] bg-[#201d1d] px-5 py-1 text-base font-medium leading-[2] text-[#fdfcfc] transition-colors duration-150 hover:bg-[#302c2c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#007aff]"
              >
                Resume canvas
              </button>
            ) : (
              <button
                type="button"
                onClick={focusBuilder}
                className="rounded-[4px] border border-[#646262] bg-[#201d1d] px-5 py-1 text-base font-medium leading-[2] text-[#fdfcfc] transition-colors duration-150 hover:bg-[#302c2c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#007aff]"
              >
                Open builder
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileNavOpen((prev) => !prev)}
            aria-expanded={mobileNavOpen}
            aria-label={mobileNavOpen ? "Close menu" : "Open menu"}
            className="inline-flex sm:hidden h-9 w-9 items-center justify-center rounded-[4px] border border-[#646262] bg-[#201d1d] text-[#fdfcfc] hover:bg-[#302c2c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#007aff]"
          >
            {mobileNavOpen ? (
              <X className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Menu className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>
        </nav>

        {mobileNavOpen && (
          <div className="border-t border-[rgba(253,252,252,0.12)] bg-[#201d1d] px-6 py-4 sm:hidden">
            <div className="flex flex-col gap-4">
              <a
                href="#catalog"
                onClick={() => setMobileNavOpen(false)}
                className="text-base font-medium text-[#fdfcfc] underline underline-offset-4"
              >
                Templates
              </a>
              <a
                href="#builder"
                onClick={() => setMobileNavOpen(false)}
                className="text-base font-medium text-[#fdfcfc] underline underline-offset-4"
              >
                Builder
              </a>
              <a
                href="#features"
                onClick={() => setMobileNavOpen(false)}
                className="text-base font-medium text-[#fdfcfc] underline underline-offset-4"
              >
                Features
              </a>
              <a
                href="#architecture"
                onClick={() => setMobileNavOpen(false)}
                className="text-base font-medium text-[#fdfcfc] underline underline-offset-4"
              >
                Pipeline
              </a>
              {hasSavedPath && onResumeWorkspace ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    onResumeWorkspace();
                  }}
                  className="self-start rounded-[4px] border border-[#646262] bg-[#201d1d] px-5 py-1 text-base font-medium leading-[2] text-[#fdfcfc]"
                >
                  Resume canvas
                </button>
              ) : (
                <button
                  type="button"
                  onClick={focusBuilder}
                  className="self-start rounded-[4px] border border-[#646262] bg-[#201d1d] px-5 py-1 text-base font-medium leading-[2] text-[#fdfcfc]"
                >
                  Open builder
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      <main id="top" className="mx-auto max-w-[900px] px-6">
        {/* Hero */}
        <section ref={heroSectionRef} className="pt-12 pb-16 sm:pt-16 sm:pb-20">
          <div className="space-y-6">
            <h1 className="text-2xl sm:text-[28px] lg:text-[38px] font-bold leading-[1.5] text-[#fdfcfc]">
              Turn any topic into an interactive 3D skill graph
            </h1>
            <p className="max-w-[74ch] text-base font-normal leading-[1.5] text-[#9a9898]">
              Generate a prerequisite-ordered curriculum from your goal and weekly schedule. Orbit live DAG templates below, test quiz unlocks and remedial branching directly, or launch into the full 3D workspace.
            </p>

            <div className="flex flex-wrap items-center gap-6 pt-2">
              <button
                type="button"
                onClick={focusBuilder}
                className="rounded-[4px] border border-[#646262] bg-[#201d1d] px-5 py-1 text-base font-medium leading-[2] text-[#fdfcfc] transition-colors duration-150 hover:bg-[#302c2c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#007aff]"
              >
                Start building
              </button>

              <button
                type="button"
                disabled={isGenerating}
                onClick={() => launchPreset(activeTemplate)}
                className="text-base font-medium text-[#fdfcfc] underline underline-offset-4 transition-colors duration-150 hover:text-[#007aff] disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#007aff]"
              >
                {isGenerating
                  ? "Generating curriculum..."
                  : `Launch ${activeTemplate.label} in 3D`}
              </button>

              {hasSavedPath && onResumeWorkspace && (
                <button
                  type="button"
                  onClick={onResumeWorkspace}
                  className="text-sm font-normal text-[#9a9898] underline underline-offset-4 transition-colors duration-150 hover:text-[#fdfcfc]"
                >
                  Resume {savedPathTopic ?? "saved path"}
                </button>
              )}
            </div>
          </div>

          <HeroDagStudio
            activeTemplate={activeTemplate}
            isGenerating={isGenerating}
            onSelectTemplate={setActiveTemplate}
            onLaunchTemplate={launchPreset}
          />
        </section>

        {/* Interactive 3D Path Templates Catalog */}
        <section id="catalog" className="py-12 sm:py-16">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <h2 className="text-base font-bold leading-[1.5] text-[#fdfcfc]">
                Interactive path templates
              </h2>
              <p className="mt-1 text-sm font-normal leading-[1.5] text-[#9a9898]">
                Select a domain template to preview its 3D DAG structure, copy its generation constraints, or open it in the studio.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Filter curriculum templates"
              className="flex flex-wrap items-center gap-6"
            >
              {GALLERY_FILTERS.map((filter) => {
                const selected = galleryFilter === filter.id;
                return (
                  <button
                    key={filter.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setGalleryFilter(filter.id)}
                    className={`pb-1.5 text-sm font-medium leading-none transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#007aff] ${
                      selected
                        ? "border-b-2 border-[#9a9898] text-[#fdfcfc]"
                        : "border-b-2 border-transparent text-[#9a9898] hover:text-[#fdfcfc]"
                    }`}
                  >
                    {filter.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredTemplates.map((template) => {
              const isPreviewActive = template.id === activeTemplate.id;
              return (
                <article
                  key={template.id}
                  className={`flex flex-col justify-between rounded-[4px] border bg-[#302c2c] p-5 transition-colors duration-150 ${
                    isPreviewActive ? "border-[#007aff]" : "border-[#646262]"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <TopicIcon
                          slug={template.iconKey}
                          title={template.label}
                          category={template.category}
                          size={18}
                          surfaceHex="#302c2c"
                        />
                        <div className="min-w-0">
                          <h3 className="truncate text-base font-bold leading-[1.5] text-[#fdfcfc]">
                            {template.label}
                          </h3>
                          <span className="text-xs text-[#9a9898] tabular-nums">
                            {template.moduleCount} modules · {template.totalHours}h ·{" "}
                            {template.level}
                          </span>
                        </div>
                      </div>

                      <MiniDagSilhouette template={template} />
                    </div>

                    <p className="mt-3 text-sm font-normal leading-[1.5] text-[#9a9898]">
                      {template.goal}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-2.5">
                      {template.stackIcons.map((slug) => (
                        <TopicIcon
                          key={slug}
                          slug={slug}
                          size={14}
                          surfaceHex="#302c2c"
                        />
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[rgba(253,252,252,0.12)] pt-3 text-sm">
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => previewTemplateInHero(template)}
                        className="text-xs font-medium text-[#fdfcfc] underline underline-offset-4 transition-colors duration-150 hover:text-[#007aff]"
                      >
                        {isPreviewActive ? "Active in hero" : "Preview 3D"}
                      </button>
                      <button
                        type="button"
                        onClick={() => copyTemplatePrompt(template)}
                        className="text-xs font-medium text-[#9a9898] underline underline-offset-4 transition-colors duration-150 hover:text-[#fdfcfc]"
                      >
                        {copiedTemplateId === template.id
                          ? "Copied prompt"
                          : "Copy prompt"}
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={isGenerating}
                      onClick={() => launchPreset(template)}
                      className="rounded-[4px] border border-[#646262] bg-[#201d1d] px-3 py-1 text-xs font-medium text-[#fdfcfc] transition-colors duration-150 hover:border-[#007aff] disabled:opacity-50"
                    >
                      Open studio
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <CustomPathForm
          ref={customFormRef}
          isGenerating={isGenerating}
          serverError={error}
          onGenerate={onGenerate}
          onClearError={onClearError}
        />

        {/* Single-column Pure Text Feature List (per DESIGN.md Section 4 & 9: no cards, no borders, 16px vertical gap) */}
        <section id="features" className="py-16">
          <div className="flex flex-col gap-4">
            {FEATURES.map((feature) => (
              <div key={feature.name} className="space-y-1">
                <h2 className="text-base font-bold leading-[1.5] text-[#fdfcfc]">
                  {feature.name}
                </h2>
                <p className="text-base font-normal leading-[1.5] text-[#9a9898]">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Architecture & Controls */}
        <section id="architecture" className="py-12 pb-20">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h2 className="text-base font-bold leading-[1.5] text-[#fdfcfc]">
              Execution pipeline
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-sm text-[#9a9898]">
              <span>Controls:</span>
              <kbd className="rounded-[4px] border border-[#646262] bg-[#302c2c] px-2 py-0.5 text-xs text-[#fdfcfc]">
                L0-Ln
              </kbd>
              <kbd className="rounded-[4px] border border-[#646262] bg-[#302c2c] px-2 py-0.5 text-xs text-[#fdfcfc]">
                Esc
              </kbd>
            </div>
          </div>

          <div className="mt-6 rounded-[4px] border border-[#646262] bg-[#302c2c] divide-y divide-[rgba(253,252,252,0.12)]">
            {PIPELINE_STEPS.map((item) => (
              <div
                key={item.step}
                className="grid grid-cols-1 gap-2 px-4 py-3 sm:grid-cols-[56px_140px_1fr] sm:items-baseline"
              >
                <span className="text-sm text-[#9a9898] tabular-nums">
                  {item.step}
                </span>
                <span className="text-base font-bold text-[#fdfcfc]">
                  {item.stage}
                </span>
                <span className="text-base font-normal text-[#9a9898]">
                  {item.detail}
                </span>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Footer matching DESIGN.md Section 9 */}
      <footer className="border-t border-[rgba(253,252,252,0.12)] bg-[#201d1d]">
        <div className="mx-auto grid max-w-[900px] grid-cols-1 gap-8 px-6 py-12 sm:grid-cols-3">
          <div>
            <h3 className="text-base font-bold leading-[1.5] text-[#fdfcfc]">
              Curricula
            </h3>
            <ul className="mt-3 space-y-2 text-base font-normal text-[#9a9898]">
              {CURATED_TEMPLATES.slice(0, 4).map((preset) => (
                <li key={preset.id}>
                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={() => launchPreset(preset)}
                    className="text-left transition-colors duration-150 hover:text-[#fdfcfc]"
                  >
                    {preset.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-base font-bold leading-[1.5] text-[#fdfcfc]">
              Workspace
            </h3>
            <ul className="mt-3 space-y-2 text-base font-normal text-[#9a9898]">
              <li>
                <button
                  type="button"
                  onClick={focusBuilder}
                  className="text-left transition-colors duration-150 hover:text-[#fdfcfc]"
                >
                  Create custom path
                </button>
              </li>
              {onSelectThemePreference && (
                <>
                  <li>
                    <button
                      type="button"
                      disabled={isGenerating}
                      onClick={() => enterWorkspaceWithTheme("opencode")}
                      className="text-left transition-colors duration-150 hover:text-[#fdfcfc] disabled:opacity-50"
                    >
                      OpenCode dark workspace
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      disabled={isGenerating}
                      onClick={() => enterWorkspaceWithTheme("studio")}
                      className="text-left transition-colors duration-150 hover:text-[#fdfcfc] disabled:opacity-50"
                    >
                      Studio light workspace
                    </button>
                  </li>
                </>
              )}
            </ul>
          </div>

          <div>
            <h3 className="text-base font-bold leading-[1.5] text-[#fdfcfc]">
              Privacy
            </h3>
            <p className="mt-3 text-sm font-normal leading-[2] text-[#9a9898]">
              Paths and quiz progress persist only in browser localStorage.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
