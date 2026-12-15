import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Compass,
  Copy,
  GitBranch,
  GitFork,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  X,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import {
  CURATED_TEMPLATES,
  type PresetTopicDefinition,
  type TemplateCategoryGroup,
} from "../data/presets.ts";
import { TopicIcon } from "../icons/index.ts";
import type { UiTheme } from "../scene/themePalette.ts";
import type { GenerateRequest } from "../types/learningPath.ts";
import { computeGraphLayout } from "../utils/layoutEngine.ts";
import { CustomPathForm, type CustomPathFormHandle } from "./CustomPathForm.tsx";
import { HeroDagStudio } from "./HeroDagStudio.tsx";

export interface LandingPageProps {
  hasSavedPath: boolean;
  savedPathTopic?: string | null;
  isGenerating: boolean;
  error: string | null;
  theme?: UiTheme;
  onGenerate: (input: GenerateRequest) => Promise<unknown>;
  onResumeWorkspace?: () => void;
  onSelectThemePreference?: (theme: UiTheme) => void;
  onClearError: () => void;
}

const EASE_CURVE = [0.22, 1, 0.36, 1] as const;

const GALLERY_FILTERS: ReadonlyArray<{
  id: "all" | TemplateCategoryGroup;
  label: string;
}> = [
  { id: "all", label: "All (6)" },
  { id: "web", label: "Web & Infra" },
  { id: "ai", label: "AI & ML" },
  { id: "design", label: "Design" },
];

const FEATURES: ReadonlyArray<{
  name: string;
  description: string;
  icon: typeof GitFork;
}> = [
  {
    name: "Kahn topological ordering",
    description:
      "Every curriculum validates unique module IDs, cycle-free prerequisites, and safe resource URLs before rendering.",
    icon: GitFork,
  },
  {
    name: "Checkpoint-gated unlocking",
    description:
      "Downstream nodes remain locked until you pass the active module checkpoint threshold.",
    icon: ShieldCheck,
  },
  {
    name: "Quiz-triggered recalibration",
    description:
      "Failing a checkpoint inserts a targeted remedial module upstream and updates prerequisite edges cleanly.",
    icon: GitBranch,
  },
  {
    name: "Spatial graph and list inspection",
    description:
      "Move smoothly between overview, layer, and module camera poses in 3D or switch to keyboard-friendly list mode.",
    icon: Compass,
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
    detail: "Generates 6 to 14 prerequisite-ordered modules via Gemini JSON mode with retry and offline fallback",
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

/** Minimal flat brand mark representing a 3-node prerequisite DAG. */
function BrandMark() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      aria-hidden="true"
      className="shrink-0 text-[var(--plpg-accent)]"
    >
      <path
        d="M5 13.5L9 5.5L13 13.5"
        stroke="currentColor"
        strokeOpacity="0.45"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="9" cy="4.5" r="2" fill="currentColor" />
      <circle cx="4.5" cy="13.5" r="2" fill="currentColor" fillOpacity="0.7" />
      <circle cx="13.5" cy="13.5" r="2" fill="currentColor" fillOpacity="0.7" />
    </svg>
  );
}

