import { motion, useReducedMotion } from "framer-motion";
import { AlertCircle, ArrowRight, Moon, ShieldCheck, Sun, X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { PRESET_TOPICS } from "../data/presets.ts";
import { TopicIcon, resolveIconSlugFromText } from "../icons/index.ts";
import type { UiTheme } from "../scene/themePalette.ts";
import type { GenerateRequest, SkillLevel } from "../types/learningPath.ts";

export interface OnboardingFormProps {
  isGenerating: boolean;
  error: string | null;
  canDismiss: boolean;
  theme: UiTheme;
  onChangeTheme: (theme: UiTheme) => void;
  onGenerate: (input: GenerateRequest) => Promise<unknown>;
  onDismiss?: () => void;
  onClearError: () => void;
}

const EASE_CURVE = [0.22, 1, 0.36, 1] as const;

const LEVELS: Array<{ value: SkillLevel; label: string }> = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

export function OnboardingForm({
  isGenerating,
  error,
  canDismiss,
  theme,
  onChangeTheme,
  onGenerate,
  onDismiss,
  onClearError,
}: OnboardingFormProps) {
  const shouldReduceMotion = useReducedMotion();
  const [topic, setTopic] = useState("");
  const [level, setLevel] = useState<SkillLevel>("beginner");
  const [weeklyHours, setWeeklyHours] = useState(8);
  const [goal, setGoal] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const isLight = theme === "studio";
  const surfaceHex = isLight ? "#fcfbf9" : "#14171f";
  const inputSurfaceHex = isLight ? "#ffffff" : "#1a1e28";
  const matchedTopicSlug = resolveIconSlugFromText(topic);

  useEffect(() => {
    if (!canDismiss || !onDismiss) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isGenerating) {
        onDismiss();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [canDismiss, isGenerating, onDismiss]);

  const applyPreset = (preset: (typeof PRESET_TOPICS)[number]) => {
    setTopic(preset.topic);
    setLevel(preset.level);
    setWeeklyHours(preset.weeklyHours);
    setGoal(preset.goal);
    setValidationError(null);
    onClearError();
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setValidationError(null);
    onClearError();

    const trimmedTopic = topic.trim();
    const trimmedGoal = goal.trim();

    if (!trimmedTopic || trimmedTopic.length > 100) {
      setValidationError("Enter a topic between 1 and 100 characters.");
      return;
    }
    if (!trimmedGoal || trimmedGoal.length > 200) {
      setValidationError("Enter a target goal between 1 and 200 characters.");
      return;
    }
    if (
      !Number.isInteger(weeklyHours) ||
      weeklyHours < 1 ||
      weeklyHours > 60
    ) {
      setValidationError("Weekly hours must be a whole number from 1 to 60.");
      return;
    }

    await onGenerate({
      topic: trimmedTopic,
      level,
      weeklyHours,
      goal: trimmedGoal,
    });
  };

  const activeError = validationError ?? error;

  return (
    <motion.div
      initial={shouldReduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={shouldReduceMotion ? undefined : { opacity: 0 }}
      transition={{ duration: 0.2, ease: EASE_CURVE }}
      className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-[var(--plpg-bg-canvas)]/80 p-4 backdrop-blur-sm sm:p-6"
    >
      <motion.section
        aria-labelledby="onboarding-title"
        initial={shouldReduceMotion ? false : { opacity: 0, y: 10, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.28, ease: EASE_CURVE }}
        className="relative w-full max-w-2xl rounded-[16px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-surface)] p-6 text-[var(--plpg-text-primary)] shadow-[0_20px_50px_rgba(0,0,0,0.22)] sm:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1
              id="onboarding-title"
              className="text-xl sm:text-2xl font-medium tracking-[-0.015em] text-[var(--plpg-text-primary)]"
            >
              Create a new learning path
            </h1>
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-[var(--plpg-text-secondary)]">
              Map any technical subject into a prerequisite-ordered 3D skill graph with checkpoint quizzes and adaptive remedial modules.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div
              role="group"
              aria-label="Theme"
              className="flex items-center rounded-[8px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] p-0.5"
            >
              <button
                type="button"
                onClick={() => onChangeTheme("opencode")}
                aria-label="Dark theme"
                className={`inline-flex items-center gap-1 rounded-[6px] px-2 py-1 text-[11px] font-medium transition-colors duration-150 ${
                  !isLight
                    ? "bg-[var(--plpg-bg-elevated)] text-[var(--plpg-text-primary)] shadow-2xs"
                    : "text-[var(--plpg-text-muted)] hover:text-[var(--plpg-text-secondary)]"
                }`}
              >
                <Moon className="h-3 w-3" strokeWidth={1.5} />
                <span>Dark</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeTheme("studio")}
                aria-label="Light theme"
                className={`inline-flex items-center gap-1 rounded-[6px] px-2 py-1 text-[11px] font-medium transition-colors duration-150 ${
                  isLight
                    ? "bg-[var(--plpg-bg-elevated)] text-[var(--plpg-text-primary)] shadow-2xs"
                    : "text-[var(--plpg-text-muted)] hover:text-[var(--plpg-text-secondary)]"
                }`}
              >
                <Sun className="h-3 w-3" strokeWidth={1.5} />
                <span>Light</span>
              </button>
            </div>

            {canDismiss && onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                disabled={isGenerating}
                aria-label="Close new path form"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border border-[var(--plpg-border-subtle)] text-[var(--plpg-text-muted)] transition-colors duration-150 hover:bg-[var(--plpg-bg-elevated)] hover:text-[var(--plpg-text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)] disabled:opacity-50"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            )}
          </div>
        </div>

        {/* Quick presets */}
        <div className="mt-6">
          <span className="block text-xs font-medium text-[var(--plpg-text-muted)]">
            Quick templates
          </span>
          <div className="mt-2 flex flex-wrap gap-2">
            {PRESET_TOPICS.map((preset) => {
              const active = topic === preset.topic;
              return (
                <button
                  key={preset.label}
                  type="button"
                  disabled={isGenerating}
                  onClick={() => applyPreset(preset)}
                  className={`inline-flex items-center gap-1.5 rounded-[8px] border px-3 py-1.5 text-xs font-medium transition-[background-color,border-color,color] duration-150 focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)] ${
                    active
                      ? "border-[var(--plpg-accent)]/60 bg-[var(--plpg-accent-soft)] text-[var(--plpg-text-primary)]"
                      : "border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] text-[var(--plpg-text-secondary)] hover:border-[var(--plpg-border-strong)] hover:text-[var(--plpg-text-primary)]"
                  }`}
                >
                  <TopicIcon
                    slug={preset.iconKey}
                    title={preset.label}
                    category={preset.category}
                    size={14}
                    surfaceHex={surfaceHex}
                  />
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor="topic-input"
                className="block text-sm font-medium text-[var(--plpg-text-primary)]"
              >
                Subject or topic
              </label>
              <span className="font-mono text-xs text-[var(--plpg-text-muted)] tabular-nums">
                {topic.length}/100
              </span>
            </div>
            <div className="relative mt-1.5">
              <input
                id="topic-input"
                type="text"
                required
                maxLength={100}
                disabled={isGenerating}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Distributed Systems"
                className={`block w-full rounded-[8px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-elevated)] px-3.5 py-2.5 text-sm text-[var(--plpg-text-primary)] placeholder:text-[var(--plpg-text-muted)] transition-[border-color,box-shadow] duration-150 focus:border-[var(--plpg-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--plpg-accent)]/25 disabled:opacity-60 ${
                  matchedTopicSlug ? "pr-11" : ""
                }`}
              />
              {matchedTopicSlug && (
                <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center">
                  <TopicIcon
                    slug={matchedTopicSlug}
                    title={topic}
                    size={18}
                    surfaceHex={inputSurfaceHex}
                  />
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <span className="block text-sm font-medium text-[var(--plpg-text-primary)]">
                Current skill level
              </span>
              <div
                role="radiogroup"
                aria-label="Current skill level"
                className="mt-1.5 grid grid-cols-3 gap-1 rounded-[8px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] p-1"
              >
                {LEVELS.map((option) => {
                  const selected = level === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      disabled={isGenerating}
                      onClick={() => setLevel(option.value)}
                      className={`rounded-[6px] px-2.5 py-2 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)] ${
                        selected
                          ? "bg-[var(--plpg-bg-elevated)] text-[var(--plpg-text-primary)] shadow-2xs"
                          : "text-[var(--plpg-text-muted)] hover:text-[var(--plpg-text-secondary)]"
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor="hours-input"
                  className="block text-sm font-medium text-[var(--plpg-text-primary)]"
                >
                  Weekly time budget
                </label>
                <span className="font-mono text-xs text-[var(--plpg-text-muted)] tabular-nums">
                  {weeklyHours} hrs/week
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-3 rounded-[8px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-elevated)] px-3.5 py-2">
                <input
                  id="hours-input"
                  type="range"
                  min={1}
                  max={60}
                  step={1}
                  disabled={isGenerating}
                  value={weeklyHours}
                  onChange={(e) => setWeeklyHours(Number(e.target.value))}
                  className="plpg-slider flex-1 cursor-pointer"
                />
                <input
                  type="number"
                  aria-label="Weekly hours numeric input"
                  min={1}
                  max={60}
                  step={1}
                  disabled={isGenerating}
                  value={weeklyHours}
                  onChange={(e) => {
                    const next = Math.trunc(Number(e.target.value));
                    if (!Number.isNaN(next)) {
                      setWeeklyHours(Math.min(60, Math.max(1, next)));
                    }
                  }}
                  className="w-14 rounded-[6px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-surface)] px-2 py-1 text-right font-mono text-xs text-[var(--plpg-text-primary)] tabular-nums focus:border-[var(--plpg-accent)] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor="goal-input"
                className="block text-sm font-medium text-[var(--plpg-text-primary)]"
              >
                Target goal
              </label>
              <span className="font-mono text-xs text-[var(--plpg-text-muted)] tabular-nums">
                {goal.length}/200
              </span>
            </div>
            <textarea
              id="goal-input"
              rows={2}
              required
              maxLength={200}
              disabled={isGenerating}
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="Design fault-tolerant services and pass systems interviews"
              className="mt-1.5 block w-full resize-none rounded-[8px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-elevated)] px-3.5 py-2.5 text-sm text-[var(--plpg-text-primary)] placeholder:text-[var(--plpg-text-muted)] transition-[border-color,box-shadow] duration-150 focus:border-[var(--plpg-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--plpg-accent)]/25 disabled:opacity-60"
            />
          </div>

          <div className="flex items-start gap-2.5 rounded-[8px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] px-3.5 py-3 text-xs text-[var(--plpg-text-secondary)]">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--plpg-text-muted)]"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <p>
              Topic, skill level, and goal are sent only to generate your structured syllabus. Do not enter sensitive, proprietary, or personal information.
            </p>
          </div>

          {activeError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-[8px] border border-[var(--plpg-danger)]/40 bg-[var(--plpg-danger)]/10 px-3.5 py-3 text-xs text-[var(--plpg-text-primary)]"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--plpg-danger)]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <p>{activeError}</p>
            </div>
          )}

          {isGenerating ? (
            <div className="space-y-3 rounded-[10px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] p-4">
              <div className="flex items-center justify-between text-xs font-medium text-[var(--plpg-text-primary)]">
                <span>Structuring prerequisite DAG and checkpoint quizzes...</span>
                <span className="font-mono text-[var(--plpg-text-muted)]">
                  Generating
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="h-8 rounded-[6px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-surface)]" />
                <div className="h-8 rounded-[6px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-surface)]" />
                <div className="h-8 rounded-[6px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-surface)]" />
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-end gap-3 pt-1">
              {canDismiss && onDismiss && (
                <button
                  type="button"
                  onClick={onDismiss}
                  className="rounded-[8px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] px-4 py-2 text-sm font-medium text-[var(--plpg-text-secondary)] transition-colors duration-150 hover:border-[var(--plpg-border-strong)] hover:text-[var(--plpg-text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)]"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-[8px] bg-[var(--plpg-accent-solid)] px-5 py-2.5 text-sm font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition-[background-color,transform] duration-150 hover:bg-[var(--plpg-accent-hover)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)]"
              >
                <span>Generate learning path</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
          )}
        </form>
      </motion.section>
    </motion.div>
  );
}
