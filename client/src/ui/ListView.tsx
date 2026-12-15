import { motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, ChevronRight, Clock, GitBranch, Lock } from "lucide-react";
import { useMemo } from "react";
import { TopicIcon } from "../icons/index.ts";
import type { UiTheme } from "../scene/themePalette.ts";
import type { LearningNode } from "../types/learningPath.ts";
import { computeGraphLayout } from "../utils/layoutEngine.ts";

export interface ListViewProps {
  nodes: LearningNode[];
  selectedNodeId: string | null;
  theme: UiTheme;
  onSelectNode: (nodeId: string) => void;
  webglFallbackNotice?: boolean;
}

const EASE_CURVE = [0.22, 1, 0.36, 1] as const;

export function ListView({
  nodes,
  selectedNodeId,
  theme,
  onSelectNode,
  webglFallbackNotice = false,
}: ListViewProps) {
  const shouldReduceMotion = useReducedMotion();
  const layout = useMemo(() => computeGraphLayout(nodes), [nodes]);
  const isLight = theme === "studio";
  const cardSurfaceHex = isLight ? "#fcfbf9" : "#14171f";

  const layers = useMemo(() => {
    const grouped = new Map<number, LearningNode[]>();
    for (const node of nodes) {
      const layer = layout.positions[node.id]?.layer ?? 0;
      const list = grouped.get(layer) ?? [];
      list.push(node);
      grouped.set(layer, list);
    }

    return Array.from(grouped.entries()).sort(([a], [b]) => a - b);
  }, [layout.positions, nodes]);

  return (
    <div className="h-full w-full overflow-y-auto scroll-smooth bg-[var(--plpg-bg-canvas)] px-4 pb-14 pt-44 text-[var(--plpg-text-primary)] min-[1680px]:pt-28 sm:px-8">
      <div className="mx-auto max-w-4xl space-y-8">
        {webglFallbackNotice && (
          <div className="rounded-[10px] border border-[var(--plpg-warning)]/40 bg-[var(--plpg-warning)]/10 px-4 py-3 text-xs text-[var(--plpg-text-primary)]">
            WebGL 3D context is unavailable in this browser environment — showing the interactive topological module list instead.
          </div>
        )}

        {layers.map(([layerIndex, layerNodes], sectionIdx) => (
          <motion.section
            key={layerIndex}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.32,
              delay: Math.min(sectionIdx * 0.05, 0.25),
              ease: EASE_CURVE,
            }}
            className="space-y-3"
          >
            <h2 className="font-mono text-xs font-medium text-[var(--plpg-text-muted)] tabular-nums">
              Layer {layerIndex} · {layerNodes.length}{" "}
              {layerNodes.length === 1 ? "module" : "modules"}
            </h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {layerNodes.map((node) => {
                const isSelected = node.id === selectedNodeId;
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => onSelectNode(node.id)}
                    className={`group flex flex-col justify-between rounded-[12px] border p-4 text-left transition-[background-color,border-color] duration-150 focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)] ${
                      isSelected
                        ? "border-[var(--plpg-accent)]/60 bg-[var(--plpg-bg-elevated)]"
                        : "border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-surface)] hover:border-[var(--plpg-border-strong)] hover:bg-[var(--plpg-bg-elevated)]/70"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs text-[var(--plpg-text-muted)] tabular-nums">
                          {node.id}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {node.isRemedial && (
                            <span className="inline-flex items-center gap-1 rounded-[5px] border border-[var(--plpg-warning)]/35 bg-[var(--plpg-warning)]/10 px-1.5 py-0.5 text-[11px] font-medium text-[var(--plpg-warning)]">
                              <GitBranch className="h-3 w-3" strokeWidth={1.5} />
                              Remedial
                            </span>
                          )}
                          <span
                            className={`inline-flex items-center gap-1 rounded-[5px] border px-1.5 py-0.5 text-[11px] font-medium ${
                              node.status === "completed"
                                ? "border-[var(--plpg-success)]/35 bg-[var(--plpg-success)]/10 text-[var(--plpg-success)]"
                                : node.status === "available"
                                  ? "border-[var(--plpg-accent)]/35 bg-[var(--plpg-accent-soft)] text-[var(--plpg-accent)]"
                                  : "border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] text-[var(--plpg-text-muted)]"
                            }`}
                          >
                            {node.status === "locked" && (
                              <Lock className="h-3 w-3" strokeWidth={1.5} />
                            )}
                            {node.status === "completed" && (
                              <CheckCircle2
                                className="h-3 w-3"
                                strokeWidth={1.5}
                              />
                            )}
                            {node.status === "completed"
                              ? "Completed"
                              : node.status === "available"
                                ? "Available"
                                : "Locked"}
                          </span>
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-start gap-2.5">
                        <TopicIcon
                          slug={node.iconKey}
                          title={node.title}
                          category={node.category}
                          size={18}
                          surfaceHex={cardSurfaceHex}
                          className="mt-0.5"
                        />
                        <h3 className="text-sm font-medium leading-snug text-[var(--plpg-text-primary)]">
                          {node.title}
                        </h3>
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--plpg-text-secondary)]">
                        {node.description}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[var(--plpg-border-subtle)] pt-3 font-mono text-[11px] text-[var(--plpg-text-muted)] tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" strokeWidth={1.5} />
                        {node.estimatedHours} hrs
                      </span>
                      <span className="inline-flex items-center gap-1 font-sans text-xs font-medium text-[var(--plpg-text-secondary)] transition-colors duration-150 group-hover:text-[var(--plpg-text-primary)]">
                        {node.status === "available"
                          ? "Take checkpoint"
                          : "Inspect"}
                        <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.section>
        ))}
      </div>
    </div>
  );
}
