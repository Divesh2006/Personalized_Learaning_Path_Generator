import { motion, useReducedMotion } from "framer-motion";
import { Loader2, ShieldCheck, Upload } from "lucide-react";
import {
  forwardRef,
  useImperativeHandle,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { PRESET_TOPICS, type PresetTopicDefinition } from "../data/presets.ts";
import { TopicIcon, resolveIconSlugFromText } from "../icons/index.ts";
import type { UiTheme } from "../scene/themePalette.ts";
import type { GenerateRequest, SkillLevel } from "../types/learningPath.ts";

export interface CustomPathFormHandle {
  focusTopicInput: () => void;
  applyPreset: (preset: PresetTopicDefinition) => void;
}

export interface CustomPathFormProps {
  isGenerating: boolean;
  serverError: string | null;
  theme?: UiTheme;
  onGenerate: (input: GenerateRequest) => Promise<unknown>;
  onClearError: () => void;
}

const EASE_CURVE = [0.22, 1, 0.36, 1] as const;

const LEVELS: ReadonlyArray<{ value: SkillLevel; label: string }> = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

const INPUT_CLASSES =
  "block w-full rounded-[8px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-input)] px-3.5 py-2.5 text-sm text-[var(--plpg-text-input)] placeholder:text-[var(--plpg-text-muted)] transition-[border-color,background-color,box-shadow] duration-150 focus:border-[var(--plpg-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--plpg-accent)]/25 disabled:opacity-60";

export const CustomPathForm = forwardRef<
  CustomPathFormHandle,
  CustomPathFormProps
>(function CustomPathForm(
  { isGenerating, serverError, theme = "opencode", onGenerate, onClearError },
  ref,
) {
  const shouldReduceMotion = useReducedMotion();
  const isLight = theme === "studio";
  const inputSurfaceHex = isLight ? "#ffffff" : "#14171f";

  const [topic, setTopic] = useState("Distributed Systems");
  const [goal, setGoal] = useState(
    "Design fault-tolerant services with consensus, replication, and observability.",
  );
  const [weeklyHoursText, setWeeklyHoursText] = useState("8");
  const [level, setLevel] = useState<SkillLevel>("intermediate");

  const [touched, setTouched] = useState({
    topic: false,
    goal: false,
    hours: false,
  });
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const topicInputRef = useRef<HTMLInputElement>(null);
  const levelRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useImperativeHandle(ref, () => ({
    focusTopicInput() {
      const el = topicInputRef.current;
      if (el) {
        el.scrollIntoView({
          behavior: shouldReduceMotion ? "auto" : "smooth",
          block: "center",
        });
        el.focus();
      }
    },
    applyPreset(preset: PresetTopicDefinition) {
      setTopic(preset.topic);
      setLevel(preset.level);
      setWeeklyHoursText(String(preset.weeklyHours));
      setGoal(preset.goal);
      setTouched({ topic: false, goal: false, hours: false });
      setSubmitAttempted(false);
      onClearError();
      const el = topicInputRef.current;
      if (el) {
        el.scrollIntoView({
          behavior: shouldReduceMotion ? "auto" : "smooth",
          block: "center",
        });
        el.focus();
      }
    },
  }));

  const trimmedTopic = topic.trim();
  const trimmedGoal = goal.trim();
  const parsedHours = /^\d+$/.test(weeklyHoursText.trim())
    ? Number.parseInt(weeklyHoursText.trim(), 10)
    : Number.NaN;

  const topicError =
    trimmedTopic.length === 0
      ? "Enter a topic to build your path."
      : trimmedTopic.length > 100
        ? "Topic must be 100 characters or fewer."
        : null;

  const goalError =
    trimmedGoal.length === 0
      ? "Describe your target goal so modules stay focused."
      : trimmedGoal.length > 200
        ? "Goal must be 200 characters or fewer."
        : null;

  const hoursError =
    !Number.isInteger(parsedHours) || parsedHours < 1 || parsedHours > 60
      ? "Enter a whole number between 1 and 60 hrs/week."
      : null;

  const isFormValid = !topicError && !goalError && !hoursError;

  const showTopicError = (touched.topic || submitAttempted) && Boolean(topicError);
  const showGoalError = (touched.goal || submitAttempted) && Boolean(goalError);
  const showHoursError = (touched.hours || submitAttempted) && Boolean(hoursError);

  const matchedTopicSlug = resolveIconSlugFromText(topic);
  const sliderValue = Number.isInteger(parsedHours)
    ? Math.min(60, Math.max(1, parsedHours))
    : 8;

  const handleLevelKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (index + 1) % LEVELS.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (index - 1 + LEVELS.length) % LEVELS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = LEVELS.length - 1;
    }

    if (nextIndex === null) return;
    event.preventDefault();
    setLevel(LEVELS[nextIndex].value);
    levelRefs.current[nextIndex]?.focus();
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitAttempted(true);
    onClearError();

    if (!isFormValid) {
      return;
    }

    await onGenerate({
      topic: trimmedTopic,
      level,
      weeklyHours: parsedHours,
      goal: trimmedGoal,
    });
  };

  return (
    <section
      id="builder"
      aria-labelledby="custom-path-heading"
      className="py-12 sm:py-16"
    >
      <div className="rounded-[14px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-surface)] p-6 sm:p-8 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
        <h2
          id="custom-path-heading"
          className="text-xl font-medium tracking-[-0.015em] text-[var(--plpg-text-primary)]"
        >
          Generate a custom path
        </h2>
        <p className="mt-1.5 text-sm font-normal leading-[1.6] text-[var(--plpg-text-secondary)]">
          Builds a researched path in seconds. Works even if the AI is unavailable.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
          {/* Topic + Secondary "Upload syllabus" slot */}
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor="landing-topic-input"
                className="text-sm font-medium text-[var(--plpg-text-primary)]"
              >
                Topic
              </label>
              <span
                className={`font-mono text-xs tabular-nums ${
                  topic.length > 100
                    ? "text-[var(--plpg-danger)]"
                    : "text-[var(--plpg-text-muted)]"
                }`}
              >
                {topic.length}/100
              </span>
            </div>

            <div className="mt-1.5 flex flex-col gap-3 sm:flex-row sm:items-stretch">
              <div className="relative flex-1">
                <input
                  ref={topicInputRef}
                  id="landing-topic-input"
                  type="text"
                  maxLength={100}
                  disabled={isGenerating}
                  value={topic}
                  onChange={(e) => {
                    setTopic(e.target.value);
                    onClearError();
                  }}
                  onBlur={() => setTouched((prev) => ({ ...prev, topic: true }))}
                  aria-invalid={showTopicError}
                  aria-describedby={showTopicError ? "landing-topic-error" : undefined}
                  placeholder="e.g. Kubernetes, PyTorch, TypeScript"
                  className={`${INPUT_CLASSES} ${
                    showTopicError ? "border-[var(--plpg-danger)]" : ""
                  } ${matchedTopicSlug ? "pr-11" : ""}`}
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

              <span
                className="group relative inline-flex shrink-0"
                title="Coming soon"
              >
                <button
                  type="button"
                  disabled
                  aria-describedby="upload-syllabus-tooltip"
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-[8px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] px-3.5 py-2.5 text-sm font-medium text-[var(--plpg-text-muted)] opacity-70 cursor-not-allowed"
                >
                  <Upload className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  <span>Upload syllabus</span>
                </button>
                <span
                  id="upload-syllabus-tooltip"
                  role="tooltip"
                  className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-[6px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-elevated)] px-2.5 py-1 text-xs text-[var(--plpg-text-primary)] opacity-0 shadow-sm transition-opacity duration-150 group-hover:opacity-100"
                >
                  Coming soon
                </span>
              </span>
            </div>

            {showTopicError && (
              <p
                id="landing-topic-error"
                role="alert"
                className="mt-1.5 text-xs text-[var(--plpg-danger)]"
              >
                {topicError}
              </p>
            )}
          </div>

          {/* Goal */}
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor="landing-goal-input"
                className="text-sm font-medium text-[var(--plpg-text-primary)]"
              >
                Goal
              </label>
              <span
                className={`font-mono text-xs tabular-nums ${
                  goal.length > 200
                    ? "text-[var(--plpg-danger)]"
                    : "text-[var(--plpg-text-muted)]"
                }`}
              >
                {goal.length}/200
              </span>
            </div>
            <textarea
              id="landing-goal-input"
              rows={3}
              maxLength={200}
              disabled={isGenerating}
              value={goal}
              onChange={(e) => {
                setGoal(e.target.value);
                onClearError();
              }}
              onBlur={() => setTouched((prev) => ({ ...prev, goal: true }))}
              aria-invalid={showGoalError}
              aria-describedby={showGoalError ? "landing-goal-error" : undefined}
              placeholder="Describe what you want to build or master by the end of this path"
              className={`mt-1.5 resize-y leading-[1.55] ${INPUT_CLASSES} ${
                showGoalError ? "border-[var(--plpg-danger)]" : ""
              }`}
            />
            {showGoalError && (
              <p
                id="landing-goal-error"
                role="alert"
                className="mt-1.5 text-xs text-[var(--plpg-danger)]"
              >
                {goalError}
              </p>
            )}
          </div>

          {/* Weekly hours & Level */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="landing-hours-input"
                className="block text-sm font-medium text-[var(--plpg-text-primary)]"
              >
                Weekly hours
              </label>
              <div
                className={`mt-1.5 flex items-center gap-3 rounded-[8px] border bg-[var(--plpg-bg-input)] px-3.5 py-2 ${
                  showHoursError
                    ? "border-[var(--plpg-danger)]"
                    : "border-[var(--plpg-border-subtle)]"
                }`}
              >
                <input
                  type="range"
                  min={1}
                  max={60}
                  step={1}
                  disabled={isGenerating}
                  value={sliderValue}
                  aria-label="Weekly hours slider"
                  onChange={(e) => {
                    setWeeklyHoursText(e.target.value);
                    setTouched((prev) => ({ ...prev, hours: true }));
                    onClearError();
                  }}
                  className="plpg-slider flex-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--plpg-accent)]/40"
                />
                <div className="flex shrink-0 items-center gap-1.5">
                  <input
                    id="landing-hours-input"
                    type="number"
                    min={1}
                    max={60}
                    step={1}
                    disabled={isGenerating}
                    value={weeklyHoursText}
                    onChange={(e) => {
                      setWeeklyHoursText(e.target.value);
                      setTouched((prev) => ({ ...prev, hours: true }));
                      onClearError();
                    }}
                    onBlur={() => setTouched((prev) => ({ ...prev, hours: true }))}
                    aria-invalid={showHoursError}
                    aria-describedby={
                      showHoursError ? "landing-hours-error" : undefined
                    }
                    className="w-16 rounded-[6px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-surface)] px-2 py-1 text-right font-mono text-sm text-[var(--plpg-text-primary)] tabular-nums focus:border-[var(--plpg-accent)] focus:outline-none disabled:opacity-60"
                  />
                  <span className="select-none text-xs text-[var(--plpg-text-muted)]">
                    hrs/week
                  </span>
                </div>
              </div>
              {showHoursError && (
                <p
                  id="landing-hours-error"
                  role="alert"
                  className="mt-1.5 text-xs text-[var(--plpg-danger)]"
                >
                  {hoursError}
                </p>
              )}
            </div>

            <div>
              <span
                id="landing-level-label"
                className="block text-sm font-medium text-[var(--plpg-text-primary)]"
              >
                Level
              </span>
              <div
                role="radiogroup"
                aria-labelledby="landing-level-label"
                className="mt-1.5 grid grid-cols-3 gap-1 rounded-[8px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] p-1"
              >
                {LEVELS.map((opt, idx) => {
                  const selected = level === opt.value;
                  return (
                    <button
                      key={opt.value}
                      ref={(el) => {
                        levelRefs.current[idx] = el;
                      }}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      tabIndex={selected ? 0 : -1}
                      disabled={isGenerating}
                      onClick={() => setLevel(opt.value)}
                      onKeyDown={(e) => handleLevelKeyDown(e, idx)}
                      className={`relative rounded-[6px] px-2.5 py-2 text-xs font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--plpg-accent)]/40 ${
                        selected
                          ? "text-[var(--plpg-text-primary)]"
                          : "text-[var(--plpg-text-muted)] hover:text-[var(--plpg-text-secondary)]"
                      }`}
                    >
                      {selected && (
                        <motion.span
                          layoutId="builder-level-pill"
                          transition={
                            shouldReduceMotion
                              ? { duration: 0 }
                              : { duration: 0.22, ease: EASE_CURVE }
                          }
                          className="absolute inset-0 rounded-[6px] bg-[var(--plpg-bg-elevated)] shadow-2xs"
                        />
                      )}
                      <span className="relative z-10">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Presets & Primary Submit */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--plpg-text-muted)]">
              <span>Presets</span>
              {PRESET_TOPICS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  disabled={isGenerating}
                  onClick={() => {
                    setTopic(preset.topic);
                    setLevel(preset.level);
                    setWeeklyHoursText(String(preset.weeklyHours));
                    setGoal(preset.goal);
                    setTouched({ topic: false, goal: false, hours: false });
                    setSubmitAttempted(false);
                    onClearError();
                  }}
                  className="rounded-[6px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] px-2.5 py-1 text-xs font-medium text-[var(--plpg-text-secondary)] transition-[background-color,border-color,color] duration-150 hover:border-[var(--plpg-border-strong)] hover:text-[var(--plpg-text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--plpg-accent)]/40"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={!isFormValid || isGenerating}
              className="inline-flex items-center justify-center gap-2 rounded-[8px] bg-[var(--plpg-accent-solid)] px-5 py-2.5 text-sm font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition-[background-color,transform,opacity] duration-150 hover:bg-[var(--plpg-accent-hover)] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--plpg-accent)]/50 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isGenerating && (
                <Loader2
                  className="h-4 w-4 animate-spin motion-reduce:animate-none"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
              )}
              <span>
                {isGenerating ? "Generating path..." : "Generate learning path"}
              </span>
            </button>
          </div>

          {/* Privacy notice */}
          <p className="flex items-center gap-2 text-xs text-[var(--plpg-text-muted)]">
            <ShieldCheck
              className="h-3.5 w-3.5 shrink-0"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <span>Don&apos;t enter sensitive, proprietary or personal information.</span>
          </p>

          {serverError && (
            <div
              role="alert"
              className="rounded-[8px] border border-[var(--plpg-danger)]/40 bg-[var(--plpg-danger)]/10 px-4 py-3 text-sm text-[var(--plpg-text-primary)]"
            >
              {serverError}
            </div>
          )}
        </form>
      </div>
    </section>
  );
});