/** Renders a miniature topological DAG silhouette directly from real layoutEngine coordinates. */
function MiniDagSilhouette({
  template,
  isLight,
}: {
  template: PresetTopicDefinition;
  isLight: boolean;
}) {
  const layout = useMemo(
    () => computeGraphLayout(template.previewNodes),
    [template.previewNodes],
  );
  const w = 128;
  const h = 42;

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
    sx: 12 + ((x - minX) / spanX) * (w - 24),
    sy: h - 9 - ((y - minY) / spanY) * (h - 18),
  });

  const pointById = new Map(
    coords.map(({ node, pos }) => [node.id, mapPoint(pos.x, pos.y)]),
  );

  const bgColor = isLight ? "#f6f5f2" : "#0e1015";
  const lineColor = isLight ? "rgba(24, 26, 32, 0.18)" : "rgba(238, 240, 246, 0.16)";
  const completedColor = isLight ? "#2e8b62" : "#4bb583";
  const availableColor = isLight ? "#3b6fd8" : "#5b8def";
  const lockedColor = isLight ? "#b5b1a8" : "#464f63";

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width={w}
      height={h}
      aria-hidden="true"
      className="shrink-0 rounded-[8px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)]"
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
              stroke={lineColor}
              strokeWidth={1.1}
            />
          );
        });
      })}
      {coords.map(({ node }) => {
        const pt = pointById.get(node.id)!;
        const fill =
          node.status === "completed"
            ? completedColor
            : node.status === "available"
              ? availableColor
              : lockedColor;
        return (
          <circle
            key={node.id}
            cx={pt.sx}
            cy={pt.sy}
            r={3}
            fill={fill}
            stroke={bgColor}
            strokeWidth={0.9}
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
  theme = "opencode",
  onGenerate,
  onResumeWorkspace,
  onSelectThemePreference,
  onClearError,
}: LandingPageProps) {
  const shouldReduceMotion = useReducedMotion();
  const [activeTemplate, setActiveTemplate] = useState<PresetTopicDefinition>(
    CURATED_TEMPLATES[0],
  );
  const [galleryFilter, setGalleryFilter] = useState<"all" | TemplateCategoryGroup>("all");
  const [copiedTemplateId, setCopiedTemplateId] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const customFormRef = useRef<CustomPathFormHandle>(null);
  const heroSectionRef = useRef<HTMLElement>(null);

  const isLight = theme === "studio";
  const cardSurfaceHex = isLight ? "#fcfbf9" : "#14171f";

  const { scrollYProgress } = useScroll();
  const scrollScaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  const filteredTemplates = useMemo(
    () =>
      galleryFilter === "all"
        ? CURATED_TEMPLATES
        : CURATED_TEMPLATES.filter((t) => t.galleryGroup === galleryFilter),
    [galleryFilter],
  );

  const scrollToSection = (sectionId: string) => {
    setMobileNavOpen(false);
    const el = document.getElementById(sectionId);
    el?.scrollIntoView({
      behavior: shouldReduceMotion ? "auto" : "smooth",
      block: "start",
    });
  };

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
    heroSectionRef.current?.scrollIntoView({
      behavior: shouldReduceMotion ? "auto" : "smooth",
      block: "start",
    });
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
      customFormRef.current?.applyPreset(template);
    }
  };

  const toggleTheme = () => {
    const next: UiTheme = isLight ? "opencode" : "studio";
    onSelectThemePreference?.(next);
  };

  const enterWorkspaceWithTheme = async (targetTheme: UiTheme) => {
    onSelectThemePreference?.(targetTheme);
    if (hasSavedPath && onResumeWorkspace) {
      onResumeWorkspace();
      return;
    }
    await launchPreset(activeTemplate);
  };

  const revealProps = (delay = 0) =>
    shouldReduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, amount: 0.15 },
          transition: { duration: 0.42, delay, ease: EASE_CURVE },
        };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[var(--plpg-bg-canvas)] text-[var(--plpg-text-primary)] antialiased">
      {/* Subtle frosted header with hairline scroll-progress indicator */}
      <header className="sticky top-0 z-20 border-b border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)]/85 backdrop-blur-md">
        <nav
          aria-label="Primary navigation"
          className="mx-auto flex max-w-[1040px] items-center justify-between px-6 py-3.5"
        >
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection("top");
            }}
            className="inline-flex items-center gap-2 text-base font-semibold tracking-tight text-[var(--plpg-text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)]"
          >
            <BrandMark />
            <span>plpg</span>
          </a>

          <div className="hidden sm:flex items-center gap-6">
            <a
              href="#catalog"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection("catalog");
              }}
              className="text-sm font-medium text-[var(--plpg-text-secondary)] transition-colors duration-150 hover:text-[var(--plpg-text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)]"
            >
              Templates
            </a>
            <a
              href="#builder"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection("builder");
              }}
              className="text-sm font-medium text-[var(--plpg-text-secondary)] transition-colors duration-150 hover:text-[var(--plpg-text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)]"
            >
              Builder
            </a>
            <a
              href="#features"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection("features");
              }}
              className="text-sm font-medium text-[var(--plpg-text-secondary)] transition-colors duration-150 hover:text-[var(--plpg-text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)]"
            >
              Features
            </a>
            <a
              href="#architecture"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection("architecture");
              }}
              className="text-sm font-medium text-[var(--plpg-text-secondary)] transition-colors duration-150 hover:text-[var(--plpg-text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)]"
            >
              Pipeline
            </a>

            {onSelectThemePreference && (
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isLight ? "Switch to dark palette" : "Switch to light palette"}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-surface)] text-[var(--plpg-text-secondary)] transition-colors duration-150 hover:border-[var(--plpg-border-strong)] hover:text-[var(--plpg-text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)]"
              >
                {isLight ? (
                  <Moon className="h-3.5 w-3.5" strokeWidth={1.5} />
                ) : (
                  <Sun className="h-3.5 w-3.5" strokeWidth={1.5} />
                )}
              </button>
            )}

            {hasSavedPath && onResumeWorkspace ? (
              <button
                type="button"
                onClick={onResumeWorkspace}
                className="rounded-[8px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-elevated)] px-3.5 py-1.5 text-sm font-medium text-[var(--plpg-text-primary)] transition-[background-color,border-color,transform] duration-150 hover:border-[var(--plpg-border-strong)] hover:bg-[var(--plpg-bg-hover)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)]"
              >
                Resume canvas
              </button>
            ) : (
              <button
                type="button"
                onClick={focusBuilder}
                className="rounded-[8px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-elevated)] px-3.5 py-1.5 text-sm font-medium text-[var(--plpg-text-primary)] transition-[background-color,border-color,transform] duration-150 hover:border-[var(--plpg-border-strong)] hover:bg-[var(--plpg-bg-hover)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)]"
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
            className="inline-flex sm:hidden h-9 w-9 items-center justify-center rounded-[8px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-surface)] text-[var(--plpg-text-primary)] hover:bg-[var(--plpg-bg-elevated)] focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)]"
          >
            {mobileNavOpen ? (
              <X className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Menu className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>
        </nav>

        {!shouldReduceMotion && (
          <motion.div
            aria-hidden="true"
            className="h-[1.5px] origin-left bg-[var(--plpg-accent)]/70"
            style={{ scaleX: scrollScaleX }}
          />
        )}

        {mobileNavOpen && (
          <div className="border-t border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] px-6 py-4 sm:hidden">
            <div className="flex flex-col gap-3.5">
              <a
                href="#catalog"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection("catalog");
                }}
                className="text-sm font-medium text-[var(--plpg-text-secondary)] hover:text-[var(--plpg-text-primary)]"
              >
                Templates
              </a>
              <a
                href="#builder"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection("builder");
                }}
                className="text-sm font-medium text-[var(--plpg-text-secondary)] hover:text-[var(--plpg-text-primary)]"
              >
                Builder
              </a>
              <a
                href="#features"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection("features");
                }}
                className="text-sm font-medium text-[var(--plpg-text-secondary)] hover:text-[var(--plpg-text-primary)]"
              >
                Features
              </a>
              <a
                href="#architecture"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection("architecture");
                }}
                className="text-sm font-medium text-[var(--plpg-text-secondary)] hover:text-[var(--plpg-text-primary)]"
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
                  className="self-start rounded-[8px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-elevated)] px-4 py-1.5 text-sm font-medium text-[var(--plpg-text-primary)]"
                >
                  Resume canvas
                </button>
              ) : (
                <button
                  type="button"
                  onClick={focusBuilder}
                  className="self-start rounded-[8px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-elevated)] px-4 py-1.5 text-sm font-medium text-[var(--plpg-text-primary)]"
                >
                  Open builder
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      <main id="top" className="mx-auto max-w-[1040px] px-6">
        {/* Hero */}
        <section ref={heroSectionRef} className="pt-14 pb-16 sm:pt-20 sm:pb-24">
          <div className="space-y-5">
            <motion.h1
              initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: EASE_CURVE }}
              className="max-w-[20ch] text-[32px] sm:text-[44px] lg:text-[52px] font-medium tracking-[-0.025em] leading-[1.08] text-[var(--plpg-text-primary)]"
            >
              Turn any topic into an interactive 3D skill graph
            </motion.h1>

            <motion.p
              initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.06, ease: EASE_CURVE }}
              className="max-w-[58ch] text-base sm:text-[17px] font-normal leading-[1.6] text-[var(--plpg-text-secondary)]"
            >
              Generate a prerequisite-ordered curriculum from your goal and weekly schedule. Orbit live DAG templates below, test quiz unlocks and remedial branching directly, or open the full 3D workspace.
            </motion.p>

            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.12, ease: EASE_CURVE }}
              className="flex flex-wrap items-center gap-4 pt-2"
            >
              <button
                type="button"
                onClick={focusBuilder}
                className="inline-flex items-center gap-2 rounded-[8px] bg-[var(--plpg-accent-solid)] px-5 py-2.5 text-sm font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition-[background-color,transform] duration-150 hover:bg-[var(--plpg-accent-hover)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)]"
              >
                <span>Start building</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </button>

              <button
                type="button"
                disabled={isGenerating}
                onClick={() => launchPreset(activeTemplate)}
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-surface)] px-4 py-2.5 text-sm font-medium text-[var(--plpg-text-primary)] transition-[background-color,border-color,transform] duration-150 hover:border-[var(--plpg-border-strong)] hover:bg-[var(--plpg-bg-elevated)] active:scale-[0.98] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)]"
              >
                <span>
                  {isGenerating
                    ? "Generating curriculum..."
                    : `Launch ${activeTemplate.label} in 3D`}
                </span>
                <ArrowUpRight
                  className="h-4 w-4 text-[var(--plpg-text-muted)]"
                  strokeWidth={1.5}
                />
              </button>

              {hasSavedPath && onResumeWorkspace && (
                <button
                  type="button"
                  onClick={onResumeWorkspace}
                  className="px-2 py-1.5 text-sm font-normal text-[var(--plpg-text-secondary)] transition-colors duration-150 hover:text-[var(--plpg-text-primary)]"
                >
                  Resume {savedPathTopic ?? "saved path"}
                </button>
              )}
            </motion.div>
          </div>

          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.48, delay: 0.18, ease: EASE_CURVE }}
          >
            <HeroDagStudio
              activeTemplate={activeTemplate}
              isGenerating={isGenerating}
              theme={theme}
              onSelectTemplate={setActiveTemplate}
              onLaunchTemplate={launchPreset}
            />
          </motion.div>
        </section>

        {/* Interactive 3D Path Templates Catalog */}
        <motion.section id="catalog" className="py-16 sm:py-20" {...revealProps(0)}>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.015em] text-[var(--plpg-text-primary)]">
                Interactive path templates
              </h2>
              <p className="mt-1.5 max-w-[54ch] text-sm font-normal leading-[1.6] text-[var(--plpg-text-secondary)]">
                Select a domain template to inspect its 3D DAG structure, copy its generation constraints, or open it in the workspace.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Filter curriculum templates"
              className="flex flex-wrap items-center gap-1 rounded-[10px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-surface)] p-1"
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
                    className={`relative rounded-[7px] px-3 py-1.5 text-xs font-medium leading-none transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)] ${
                      selected
                        ? "text-[var(--plpg-text-primary)]"
                        : "text-[var(--plpg-text-muted)] hover:text-[var(--plpg-text-secondary)]"
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId="catalog-filter-pill"
                        transition={
                          shouldReduceMotion
                            ? { duration: 0 }
                            : { duration: 0.22, ease: EASE_CURVE }
                        }
                        className="absolute inset-0 rounded-[7px] bg-[var(--plpg-bg-elevated)] shadow-2xs"
                      />
                    )}
                    <span className="relative z-10">{filter.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredTemplates.map((template, index) => {
              const isPreviewActive = template.id === activeTemplate.id;
              return (
                <motion.article
                  key={template.id}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{
                    duration: 0.35,
                    delay: Math.min(index * 0.04, 0.18),
                    ease: EASE_CURVE,
                  }}
                  className={`flex flex-col justify-between rounded-[12px] border p-5 transition-[background-color,border-color] duration-150 ${
                    isPreviewActive
                      ? "border-[var(--plpg-accent)]/50 bg-[var(--plpg-bg-elevated)]"
                      : "border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-surface)] hover:border-[var(--plpg-border-strong)] hover:bg-[var(--plpg-bg-elevated)]/70"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <TopicIcon
                          slug={template.iconKey}
                          title={template.label}
                          category={template.category}
                          size={18}
                          surfaceHex={cardSurfaceHex}
                        />
                        <div className="min-w-0">
                          <h3 className="truncate text-[15px] font-medium leading-snug text-[var(--plpg-text-primary)]">
                            {template.label}
                          </h3>
                          <span className="font-mono text-xs text-[var(--plpg-text-muted)] tabular-nums">
                            {template.moduleCount} modules · {template.totalHours}h ·{" "}
                            {template.level}
                          </span>
                        </div>
                      </div>

                      <MiniDagSilhouette template={template} isLight={isLight} />
                    </div>

                    <p className="mt-3.5 text-sm font-normal leading-[1.6] text-[var(--plpg-text-secondary)]">
                      {template.goal}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-2.5 opacity-80">
                      {template.stackIcons.slice(0, 5).map((slug) => (
                        <TopicIcon
                          key={slug}
                          slug={slug}
                          size={14}
                          surfaceHex={cardSurfaceHex}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--plpg-border-subtle)] pt-3.5">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => previewTemplateInHero(template)}
                        className={`text-xs font-medium transition-colors duration-150 ${
                          isPreviewActive
                            ? "text-[var(--plpg-accent)]"
                            : "text-[var(--plpg-text-secondary)] hover:text-[var(--plpg-text-primary)]"
                        }`}
                      >
                        {isPreviewActive ? "Active in preview" : "Preview 3D"}
                      </button>

                      <span className="text-[var(--plpg-border-strong)]" aria-hidden="true">
                        ·
                      </span>

                      <button
                        type="button"
                        onClick={() => copyTemplatePrompt(template)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--plpg-text-muted)] transition-colors duration-150 hover:text-[var(--plpg-text-primary)]"
                      >
                        {copiedTemplateId === template.id ? (
                          <>
                            <Check className="h-3 w-3 text-[var(--plpg-success)]" strokeWidth={1.75} />
                            <span className="text-[var(--plpg-success)]">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" strokeWidth={1.5} />
                            <span>Copy prompt</span>
                          </>
                        )}
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={isGenerating}
                      onClick={() => launchPreset(template)}
                      className="inline-flex items-center gap-1 rounded-[7px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--plpg-text-primary)] transition-[background-color,border-color,transform] duration-150 hover:border-[var(--plpg-border-strong)] hover:bg-[var(--plpg-bg-hover)] active:scale-[0.98] disabled:opacity-50"
                    >
                      <span>Open studio</span>
                    </button>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </motion.section>

        <motion.div {...revealProps(0.05)}>
          <CustomPathForm
            ref={customFormRef}
            isGenerating={isGenerating}
            serverError={error}
            theme={theme}
            onGenerate={onGenerate}
            onClearError={onClearError}
          />
        </motion.div>

        {/* Quiet 2x2 Feature Grid */}
        <motion.section id="features" className="py-16 sm:py-20" {...revealProps(0)}>
          <div className="grid grid-cols-1 gap-x-12 gap-y-10 sm:grid-cols-2">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.name} className="space-y-2">
                  <div className="flex items-center gap-2.5">
                    <Icon
                      className="h-4 w-4 shrink-0 text-[var(--plpg-accent)]"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    <h2 className="text-[15px] font-medium leading-snug text-[var(--plpg-text-primary)]">
                      {feature.name}
                    </h2>
                  </div>
                  <p className="text-sm font-normal leading-[1.6] text-[var(--plpg-text-secondary)]">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </motion.section>

        {/* Execution Pipeline */}
        <motion.section id="architecture" className="py-12 pb-24" {...revealProps(0)}>
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h2 className="text-xl font-medium tracking-[-0.015em] text-[var(--plpg-text-primary)]">
              Execution pipeline
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--plpg-text-muted)]">
              <span>Controls</span>
              <kbd className="rounded-[5px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-surface)] px-2 py-0.5 font-mono text-[11px] text-[var(--plpg-text-secondary)]">
                L0-Ln
              </kbd>
              <kbd className="rounded-[5px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-surface)] px-2 py-0.5 font-mono text-[11px] text-[var(--plpg-text-secondary)]">
                Esc
              </kbd>
            </div>
          </div>

          <div className="mt-6 divide-y divide-[var(--plpg-border-subtle)] overflow-hidden rounded-[12px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-surface)]">
            {PIPELINE_STEPS.map((item) => (
              <div
                key={item.step}
                className="grid grid-cols-1 gap-2 px-5 py-4 sm:grid-cols-[56px_140px_1fr] sm:items-baseline"
              >
                <span className="font-mono text-xs text-[var(--plpg-text-muted)] tabular-nums">
                  {item.step}
                </span>
                <span className="text-sm font-medium text-[var(--plpg-text-primary)]">
                  {item.stage}
                </span>
                <span className="text-sm font-normal leading-[1.55] text-[var(--plpg-text-secondary)]">
                  {item.detail}
                </span>
              </div>
            ))}
          </div>
        </motion.section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)]">
        <div className="mx-auto grid max-w-[1040px] grid-cols-1 gap-8 px-6 py-12 sm:grid-cols-3">
          <div>
            <h3 className="text-sm font-medium text-[var(--plpg-text-primary)]">
              Curricula
            </h3>
            <ul className="mt-3 space-y-2 text-sm font-normal text-[var(--plpg-text-secondary)]">
              {CURATED_TEMPLATES.slice(0, 4).map((preset) => (
                <li key={preset.id}>
                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={() => launchPreset(preset)}
                    className="text-left transition-colors duration-150 hover:text-[var(--plpg-text-primary)]"
                  >
                    {preset.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-medium text-[var(--plpg-text-primary)]">
              Workspace
            </h3>
            <ul className="mt-3 space-y-2 text-sm font-normal text-[var(--plpg-text-secondary)]">
              <li>
                <button
                  type="button"
                  onClick={focusBuilder}
                  className="text-left transition-colors duration-150 hover:text-[var(--plpg-text-primary)]"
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
                      className="text-left transition-colors duration-150 hover:text-[var(--plpg-text-primary)] disabled:opacity-50"
                    >
                      Dark studio workspace
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      disabled={isGenerating}
                      onClick={() => enterWorkspaceWithTheme("studio")}
                      className="text-left transition-colors duration-150 hover:text-[var(--plpg-text-primary)] disabled:opacity-50"
                    >
                      Light paper workspace
                    </button>
                  </li>
                </>
              )}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-medium text-[var(--plpg-text-primary)]">
              Privacy
            </h3>
            <p className="mt-3 text-sm font-normal leading-[1.6] text-[var(--plpg-text-secondary)]">
              Paths and quiz progress persist only in browser localStorage.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
