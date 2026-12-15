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

const EASE_CURVE = [0.22, 1, 0.36, 1] as const;

function getStatusBadge(status: LearningNode["status"]) {
  if (status === "completed") {
    return {
      label: "Completed",
      className:
        "border-[var(--plpg-success)]/35 bg-[var(--plpg-success)]/10 text-[var(--plpg-success)]",
    };
  }
  if (status === "available") {
    return {
      label: "Available",
      className:
        "border-[var(--plpg-accent)]/35 bg-[var(--plpg-accent-soft)] text-[var(--plpg-accent)]",
    };
  }
  return {
    label: "Locked",
    className:
      "border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] text-[var(--plpg-text-muted)]",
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

  const isLight = theme === "studio";
  const surfaceHex = isLight ? "#fcfbf9" : "#14171f";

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
            shouldReduceMotion
              ? { opacity: 0 }
              : { x: "100%", opacity: 0.94 }
          }
          animate={
            shouldReduceMotion
              ? { opacity: 1 }
              : { x: 0, opacity: 1 }
          }
          exit={
            shouldReduceMotion
              ? { opacity: 0 }
              : { x: "100%", opacity: 0.94 }
          }
          transition={
            shouldReduceMotion
              ? { duration: 0.14 }
              : { duration: 0.28, ease: EASE_CURVE }
          }
          className="fixed inset-y-0 right-0 z-20 flex w-full max-w-md flex-col border-l border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-surface)] text-[var(--plpg-text-primary)] shadow-[-16px_0_40px_rgba(0,0,0,0.16)]"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-[var(--plpg-border-subtle)] px-6 py-5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {(() => {
                  const badge = getStatusBadge(node.status);
                  return (
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-xs font-medium ${badge.className}`}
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
                  <span className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--plpg-warning)]/35 bg-[var(--plpg-warning)]/10 px-2 py-0.5 text-xs font-medium text-[var(--plpg-warning)]">
                    <GitBranch className="h-3 w-3" strokeWidth={1.5} />
                    Remedial
                  </span>
                )}
              </div>

              <div className="mt-3 flex items-start gap-2.5">
                <TopicIcon
                  slug={node.iconKey}
                  title={node.title}
                  category={node.category}
                  size={20}
                  surfaceHex={surfaceHex}
                  className="mt-0.5"
                />
                <h2 className="text-lg font-medium leading-snug text-[var(--plpg-text-primary)]">
                  {node.title}
                </h2>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-4 font-mono text-xs text-[var(--plpg-text-muted)] tabular-nums">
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
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border border-[var(--plpg-border-subtle)] text-[var(--plpg-text-muted)] transition-colors duration-150 hover:bg-[var(--plpg-bg-elevated)] hover:text-[var(--plpg-text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)]"
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 space-y-6 overflow-y-auto scroll-smooth px-6 py-5">
            {recalibrationNotice && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-[10px] border border-[var(--plpg-warning)]/35 bg-[var(--plpg-warning)]/10 px-3.5 py-3 text-xs text-[var(--plpg-text-primary)]"
              >
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--plpg-warning)]"
                  strokeWidth={1.5}
                />
                <div>
                  <p className="font-medium">{recalibrationNotice.message}</p>
                  {recalibrationNotice.source && (
                    <p className="mt-0.5 font-mono text-[11px] text-[var(--plpg-text-secondary)]">
                      Recalibration source: {recalibrationNotice.source}
                    </p>
                  )}
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-[10px] border border-[var(--plpg-danger)]/40 bg-[var(--plpg-danger)]/10 px-3.5 py-3 text-xs text-[var(--plpg-text-primary)]"
              >
                {error}
              </div>
            )}

            <div>
              <h3 className="text-xs font-medium text-[var(--plpg-text-muted)]">
                Overview
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--plpg-text-secondary)]">
                {node.description}
              </p>
            </div>

            {/* Prerequisites */}
            <div>
              <h3 className="text-xs font-medium text-[var(--plpg-text-muted)]">
                Prerequisites ({node.prerequisites.length})
              </h3>
              {node.prerequisites.length === 0 ? (
                <p className="mt-1.5 text-xs text-[var(--plpg-text-secondary)]">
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
                        className={`inline-flex items-center gap-1.5 rounded-[8px] border px-2.5 py-1.5 text-xs transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)] ${
                          isDone
                            ? "border-[var(--plpg-success)]/35 bg-[var(--plpg-success)]/10 text-[var(--plpg-success)] hover:bg-[var(--plpg-success)]/15"
                            : "border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] text-[var(--plpg-text-primary)] hover:border-[var(--plpg-border-strong)] hover:bg-[var(--plpg-bg-elevated)]"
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
              <h3 className="text-xs font-medium text-[var(--plpg-text-muted)]">
                Curated resources
              </h3>
              <ul className="mt-2 space-y-2">
                {node.resources.map((resource, index) => {
                  const safeUrl = sanitizeResourceUrl(resource.url);
                  if (!safeUrl) {
                    return (
                      <li
                        key={`${resource.title}-${index}`}
                        className="rounded-[10px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] px-3.5 py-2.5 text-xs text-[var(--plpg-text-muted)]"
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
                        className="flex items-center justify-between gap-3 rounded-[10px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--plpg-text-primary)] transition-[background-color,border-color] duration-150 hover:border-[var(--plpg-border-strong)] hover:bg-[var(--plpg-bg-elevated)] focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)]"
                      >
                        <div className="min-w-0">
                          <span className="block truncate font-medium">
                            {resource.title}
                          </span>
                          <span className="mt-0.5 block font-mono text-[11px] text-[var(--plpg-text-muted)]">
                            {resource.type}
                          </span>
                        </div>
                        <ExternalLink
                          className="h-4 w-4 shrink-0 text-[var(--plpg-text-muted)]"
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
                  <h3 className="text-xs font-medium text-[var(--plpg-text-muted)]">
                    Key papers
                  </h3>
                  <span className="rounded-[5px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] px-2 py-0.5 font-mono text-[11px] text-[var(--plpg-text-muted)]">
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
                          className="flex items-start justify-between gap-3 rounded-[10px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--plpg-text-primary)] transition-[background-color,border-color] duration-150 hover:border-[var(--plpg-border-strong)] hover:bg-[var(--plpg-bg-elevated)] focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)]"
                        >
                          <div className="min-w-0">
                            <span className="block font-medium leading-snug">
                              {paper.title}
                            </span>
                            <span className="mt-1 block truncate text-xs text-[var(--plpg-text-secondary)]">
                              {paper.authors.join(", ")}
                            </span>
                            <span className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px] text-[var(--plpg-text-muted)] tabular-nums">
                              <span>{paper.year}</span>
                              {paper.venue && (
                                <span className="max-w-[160px] truncate">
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
                            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--plpg-text-muted)]"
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
            <div className="border-t border-[var(--plpg-border-subtle)] pt-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-medium text-[var(--plpg-text-primary)]">
                  Checkpoint quiz
                </h3>
                <span className="font-mono text-xs text-[var(--plpg-text-muted)] tabular-nums">
                  Pass: {requiredCorrect}/{node.checkpointQuiz.length}
                </span>
              </div>

              {node.status === "locked" && (
                <div className="mt-3 space-y-2 rounded-[10px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] p-4 text-xs text-[var(--plpg-text-secondary)]">
                  <p className="font-medium text-[var(--plpg-text-primary)]">
                    Module locked until prerequisites are completed
                  </p>
                  <p>
                    Pass the checkpoint quiz on each incomplete prerequisite above to unlock this assessment.
                  </p>
                </div>
              )}

              {node.status === "completed" && !showReviewQuiz && (
                <div className="mt-3 space-y-2 rounded-[10px] border border-[var(--plpg-success)]/35 bg-[var(--plpg-success)]/10 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--plpg-success)]">
                      <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} />
                      Checkpoint passed
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowReviewQuiz(true)}
                      className="text-xs font-medium text-[var(--plpg-text-primary)] transition-colors duration-150 hover:text-[var(--plpg-accent)]"
                    >
                      Review questions
                    </button>
                  </div>
                  <p className="text-xs text-[var(--plpg-text-secondary)]">
                    Downstream modules depending on this step are now unlocked.
                  </p>
                </div>
              )}

              {(node.status === "available" || showReviewQuiz) && (
                <form onSubmit={handleSubmit} className="mt-4 space-y-5">
                  {node.checkpointQuiz.map((q, qIdx) => (
                    <fieldset key={qIdx} className="space-y-2">
                      <legend className="text-xs font-medium leading-relaxed text-[var(--plpg-text-primary)]">
                        <span className="mr-1.5 font-mono text-[var(--plpg-text-muted)]">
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
                              className={`flex min-h-[40px] cursor-pointer items-start gap-2.5 rounded-[8px] border px-3 py-2 text-xs transition-[background-color,border-color,color] duration-150 ${
                                selected
                                  ? "border-[var(--plpg-accent)]/60 bg-[var(--plpg-accent-soft)] text-[var(--plpg-text-primary)]"
                                  : "border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] text-[var(--plpg-text-secondary)] hover:border-[var(--plpg-border-strong)] hover:text-[var(--plpg-text-primary)]"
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
                                className="mt-0.5 accent-[var(--plpg-accent)]"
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
                      className="rounded-[10px] border border-[var(--plpg-warning)]/35 bg-[var(--plpg-warning)]/10 px-3.5 py-3 text-xs text-[var(--plpg-text-primary)]"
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
                      className="w-full rounded-[8px] bg-[var(--plpg-accent-solid)] px-4 py-2.5 text-sm font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition-[background-color,transform,opacity] duration-150 hover:bg-[var(--plpg-accent-hover)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)] disabled:cursor-not-allowed disabled:opacity-45"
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
