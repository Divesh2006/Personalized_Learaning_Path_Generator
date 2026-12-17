import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  FileText,
  Loader2,
  Moon,
  ShieldCheck,
  Sun,
  Upload,
  X,
} from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from "react";
import { parseSyllabusFile } from "../api/client.ts";
import { PRESET_TOPICS } from "../data/presets.ts";
import { TopicIcon, resolveIconSlugFromText } from "../icons/index.ts";
import type { UiTheme } from "../scene/themePalette.ts";
import type {
  GenerateRequest,
  ParsedSyllabus,
  SkillLevel,
} from "../types/learningPath.ts";
import {
  SYLLABUS_ACCEPT_ATTRIBUTE,
  compactSyllabusForGenerate,
  deriveFormValuesFromSyllabus,
  validateSyllabusFile,
} from "../utils/syllabusUpload.ts";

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
  const [parsedSyllabus, setParsedSyllabus] = useState<ParsedSyllabus | null>(
    null
  );
  const [isParsingSyllabus, setIsParsingSyllabus] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const isLight = theme === "studio";
  const surfaceHex = isLight ? "#fcfbf9" : "#14171f";
  const inputSurfaceHex = isLight ? "#ffffff" : "#1a1e28";
  const matchedTopicSlug = resolveIconSlugFromText(topic);
  const busy = isGenerating || isParsingSyllabus;

  useEffect(() => {
    if (!canDismiss || !onDismiss) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) {
        onDismiss();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [busy, canDismiss, onDismiss]);

  const applyPreset = (preset: (typeof PRESET_TOPICS)[number]) => {
    setTopic(preset.topic);
    setLevel(preset.level);
    setWeeklyHours(preset.weeklyHours);
    setGoal(preset.goal);
    setParsedSyllabus(null);
    setValidationError(null);
    onClearError();
  };

  const processSyllabusFile = async (file: File) => {
    setValidationError(null);
    onClearError();

    const fileErr = validateSyllabusFile(file);
    if (fileErr) {
      setValidationError(fileErr);
      return;
    }

    setIsParsingSyllabus(true);
    try {
      const parsed = await parseSyllabusFile(file);
      setParsedSyllabus(parsed);
      const derived = deriveFormValuesFromSyllabus(parsed);
      setTopic(derived.topic);
      setGoal(derived.goal);
      if (derived.level) {
        setLevel(derived.level);
      }
    } catch (err: unknown) {
      setValidationError(
        err instanceof Error
          ? err.message
          : "Unable to parse the selected syllabus file."
      );
    } finally {
      setIsParsingSyllabus(false);
    }
  };

  const handleFileInputChange = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    await processSyllabusFile(file);
  };

  const handleDrop = async (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDraggingFile(false);
    if (busy) return;
    const file = event.dataTransfer.files?.[0];
    if (file) {
      await processSyllabusFile(file);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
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
      ...(parsedSyllabus
        ? { syllabusContext: compactSyllabusForGenerate(parsedSyllabus) }
        : {}),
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
              Map any technical subject or uploaded syllabus into a prerequisite-ordered 3D skill graph with checkpoint quizzes.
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
                disabled={busy}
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
                  disabled={busy}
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
          <div
            onDragEnter={(e) => {
              e.preventDefault();
              if (!busy) setIsDraggingFile(true);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              if (!busy) setIsDraggingFile(true);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setIsDraggingFile(false);
              }
            }}
            onDrop={handleDrop}
            className={`rounded-[10px] transition-[border-color,background-color] duration-150 ${
              isDraggingFile
                ? "border border-dashed border-[var(--plpg-accent)] bg-[var(--plpg-accent-soft)] p-3 -m-3"
                : ""
            }`}
          >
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
            <div className="mt-1.5 flex flex-col gap-2.5 sm:flex-row sm:items-stretch">
              <div className="relative flex-1">
                <input
                  id="topic-input"
                  type="text"
                  required
                  maxLength={100}
                  disabled={busy}
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Distributed Systems — or drop a syllabus"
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

              <input
                ref={fileInputRef}
                type="file"
                accept={SYLLABUS_ACCEPT_ATTRIBUTE}
                onChange={handleFileInputChange}
                aria-label="Upload syllabus file"
                className="sr-only"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-[8px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] px-3.5 py-2.5 text-xs font-medium text-[var(--plpg-text-primary)] transition-[background-color,border-color,transform] duration-150 hover:border-[var(--plpg-border-strong)] hover:bg-[var(--plpg-bg-hover)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)] disabled:cursor-not-allowed disabled:opacity-55"
              >
                {isParsingSyllabus ? (
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none text-[var(--plpg-accent)]"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                ) : (
                  <Upload className="h-3.5 w-3.5 text-[var(--plpg-text-secondary)]" strokeWidth={1.5} aria-hidden="true" />
                )}
                <span>
                  {isParsingSyllabus ? "Parsing syllabus..." : "Upload syllabus"}
                </span>
              </button>
            </div>

            {parsedSyllabus && (
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] px-3 py-2 text-xs">
                <div className="flex min-w-0 items-center gap-2">
                  <FileText
                    className="h-3.5 w-3.5 shrink-0 text-[var(--plpg-accent)]"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <span className="truncate font-medium text-[var(--plpg-text-primary)]">
                    {parsedSyllabus.courseTitle}
                  </span>
                  <span className="font-mono text-[11px] text-[var(--plpg-text-muted)] tabular-nums">
                    {parsedSyllabus.units.length} units
                    {parsedSyllabus.exams && parsedSyllabus.exams.length > 0
                      ? ` · ${parsedSyllabus.exams.length} exams`
                      : ""}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setParsedSyllabus(null)}
                  className="text-xs text-[var(--plpg-text-muted)] transition-colors duration-150 hover:text-[var(--plpg-danger)]"
                >
                  Clear syllabus
                </button>
              </div>
            )}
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
                      disabled={busy}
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
                  disabled={busy}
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
                  disabled={busy}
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
              disabled={busy}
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
                disabled={isParsingSyllabus}
                className="inline-flex items-center gap-2 rounded-[8px] bg-[var(--plpg-accent-solid)] px-5 py-2.5 text-sm font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition-[background-color,transform] duration-150 hover:bg-[var(--plpg-accent-hover)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)] disabled:cursor-not-allowed disabled:opacity-45"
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
