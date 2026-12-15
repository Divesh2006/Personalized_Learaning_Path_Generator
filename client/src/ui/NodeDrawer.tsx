import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  GitBranch,
  Layers,
  Lock,
  X,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { TopicIcon } from "../icons/index.ts";
import type { UiTheme } from "../scene/themePalette.ts";
import type {
  QuizSubmissionOutcome,
  RecalibrationNotice,
} from "../store/pathStore.ts";
import type { LearningNode } from "../types/learningPath.ts";
import {
  getRequiredQuizCorrectCount,
  sanitizeHttpsUrl,
  sanitizeResourceUrl,
} from "../utils/dagState.ts";

export interface NodeDrawerProps {
  node: LearningNode | null;
  layer: number;
  allNodes: LearningNode[];
  savedAnswers: number[];
  isRecalibrating: boolean;
  recalibrationNotice: RecalibrationNotice | null;
  error: string | null;
  theme: UiTheme;
  onClose: () => void;
  onSelectNode: (nodeId: string) => void;
  onSelectAnswer: (questionIndex: number, optionIndex: number) => void;
  onSubmitQuiz: (
    nodeId: string,
    answers: number[]
  ) => Promise<QuizSubmissionOutcome | null>;
}

function getStatusBadge(status: LearningNode["status"], theme: UiTheme) {
  if (theme === "opencode") {
    if (status === "completed") {
      return {
        label: "Completed",
        className:
          "rounded-[4px] border-[#30d158] bg-[#302c2c] text-[#30d158]",
      };
    }
    if (status === "available") {
      return {
        label: "Available",
        className:
          "rounded-[4px] border-[#007aff] bg-[#302c2c] text-[#fdfcfc]",
      };
    }
    return {
      label: "Locked",
      className:
        "rounded-[4px] border-[#646262] bg-[#302c2c] text-[#9a9898]",
    };
  }

  if (status === "completed") {
    return {
      label: "Completed",
      className: "rounded-md border-emerald-200 bg-emerald-50 text-[#059669]",
    };
  }
  if (status === "available") {
    return {
      label: "Available",
      className: "rounded-md border-blue-200 bg-blue-50 text-[#2563EB]",
    };
  }
  return {
    label: "Locked",
    className: "rounded-md border-zinc-200 bg-zinc-100 text-zinc-600",
  };
}

