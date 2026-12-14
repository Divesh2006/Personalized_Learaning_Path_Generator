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
import type {
  QuizSubmissionOutcome,
  RecalibrationNotice,
} from "../store/pathStore.ts";
import type { LearningNode } from "../types/learningPath.ts";
import {
  getRequiredQuizCorrectCount,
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
  onClose: () => void;
  onSelectNode: (nodeId: string) => void;
  onSelectAnswer: (questionIndex: number, optionIndex: number) => void;
  onSubmitQuiz: (
    nodeId: string,
    answers: number[]
  ) => Promise<QuizSubmissionOutcome | null>;
}

const STATUS_BADGE: Record<
  LearningNode["status"],
  { label: string; className: string }
> = {
  locked: {
    label: "Locked",
    className: "border-zinc-200 bg-zinc-100 text-zinc-600",
  },
  available: {
    label: "Available",
    className: "border-blue-200 bg-blue-50 text-[#2563EB]",
  },
  completed: {
    label: "Completed",
    className: "border-emerald-200 bg-emerald-50 text-[#059669]",
  },
};

export function NodeDrawer({
  node,
  layer,
  allNodes,
  savedAnswers,
  isRecalibrating,
  recalibrationNotice,
  error,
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
          initial={shouldReduceMotion ? { opacity: 0 } : { x: "100%", opacity: 0.96 }}
          animate={shouldReduceMotion ? { opacity: 1 } : { x: 0, opacity: 1 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { x: "100%", opacity: 0.96 }}
          transition={
            shouldReduceMotion
              ? { duration: 0.15 }
              : { type: "spring", stiffness: 300, damping: 30 }
          }
          className="fixed inset-y-0 right-0 z-20 flex w-full max-w-md flex-col border-l border-zinc-200 bg-white shadow-xl"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-zinc-200 px-6 py-5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium ${
                    STATUS_BADGE[node.status].className
                  }`}
                >
                  {node.status === "locked" && (
                    <Lock className="h-3 w-3" strokeWidth={1.5} />
                  )}
                  {node.status === "completed" && (
                    <CheckCircle2 className="h-3 w-3" strokeWidth={1.5} />
                  )}
                  {STATUS_BADGE[node.status].label}
                </span>

                {node.isRemedial && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-[#D97706]">
                    <GitBranch className="h-3 w-3" strokeWidth={1.5} />
                    Remedial
                  </span>
                )}
              </div>

              <h2 className="mt-2.5 text-lg font-medium leading-snug text-[#18181B]">
                {node.title}
              </h2>

              <div className="mt-2 flex flex-wrap items-center gap-4 font-mono text-xs text-zinc-500 tabular-nums">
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
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 hover:bg-zinc-50 hover:text-[#18181B] focus-visible:outline-2 focus-visible:outline-[#2563EB]"
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
            {recalibrationNotice && (
              <div
                role="status"
                className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-xs ${
                  recalibrationNotice.capped
                    ? "border-amber-200 bg-amber-50 text-amber-900"
                    : "border-amber-200 bg-amber-50/80 text-amber-950"
                }`}
              >
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]"
                  strokeWidth={1.5}
                />
                <div>
                  <p className="font-medium">{recalibrationNotice.message}</p>
                  {recalibrationNotice.source && (
                    <p className="mt-0.5 font-mono text-[11px] text-amber-800">
                      Recalibration source: {recalibrationNotice.source}
                    </p>
                  )}
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-800"
              >
                {error}
              </div>
            )}

            <div>
              <h3 className="text-xs font-medium text-zinc-500">Overview</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-700">
                {node.description}
              </p>
            </div>

            {/* Prerequisites */}
            <div>
              <h3 className="text-xs font-medium text-zinc-500">
                Prerequisites ({node.prerequisites.length})
              </h3>
              {node.prerequisites.length === 0 ? (
                <p className="mt-1.5 text-xs text-zinc-500">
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
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#2563EB] ${
                          isDone
                            ? "border-emerald-200 bg-emerald-50 text-[#059669] hover:bg-emerald-100/70"
                            : "border-zinc-200 bg-[#F4F4F5] text-zinc-700 hover:bg-zinc-200/70"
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
              <h3 className="text-xs font-medium text-zinc-500">
                Curated resources
              </h3>
              <ul className="mt-2 space-y-2">
                {node.resources.map((resource, index) => {
                  const safeUrl = sanitizeResourceUrl(resource.url);
                  if (!safeUrl) {
                    return (
                      <li
                        key={`${resource.title}-${index}`}
                        className="rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-xs text-zinc-500"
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
                        className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-[#F4F4F5] px-3.5 py-2.5 text-sm text-[#18181B] transition-colors duration-150 hover:border-zinc-300 hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-[#2563EB]"
                      >
                        <div className="min-w-0">
                          <span className="block truncate font-medium">
                            {resource.title}
                          </span>
                          <span className="mt-0.5 block font-mono text-[11px] text-zinc-500">
                            {resource.type}
                          </span>
                        </div>
                        <ExternalLink
                          className="h-4 w-4 shrink-0 text-zinc-500"
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Checkpoint Quiz Section */}
            <div className="border-t border-zinc-200 pt-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-medium text-[#18181B]">
                  Checkpoint quiz
                </h3>
                <span className="font-mono text-xs text-zinc-500 tabular-nums">
                  Pass: {requiredCorrect}/{node.checkpointQuiz.length}
                </span>
              </div>

              {node.status === "locked" && (
                <div className="mt-3 rounded-xl border border-zinc-200 bg-[#F4F4F5] p-4 text-xs text-zinc-600 space-y-2">
                  <p className="font-medium text-[#18181B]">
                    Module locked until prerequisites are completed
                  </p>
                  <p>
                    Pass the checkpoint quiz on each incomplete prerequisite
                    above to unlock this assessment.
                  </p>
                </div>
              )}

              {node.status === "completed" && !showReviewQuiz && (
                <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#059669]">
                      <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} />
                      Checkpoint passed
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowReviewQuiz(true)}
                      className="text-xs font-medium text-[#059669] underline underline-offset-2 hover:text-emerald-800"
                    >
                      Review questions
                    </button>
                  </div>
                  <p className="text-xs text-emerald-900">
                    Downstream modules depending on this step are now unlocked.
                  </p>
                </div>
              )}

              {(node.status === "available" || showReviewQuiz) && (
                <form onSubmit={handleSubmit} className="mt-4 space-y-5">
                  {node.checkpointQuiz.map((q, qIdx) => (
                    <fieldset key={qIdx} className="space-y-2">
                      <legend className="text-xs font-medium leading-relaxed text-[#18181B]">
                        <span className="mr-1.5 font-mono text-zinc-400">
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
                              className={`flex min-h-[40px] cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 text-xs transition-colors duration-150 ${
                                selected
                                  ? "border-[#2563EB] bg-blue-50/70 text-[#18181B]"
                                  : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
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
                                className="mt-0.5 accent-[#2563EB]"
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
                      className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs text-amber-950"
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
                      className="w-full rounded-lg bg-[#18181B] px-4 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-zinc-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-600 focus-visible:outline-2 focus-visible:outline-[#2563EB]"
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
