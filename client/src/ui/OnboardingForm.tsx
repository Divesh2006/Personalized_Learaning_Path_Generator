import { AlertCircle, ArrowRight, ShieldCheck, X } from "lucide-react";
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
  const [topic, setTopic] = useState("");
  const [level, setLevel] = useState<SkillLevel>("beginner");
  const [weeklyHours, setWeeklyHours] = useState(8);
  const [goal, setGoal] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const isOpenCode = theme === "opencode";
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
    <div
      className={`fixed inset-0 z-30 flex items-center justify-center p-4 sm:p-6 overflow-y-auto ${
        isOpenCode ? "bg-[#201d1d]/95" : "bg-[#F4F4F5]/90"
      }`}
    >
      <section
        aria-labelledby="onboarding-title"
        className={`relative w-full max-w-2xl border p-6 sm:p-8 ${
          isOpenCode
            ? "rounded-[4px] border-[#646262] bg-[#201d1d] text-[#fdfcfc]"
            : "rounded-2xl border-zinc-200 bg-white text-[#18181B] shadow-sm"
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1
              id="onboarding-title"
              className={`tracking-tight ${
                isOpenCode
                  ? "text-2xl sm:text-3xl font-bold leading-snug text-[#fdfcfc]"
                  : "text-2xl font-medium text-[#18181B]"
              }`}
            >
              Personalized Learning Path Generator
            </h1>
            <p
              className={`mt-1.5 text-sm max-w-xl ${
                isOpenCode ? "text-[#9a9898]" : "text-zinc-600"
              }`}
            >
              Map any technical subject into a prerequisite-ordered 3D skill
              graph with checkpoint quizzes and adaptive remedial modules.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label="Theme"
              className={`flex items-center border p-0.5 ${
                isOpenCode
                  ? "rounded-[4px] border-[#646262] bg-[#302c2c]"
                  : "rounded-lg border-zinc-200 bg-[#F4F4F5]"
              }`}
            >
              <button
                type="button"
                onClick={() => onChangeTheme("opencode")}
                className={`px-2 py-1 text-[11px] font-medium transition-colors duration-150 ${
                  isOpenCode
                    ? "rounded-[2px] bg-[#201d1d] text-[#fdfcfc]"
                    : "rounded-md text-zinc-600 hover:text-[#18181B]"
                }`}
              >
                OpenCode
              </button>
              <button
                type="button"
                onClick={() => onChangeTheme("studio")}
                className={`px-2 py-1 text-[11px] font-medium transition-colors duration-150 ${
                  !isOpenCode
                    ? "rounded-md bg-white text-[#18181B] shadow-xs"
                    : "rounded-[2px] text-[#9a9898] hover:text-[#fdfcfc]"
                }`}
              >
                Studio
              </button>
            </div>

            {canDismiss && onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                disabled={isGenerating}
                aria-label="Close new path form"
                className={`inline-flex h-9 w-9 shrink-0 items-center justify-center border focus-visible:outline-2 disabled:opacity-50 ${
                  isOpenCode
                    ? "rounded-[4px] border-[#646262] text-[#9a9898] hover:bg-[#302c2c] hover:text-[#fdfcfc] focus-visible:outline-[#007aff]"
                    : "rounded-lg border-zinc-200 text-zinc-600 hover:bg-zinc-50 hover:text-[#18181B] focus-visible:outline-[#2563EB]"
                }`}
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            )}
          </div>
        </div>

        {/* Quick presets for instant live demonstration */}
        <div className="mt-6">
          <span
            className={`block text-xs font-medium ${
              isOpenCode ? "text-[#9a9898]" : "text-zinc-500"
            }`}
          >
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
                  className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 ${
                    isOpenCode
                      ? active
                        ? "rounded-[4px] border-[#007aff] bg-[#302c2c] text-[#fdfcfc] focus-visible:outline-[#007aff]"
                        : "rounded-[4px] border-[#646262] bg-[#302c2c] text-[#9a9898] hover:text-[#fdfcfc] focus-visible:outline-[#007aff]"
                      : active
                        ? "rounded-lg border-[#2563EB] bg-blue-50/70 text-[#2563EB] focus-visible:outline-[#2563EB]"
                        : "rounded-lg border-zinc-200 bg-[#F4F4F5] text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100 focus-visible:outline-[#2563EB]"
                  }`}
                >
                  <TopicIcon
                    slug={preset.iconKey}
                    title={preset.label}
                    category={preset.category}
                    size={14}
                    surfaceHex={
                      isOpenCode ? "#302c2c" : active ? "#EFF6FF" : "#F4F4F5"
                    }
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
                className={`block text-sm font-medium ${
                  isOpenCode ? "text-[#fdfcfc]" : "text-[#18181B]"
                }`}
              >
                Subject or topic
              </label>
              <span
                className={`font-mono text-xs tabular-nums ${
                  isOpenCode ? "text-[#9a9898]" : "text-zinc-500"
                }`}
              >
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
                className={`block w-full border text-sm focus:outline-none ${
                  matchedTopicSlug ? "pr-11" : ""
                } ${
                  isOpenCode
                    ? "rounded-[6px] border-[rgba(15,0,0,0.12)] bg-[#f8f7f7] px-4 py-3 text-[#201d1d] placeholder:text-[#6e6e73] focus:border-[#007aff] disabled:opacity-70"
                    : "rounded-lg border-zinc-200 bg-white px-3.5 py-2.5 text-[#18181B] placeholder:text-zinc-400 focus:border-[#2563EB] disabled:bg-zinc-50"
                }`}
              />
              {matchedTopicSlug && (
                <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center">
                  <TopicIcon
                    slug={matchedTopicSlug}
                    title={topic}
                    size={18}
                    surfaceHex={isOpenCode ? "#f8f7f7" : "#FFFFFF"}
                  />
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <span
                className={`block text-sm font-medium ${
                  isOpenCode ? "text-[#fdfcfc]" : "text-[#18181B]"
                }`}
              >
                Current skill level
              </span>
              <div
                role="radiogroup"
                aria-label="Current skill level"
                className={`mt-1.5 grid grid-cols-3 border p-1 gap-1 ${
                  isOpenCode
                    ? "rounded-[4px] border-[#646262] bg-[#302c2c]"
                    : "rounded-lg border-zinc-200 bg-[#F4F4F5]"
                }`}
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
                      className={`px-2.5 py-2 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 ${
                        isOpenCode
                          ? selected
                            ? "rounded-[4px] border border-[#007aff] bg-[#201d1d] text-[#fdfcfc] focus-visible:outline-[#007aff]"
                            : "rounded-[4px] text-[#9a9898] hover:text-[#fdfcfc] focus-visible:outline-[#007aff]"
                          : selected
                            ? "rounded-md bg-white text-[#18181B] shadow-xs border border-zinc-200/80 focus-visible:outline-[#2563EB]"
                            : "rounded-md text-zinc-600 hover:text-[#18181B] focus-visible:outline-[#2563EB]"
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
                  className={`block text-sm font-medium ${
                    isOpenCode ? "text-[#fdfcfc]" : "text-[#18181B]"
                  }`}
                >
                  Weekly time budget
                </label>
                <span
                  className={`font-mono text-xs tabular-nums ${
                    isOpenCode ? "text-[#9a9898]" : "text-zinc-600"
                  }`}
                >
                  {weeklyHours} hrs/week
                </span>
              </div>
              <div
                className={`mt-1.5 flex items-center gap-3 border px-3.5 py-2 ${
                  isOpenCode
                    ? "rounded-[6px] border-[rgba(15,0,0,0.12)] bg-[#f8f7f7]"
                    : "rounded-lg border-zinc-200 bg-white"
                }`}
              >
                <input
                  id="hours-input"
                  type="range"
                  min={1}
                  max={60}
                  step={1}
                  disabled={isGenerating}
                  value={weeklyHours}
                  onChange={(e) => setWeeklyHours(Number(e.target.value))}
                  className={`flex-1 ${
                    isOpenCode ? "accent-[#007aff]" : "accent-[#2563EB]"
                  }`}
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
                  className={`w-14 border px-2 py-1 text-right font-mono text-xs tabular-nums focus:outline-none ${
                    isOpenCode
                      ? "rounded-[4px] border-[#646262] bg-white text-[#201d1d] focus:border-[#007aff]"
                      : "rounded border-zinc-200 text-[#18181B] focus:border-[#2563EB]"
                  }`}
                />
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor="goal-input"
                className={`block text-sm font-medium ${
                  isOpenCode ? "text-[#fdfcfc]" : "text-[#18181B]"
                }`}
              >
                Target goal
              </label>
              <span
                className={`font-mono text-xs tabular-nums ${
                  isOpenCode ? "text-[#9a9898]" : "text-zinc-500"
                }`}
              >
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
              className={`mt-1.5 block w-full resize-none border text-sm focus:outline-none ${
                isOpenCode
                  ? "rounded-[6px] border-[rgba(15,0,0,0.12)] bg-[#f8f7f7] px-4 py-3 text-[#201d1d] placeholder:text-[#6e6e73] focus:border-[#007aff] disabled:opacity-70"
                  : "rounded-lg border-zinc-200 bg-white px-3.5 py-2.5 text-[#18181B] placeholder:text-zinc-400 focus:border-[#2563EB] disabled:bg-zinc-50"
              }`}
            />
          </div>

          {/* Privacy notice required by privacy_and_security_specification.md */}
          <div
            className={`flex items-start gap-2.5 border px-3.5 py-3 text-xs ${
              isOpenCode
                ? "rounded-[4px] border-[rgba(253,252,252,0.14)] bg-[#302c2c] text-[#9a9898]"
                : "rounded-xl border-zinc-200 bg-[#F4F4F5] text-zinc-600"
            }`}
          >
            <ShieldCheck
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                isOpenCode ? "text-[#9a9898]" : "text-zinc-500"
              }`}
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
              className={`flex items-start gap-2.5 border px-3.5 py-3 text-xs ${
                isOpenCode
                  ? "rounded-[4px] border-[#ff3b30] bg-[#302c2c] text-[#fdfcfc]"
                  : "rounded-xl border-red-200 bg-red-50 text-red-800"
              }`}
            >
              <AlertCircle
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  isOpenCode ? "text-[#ff3b30]" : "text-red-600"
                }`}
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <p>{activeError}</p>
            </div>
          )}

          {isGenerating ? (
            <div
              className={`border p-4 space-y-3 ${
                isOpenCode
                  ? "rounded-[4px] border-[#646262] bg-[#302c2c]"
                  : "rounded-xl border-zinc-200 bg-[#F4F4F5]"
              }`}
            >
              <div className="flex items-center justify-between text-xs font-medium">
                <span>Structuring prerequisite DAG and checkpoint quizzes...</span>
                <span
                  className={`font-mono ${
                    isOpenCode ? "text-[#9a9898]" : "text-zinc-500"
                  }`}
                >
                  Generating
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div
                  className={`h-9 border ${
                    isOpenCode
                      ? "rounded-[4px] border-[#646262] bg-[#201d1d]"
                      : "rounded-lg border-zinc-200 bg-white/80"
                  }`}
                />
                <div
                  className={`h-9 border ${
                    isOpenCode
                      ? "rounded-[4px] border-[#646262] bg-[#201d1d]"
                      : "rounded-lg border-zinc-200 bg-white/80"
                  }`}
                />
                <div
                  className={`h-9 border ${
                    isOpenCode
                      ? "rounded-[4px] border-[#646262] bg-[#201d1d]"
                      : "rounded-lg border-zinc-200 bg-white/80"
                  }`}
                />
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-end gap-3 pt-1">
              {canDismiss && onDismiss && (
                <button
                  type="button"
                  onClick={onDismiss}
                  className={`border px-4 py-2 text-sm font-medium focus-visible:outline-2 ${
                    isOpenCode
                      ? "rounded-[4px] border-[#646262] bg-[#302c2c] text-[#fdfcfc] hover:bg-[#3a3535] focus-visible:outline-[#007aff]"
                      : "rounded-lg border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 focus-visible:outline-[#2563EB]"
                  }`}
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                className={`inline-flex items-center gap-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 ${
                  isOpenCode
                    ? "rounded-[4px] border border-[#646262] bg-[#201d1d] px-5 py-2 text-[#fdfcfc] hover:bg-[#302c2c] focus-visible:outline-[#007aff]"
                    : "rounded-lg bg-[#18181B] px-5 py-2.5 text-white hover:bg-zinc-800 active:scale-[0.98] focus-visible:outline-[#2563EB]"
                }`}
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
