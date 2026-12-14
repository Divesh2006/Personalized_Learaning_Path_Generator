import { AlertCircle, ArrowRight, ShieldCheck, X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import type { GenerateRequest, SkillLevel } from "../types/learningPath.ts";

export interface OnboardingFormProps {
  isGenerating: boolean;
  error: string | null;
  canDismiss: boolean;
  onGenerate: (input: GenerateRequest) => Promise<unknown>;
  onDismiss?: () => void;
  onClearError: () => void;
}

const PRESET_TOPICS: Array<{
  label: string;
  topic: string;
  level: SkillLevel;
  weeklyHours: number;
  goal: string;
}> = [
  {
    label: "Full-Stack Web Dev",
    topic: "Full-Stack Web Dev",
    level: "beginner",
    weeklyHours: 10,
    goal: "Build, validate, and deploy a full-stack TypeScript web application.",
  },
  {
    label: "Machine Learning",
    topic: "Machine Learning",
    level: "intermediate",
    weeklyHours: 8,
    goal: "Design, evaluate, and serve supervised and neural ML models.",
  },
  {
    label: "UI/UX Engineering",
    topic: "UI/UX Engineering",
    level: "beginner",
    weeklyHours: 6,
    goal: "Craft accessible interfaces and design systems with React and CSS.",
  },
];

const LEVELS: Array<{ value: SkillLevel; label: string }> = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

export function OnboardingForm({
  isGenerating,
  error,
  canDismiss,
  onGenerate,
  onDismiss,
  onClearError,
}: OnboardingFormProps) {
  const [topic, setTopic] = useState("");
  const [level, setLevel] = useState<SkillLevel>("beginner");
  const [weeklyHours, setWeeklyHours] = useState(8);
  const [goal, setGoal] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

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
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#F4F4F5]/90 p-4 sm:p-6 overflow-y-auto">
      <section
        aria-labelledby="onboarding-title"
        className="relative w-full max-w-2xl rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 shadow-sm"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1
              id="onboarding-title"
              className="text-2xl font-medium tracking-tight text-[#18181B]"
            >
              Personalized Learning Path Generator
            </h1>
            <p className="mt-1.5 text-sm text-zinc-600 max-w-xl">
              Map any technical subject into a prerequisite-ordered 3D skill
              graph with checkpoint quizzes and adaptive remedial modules.
            </p>
          </div>
          {canDismiss && onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              disabled={isGenerating}
              aria-label="Close new path form"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-50 hover:text-[#18181B] focus-visible:outline-2 focus-visible:outline-[#2563EB] disabled:opacity-50"
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>
          )}
        </div>

        {/* Quick presets for instant live demonstration */}
        <div className="mt-6">
          <span className="block text-xs font-medium text-zinc-500">
            Quick templates
          </span>
          <div className="mt-2 flex flex-wrap gap-2">
            {PRESET_TOPICS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                disabled={isGenerating}
                onClick={() => applyPreset(preset)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#2563EB] ${
                  topic === preset.topic
                    ? "border-[#2563EB] bg-blue-50/70 text-[#2563EB]"
                    : "border-zinc-200 bg-[#F4F4F5] text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor="topic-input"
                className="block text-sm font-medium text-[#18181B]"
              >
                Subject or topic
              </label>
              <span className="font-mono text-xs text-zinc-500 tabular-nums">
                {topic.length}/100
              </span>
            </div>
            <input
              id="topic-input"
              type="text"
              required
              maxLength={100}
              disabled={isGenerating}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Distributed Systems"
              className="mt-1.5 block w-full rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-[#18181B] placeholder:text-zinc-400 focus:border-[#2563EB] focus:outline-none disabled:bg-zinc-50"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <span className="block text-sm font-medium text-[#18181B]">
                Current skill level
              </span>
              <div
                role="radiogroup"
                aria-label="Current skill level"
                className="mt-1.5 grid grid-cols-3 rounded-lg border border-zinc-200 bg-[#F4F4F5] p-1 gap-1"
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
                      className={`rounded-md px-2.5 py-2 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#2563EB] ${
                        selected
                          ? "bg-white text-[#18181B] shadow-xs border border-zinc-200/80"
                          : "text-zinc-600 hover:text-[#18181B]"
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
                  className="block text-sm font-medium text-[#18181B]"
                >
                  Weekly time budget
                </label>
                <span className="font-mono text-xs text-zinc-600 tabular-nums">
                  {weeklyHours} hrs/week
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-3 rounded-lg border border-zinc-200 bg-white px-3.5 py-2">
                <input
                  id="hours-input"
                  type="range"
                  min={1}
                  max={60}
                  step={1}
                  disabled={isGenerating}
                  value={weeklyHours}
                  onChange={(e) => setWeeklyHours(Number(e.target.value))}
                  className="flex-1 accent-[#2563EB]"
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
                  className="w-14 rounded border border-zinc-200 px-2 py-1 text-right font-mono text-xs text-[#18181B] tabular-nums focus:border-[#2563EB] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor="goal-input"
                className="block text-sm font-medium text-[#18181B]"
              >
                Target goal
              </label>
              <span className="font-mono text-xs text-zinc-500 tabular-nums">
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
              className="mt-1.5 block w-full resize-none rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-[#18181B] placeholder:text-zinc-400 focus:border-[#2563EB] focus:outline-none disabled:bg-zinc-50"
            />
          </div>

          {/* Privacy notice required by privacy_and_security_specification.md */}
          <div className="flex items-start gap-2.5 rounded-xl border border-zinc-200 bg-[#F4F4F5] px-3.5 py-3 text-xs text-zinc-600">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <p>
              Topic, skill level, and goal are sent only to generate your
              structured syllabus. Do not enter sensitive, proprietary, or
              personal information.
            </p>
          </div>

          {activeError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-800"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <p>{activeError}</p>
            </div>
          )}

          {isGenerating ? (
            <div className="rounded-xl border border-zinc-200 bg-[#F4F4F5] p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-medium text-[#18181B]">
                <span>Structuring prerequisite DAG and checkpoint quizzes...</span>
                <span className="font-mono text-zinc-500">Generating</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="h-9 rounded-lg border border-zinc-200 bg-white/80" />
                <div className="h-9 rounded-lg border border-zinc-200 bg-white/80" />
                <div className="h-9 rounded-lg border border-zinc-200 bg-white/80" />
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-end gap-3 pt-1">
              {canDismiss && onDismiss && (
                <button
                  type="button"
                  onClick={onDismiss}
                  className="rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-[#2563EB]"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-[#18181B] px-5 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-zinc-800 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[#2563EB]"
              >
                <span>Generate learning path</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
          )}
        </form>
      </section>
    </div>
  );
}