export function NodeDrawer({
  node,
  layer,
  allNodes,
  savedAnswers,
  isRecalibrating,
  recalibrationNotice,
  error,
  theme,
  onClose,
  onSelectNode,
  onSelectAnswer,
  onSubmitQuiz,
}: NodeDrawerProps) {
  const shouldReduceMotion = useReducedMotion();
  const [lastOutcome, setLastOutcome] = useState<QuizSubmissionOutcome | null>(
    null
  );
  const [showReviewQuiz, setShowReviewQuiz] = useState(false);

  const isOpenCode = theme === "opencode";

  useEffect(() => {
    setLastOutcome(null);
    setShowReviewQuiz(false);
  }, [node?.id]);

  useEffect(() => {
    if (!node) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [node, onClose]);

  const nodeById = new Map(allNodes.map((n) => [n.id, n]));

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!node) return;
    const outcome = await onSubmitQuiz(node.id, savedAnswers);
    if (outcome) {
      setLastOutcome(outcome);
    }
  };

  const allQuestionsAnswered =
    node !== null &&
    node.checkpointQuiz.every(
      (_q, idx) =>
        typeof savedAnswers[idx] === "number" && savedAnswers[idx] >= 0
    );

  const requiredCorrect = node
    ? getRequiredQuizCorrectCount(node.checkpointQuiz.length)
    : 1;

  return (
    <AnimatePresence>
      {node && (
        <motion.aside
          key={node.id}
          aria-label={`Module details: ${node.title}`}
          initial={
            shouldReduceMotion || isOpenCode
              ? { opacity: 0 }
              : { x: "100%", opacity: 0.96 }
          }
          animate={
            shouldReduceMotion || isOpenCode
              ? { opacity: 1 }
              : { x: 0, opacity: 1 }
          }
          exit={
            shouldReduceMotion || isOpenCode
              ? { opacity: 0 }
              : { x: "100%", opacity: 0.96 }
          }
          transition={
            shouldReduceMotion || isOpenCode
              ? { duration: 0.14 }
              : { type: "spring", stiffness: 300, damping: 30 }
          }
          className={`fixed inset-y-0 right-0 z-20 flex w-full max-w-md flex-col border-l ${
            isOpenCode
              ? "border-[#646262] bg-[#201d1d] text-[#fdfcfc]"
              : "border-zinc-200 bg-white text-[#18181B] shadow-xl"
          }`}
        >
          {/* Header */}
          <div
            className={`flex items-start justify-between gap-3 border-b px-6 py-5 ${
              isOpenCode
                ? "border-[rgba(253,252,252,0.14)]"
                : "border-zinc-200"
            }`}
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {(() => {
                  const badge = getStatusBadge(node.status, theme);
                  return (
                    <span
                      className={`inline-flex items-center gap-1.5 border px-2 py-0.5 text-xs font-medium ${badge.className}`}
                    >
                      {node.status === "locked" && (
                        <Lock className="h-3 w-3" strokeWidth={1.5} />
                      )}
                      {node.status === "completed" && (
                        <CheckCircle2 className="h-3 w-3" strokeWidth={1.5} />
                      )}
                      {badge.label}
                    </span>
                  );
                })()}

                {node.isRemedial && (
                  <span
                    className={`inline-flex items-center gap-1 border px-2 py-0.5 text-xs font-medium ${
                      isOpenCode
                        ? "rounded-[4px] border-[#ff9f0a] bg-[#302c2c] text-[#ff9f0a]"
                        : "rounded-md border-amber-200 bg-amber-50 text-[#D97706]"
                    }`}
                  >
                    <GitBranch className="h-3 w-3" strokeWidth={1.5} />
                    Remedial
                  </span>
                )}
              </div>

              <div className="mt-2.5 flex items-start gap-2.5">
                <TopicIcon
                  slug={node.iconKey}
                  title={node.title}
                  category={node.category}
                  size={20}
                  surfaceHex={isOpenCode ? "#201d1d" : "#FFFFFF"}
                  className="mt-0.5"
                />
                <h2
                  className={`text-lg leading-snug ${
                    isOpenCode ? "font-bold text-[#fdfcfc]" : "font-medium text-[#18181B]"
                  }`}
                >
                  {node.title}
                </h2>
              </div>

              <div
                className={`mt-2 flex flex-wrap items-center gap-4 font-mono text-xs tabular-nums ${
                  isOpenCode ? "text-[#9a9898]" : "text-zinc-500"
                }`}
              >
                <span>ID: {node.id}</span>
                <span className="inline-flex items-center gap-1">
                  <Layers className="h-3.5 w-3.5" strokeWidth={1.5} />
                  Layer {layer}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" strokeWidth={1.5} />
                  {node.estimatedHours} hrs
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close module drawer"
              className={`inline-flex h-8 w-8 shrink-0 items-center justify-center border focus-visible:outline-2 ${
                isOpenCode
                  ? "rounded-[4px] border-[#646262] text-[#9a9898] hover:bg-[#302c2c] hover:text-[#fdfcfc] focus-visible:outline-[#007aff]"
                  : "rounded-lg border-zinc-200 text-zinc-500 hover:bg-zinc-50 hover:text-[#18181B] focus-visible:outline-[#2563EB]"
              }`}
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
            {recalibrationNotice && (
              <div
                role="status"
                className={`flex items-start gap-2.5 border px-3.5 py-3 text-xs ${
                  isOpenCode
                    ? "rounded-[4px] border-[#ff9f0a] bg-[#302c2c] text-[#fdfcfc]"
                    : "rounded-xl border-amber-200 bg-amber-50/80 text-amber-950"
                }`}
              >
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  style={{ color: isOpenCode ? "#ff9f0a" : "#D97706" }}
                  strokeWidth={1.5}
                />
                <div>
                  <p className="font-medium">{recalibrationNotice.message}</p>
                  {recalibrationNotice.source && (
                    <p
                      className={`mt-0.5 font-mono text-[11px] ${
                        isOpenCode ? "text-[#9a9898]" : "text-amber-800"
                      }`}
                    >
                      Recalibration source: {recalibrationNotice.source}
                    </p>
                  )}
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className={`border px-3.5 py-3 text-xs ${
                  isOpenCode
                    ? "rounded-[4px] border-[#ff3b30] bg-[#302c2c] text-[#fdfcfc]"
                    : "rounded-xl border-red-200 bg-red-50 text-red-800"
                }`}
              >
                {error}
              </div>
            )}

            <div>
              <h3
                className={`text-xs font-medium ${
                  isOpenCode ? "text-[#9a9898]" : "text-zinc-500"
                }`}
              >
                Overview
              </h3>
              <p
                className={`mt-1.5 text-sm leading-relaxed ${
                  isOpenCode ? "text-[#fdfcfc]/90" : "text-zinc-700"
                }`}
              >
                {node.description}
              </p>
            </div>

            {/* Prerequisites */}
            <div>
              <h3
                className={`text-xs font-medium ${
                  isOpenCode ? "text-[#9a9898]" : "text-zinc-500"
                }`}
              >
                Prerequisites ({node.prerequisites.length})
              </h3>
              {node.prerequisites.length === 0 ? (
                <p
                  className={`mt-1.5 text-xs ${
                    isOpenCode ? "text-[#9a9898]" : "text-zinc-500"
                  }`}
                >
                  Foundational entry module — no prior prerequisites required.
                </p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-2">
                  {node.prerequisites.map((prereqId) => {
                    const prereq = nodeById.get(prereqId);
                    const isDone = prereq?.status === "completed";
                    return (
                      <button
                        key={prereqId}
                        type="button"
                        onClick={() => onSelectNode(prereqId)}
                        className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-xs transition-colors duration-150 focus-visible:outline-2 ${
                          isOpenCode
                            ? isDone
                              ? "rounded-[4px] border-[#30d158] bg-[#302c2c] text-[#30d158] hover:bg-[#3a3535] focus-visible:outline-[#007aff]"
                              : "rounded-[4px] border-[#646262] bg-[#302c2c] text-[#fdfcfc] hover:bg-[#3a3535] focus-visible:outline-[#007aff]"
                            : isDone
                              ? "rounded-lg border-emerald-200 bg-emerald-50 text-[#059669] hover:bg-emerald-100/70 focus-visible:outline-[#2563EB]"
                              : "rounded-lg border-zinc-200 bg-[#F4F4F5] text-zinc-700 hover:bg-zinc-200/70 focus-visible:outline-[#2563EB]"
                        }`}
                      >
                        <span className="font-mono text-[11px]">{prereqId}</span>
                        {prereq && (
                          <span className="max-w-[160px] truncate font-medium">
                            {prereq.title}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Curated Resources */}
            <div>
              <h3
                className={`text-xs font-medium ${
                  isOpenCode ? "text-[#9a9898]" : "text-zinc-500"
                }`}
              >
                Curated resources
              </h3>
              <ul className="mt-2 space-y-2">
                {node.resources.map((resource, index) => {
                  const safeUrl = sanitizeResourceUrl(resource.url);
                  if (!safeUrl) {
                    return (
                      <li
                        key={`${resource.title}-${index}`}
                        className={`border px-3.5 py-2.5 text-xs ${
                          isOpenCode
                            ? "rounded-[4px] border-[#646262] bg-[#302c2c] text-[#9a9898]"
                            : "rounded-xl border-zinc-200 bg-zinc-50 text-zinc-500"
                        }`}
                      >
                        {resource.title} (unsafe URL blocked)
                      </li>
                    );
                  }
                  return (
                    <li key={`${safeUrl}-${index}`}>
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`flex items-center justify-between gap-3 border px-3.5 py-2.5 text-sm transition-colors duration-150 focus-visible:outline-2 ${
                          isOpenCode
                            ? "rounded-[4px] border-[#646262] bg-[#302c2c] text-[#fdfcfc] underline decoration-[#646262] underline-offset-4 hover:border-[#007aff] hover:text-[#007aff] focus-visible:outline-[#007aff]"
                            : "rounded-xl border-zinc-200 bg-[#F4F4F5] text-[#18181B] hover:border-zinc-300 hover:bg-zinc-100 focus-visible:outline-[#2563EB]"
                        }`}
                      >
                        <div className="min-w-0">
                          <span className="block truncate font-medium">
                            {resource.title}
                          </span>
                          <span
                            className={`mt-0.5 block font-mono text-[11px] ${
                              isOpenCode ? "text-[#9a9898]" : "text-zinc-500"
                            }`}
                          >
                            {resource.type}
                          </span>
                        </div>
                        <ExternalLink
                          className={`h-4 w-4 shrink-0 ${
                            isOpenCode ? "text-[#9a9898]" : "text-zinc-500"
                          }`}
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Optional Key Papers Enrichment */}
            {node.papers && node.papers.length > 0 && (
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3
                    className={`text-xs font-medium ${
                      isOpenCode ? "text-[#9a9898]" : "text-zinc-500"
                    }`}
                  >
                    Key papers
                  </h3>
                  <span
                    className={`border px-2 py-0.5 font-mono text-[11px] ${
                      isOpenCode
                        ? "rounded-[4px] border-[#646262] bg-[#302c2c] text-[#9a9898]"
                        : "rounded border-zinc-200 bg-white text-zinc-500"
                    }`}
                  >
                    Semantic Scholar
                  </span>
                </div>
                <ul className="mt-2 space-y-2">
                  {node.papers.map((paper, index) => {
                    const safeUrl = sanitizeHttpsUrl(paper.url);
                    if (!safeUrl) {
                      return null;
                    }
                    return (
                      <li key={`${safeUrl}-${index}`}>
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`flex items-start justify-between gap-3 border px-3.5 py-2.5 text-sm transition-colors duration-150 focus-visible:outline-2 ${
                            isOpenCode
                              ? "rounded-[4px] border-[#646262] bg-[#302c2c] text-[#fdfcfc] hover:border-[#007aff] focus-visible:outline-[#007aff]"
                              : "rounded-xl border-zinc-200 bg-[#F4F4F5] text-[#18181B] hover:border-zinc-300 hover:bg-zinc-100 focus-visible:outline-[#2563EB]"
                          }`}
                        >
                          <div className="min-w-0">
                            <span className="block font-medium leading-snug">
                              {paper.title}
                            </span>
                            <span
                              className={`mt-1 block truncate text-xs ${
                                isOpenCode ? "text-[#9a9898]" : "text-zinc-600"
                              }`}
                            >
                              {paper.authors.join(", ")}
                            </span>
                            <span
                              className={`mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums ${
                                isOpenCode ? "text-[#9a9898]" : "text-zinc-500"
                              }`}
                            >
                              <span>{paper.year}</span>
                              {paper.venue && (
                                <span className="truncate max-w-[160px]">
                                  · {paper.venue}
                                </span>
                              )}
                              {typeof paper.citationCount === "number" && (
                                <span>
                                  · {paper.citationCount.toLocaleString()} citations
                                </span>
                              )}
                            </span>
                          </div>
                          <ExternalLink
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              isOpenCode ? "text-[#9a9898]" : "text-zinc-500"
                            }`}
                            strokeWidth={1.5}
                            aria-hidden="true"
                          />
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {/* Checkpoint Quiz Section */}
            <div
              className={`border-t pt-5 ${
                isOpenCode
                  ? "border-[rgba(253,252,252,0.14)]"
                  : "border-zinc-200"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h3
                  className={`text-sm font-medium ${
                    isOpenCode ? "text-[#fdfcfc]" : "text-[#18181B]"
                  }`}
                >
                  Checkpoint quiz
                </h3>
                <span
                  className={`font-mono text-xs tabular-nums ${
                    isOpenCode ? "text-[#9a9898]" : "text-zinc-500"
                  }`}
                >
                  Pass: {requiredCorrect}/{node.checkpointQuiz.length}
                </span>
              </div>

              {node.status === "locked" && (
                <div
                  className={`mt-3 border p-4 text-xs space-y-2 ${
                    isOpenCode
                      ? "rounded-[4px] border-[#646262] bg-[#302c2c] text-[#9a9898]"
                      : "rounded-xl border-zinc-200 bg-[#F4F4F5] text-zinc-600"
                  }`}
                >
                  <p
                    className={`font-medium ${
                      isOpenCode ? "text-[#fdfcfc]" : "text-[#18181B]"
                    }`}
                  >
                    Module locked until prerequisites are completed
                  </p>
                  <p>
                    Pass the checkpoint quiz on each incomplete prerequisite
                    above to unlock this assessment.
                  </p>
                </div>
              )}

              {node.status === "completed" && !showReviewQuiz && (
                <div
                  className={`mt-3 border p-4 space-y-2 ${
                    isOpenCode
                      ? "rounded-[4px] border-[#30d158] bg-[#302c2c]"
                      : "rounded-xl border-emerald-200 bg-emerald-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 text-xs font-medium"
                      style={{ color: isOpenCode ? "#30d158" : "#059669" }}
                    >
                      <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} />
                      Checkpoint passed
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowReviewQuiz(true)}
                      className={`text-xs font-medium underline underline-offset-2 ${
                        isOpenCode
                          ? "text-[#fdfcfc] hover:text-[#007aff]"
                          : "text-[#059669] hover:text-emerald-800"
                      }`}
                    >
                      Review questions
                    </button>
                  </div>
                  <p
                    className={`text-xs ${
                      isOpenCode ? "text-[#9a9898]" : "text-emerald-900"
                    }`}
                  >
                    Downstream modules depending on this step are now unlocked.
                  </p>
                </div>
              )}

              {(node.status === "available" || showReviewQuiz) && (
                <form onSubmit={handleSubmit} className="mt-4 space-y-5">
                  {node.checkpointQuiz.map((q, qIdx) => (
                    <fieldset key={qIdx} className="space-y-2">
                      <legend
                        className={`text-xs font-medium leading-relaxed ${
                          isOpenCode ? "text-[#fdfcfc]" : "text-[#18181B]"
                        }`}
                      >
                        <span
                          className={`mr-1.5 font-mono ${
                            isOpenCode ? "text-[#9a9898]" : "text-zinc-400"
                          }`}
                        >
                          {qIdx + 1}.
                        </span>
                        {q.question}
                      </legend>
                      <div className="space-y-1.5">
                        {q.options.map((option, optIdx) => {
                          const selected = savedAnswers[qIdx] === optIdx;
                          return (
                            <label
                              key={optIdx}
                              className={`flex min-h-[40px] cursor-pointer items-start gap-2.5 border px-3 py-2 text-xs transition-colors duration-150 ${
                                isOpenCode
                                  ? selected
                                    ? "rounded-[4px] border-[#007aff] bg-[#302c2c] text-[#fdfcfc]"
                                    : "rounded-[4px] border-[#646262] bg-[#201d1d] text-[#9a9898] hover:text-[#fdfcfc]"
                                  : selected
                                    ? "rounded-lg border-[#2563EB] bg-blue-50/70 text-[#18181B]"
                                    : "rounded-lg border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                              }`}
                            >
                              <input
                                type="radio"
                                name={`quiz-${node.id}-q-${qIdx}`}
                                checked={selected}
                                disabled={
                                  isRecalibrating || node.status === "completed"
                                }
                                onChange={() => onSelectAnswer(qIdx, optIdx)}
                                className={`mt-0.5 ${
                                  isOpenCode
                                    ? "accent-[#007aff]"
                                    : "accent-[#2563EB]"
                                }`}
                              />
                              <span className="leading-snug">{option}</span>
                            </label>
                          );
                        })}
                      </div>
                    </fieldset>
                  ))}

                  {lastOutcome && !lastOutcome.completed && (
                    <div
                      role="status"
                      className={`border px-3.5 py-3 text-xs ${
                        isOpenCode
                          ? "rounded-[4px] border-[#ff9f0a] bg-[#302c2c] text-[#fdfcfc]"
                          : "rounded-xl border-amber-200 bg-amber-50 text-amber-950"
                      }`}
                    >
                      Scored {lastOutcome.evaluation.correctCount}/
                      {lastOutcome.evaluation.totalCount} (needed{" "}
                      {lastOutcome.evaluation.requiredCount}).{" "}
                      {lastOutcome.capped
                        ? "Remedial depth cap reached — review the resources above and retry."
                        : "Path recalibrated to reinforce the missed concept."}
                    </div>
                  )}

                  {node.status === "available" && (
                    <button
                      type="submit"
                      disabled={!allQuestionsAnswered || isRecalibrating}
                      className={`w-full text-sm font-medium transition-colors duration-150 focus-visible:outline-2 disabled:cursor-not-allowed ${
                        isOpenCode
                          ? "rounded-[4px] border border-[#646262] bg-[#201d1d] px-5 py-2.5 text-[#fdfcfc] hover:bg-[#302c2c] disabled:opacity-45 focus-visible:outline-[#007aff]"
                          : "rounded-lg bg-[#18181B] px-4 py-2.5 text-white hover:bg-zinc-800 active:scale-[0.98] disabled:bg-zinc-300 disabled:text-zinc-600 focus-visible:outline-[#2563EB]"
                      }`}
                    >
                      {isRecalibrating
                        ? "Recalibrating learning path..."
                        : "Submit checkpoint"}
                    </button>
                  )}
                </form>
              )}
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
