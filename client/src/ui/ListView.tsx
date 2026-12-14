import { CheckCircle2, ChevronRight, Clock, GitBranch, Lock } from "lucide-react";
import { useMemo } from "react";
import type { LearningNode } from "../types/learningPath.ts";
import { computeGraphLayout } from "../utils/layoutEngine.ts";

export interface ListViewProps {
  nodes: LearningNode[];
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string) => void;
  webglFallbackNotice?: boolean;
}

export function ListView({
  nodes,
  selectedNodeId,
  onSelectNode,
  webglFallbackNotice = false,
}: ListViewProps) {
  const layout = useMemo(() => computeGraphLayout(nodes), [nodes]);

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
    <div className="h-full w-full overflow-y-auto bg-[#F4F4F5] px-4 pb-12 pt-28 sm:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        {webglFallbackNotice && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            WebGL 3D context is unavailable in this browser environment — showing
            the interactive topological module list instead.
          </div>
        )}

        {layers.map(([layerIndex, layerNodes]) => (
          <section key={layerIndex} className="space-y-2.5">
            <h2 className="font-mono text-xs font-medium text-zinc-500 tabular-nums">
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
                    className={`group flex flex-col justify-between rounded-xl border p-4 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#2563EB] ${
                      isSelected
                        ? "border-[#2563EB] bg-white shadow-sm"
                        : "border-zinc-200 bg-white hover:border-zinc-300"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs text-zinc-500 tabular-nums">
                          {node.id}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {node.isRemedial && (
                            <span className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-[#D97706]">
                              <GitBranch className="h-3 w-3" strokeWidth={1.5} />
                              Remedial
                            </span>
                          )}
                          <span
                            className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] font-medium ${
                              node.status === "completed"
                                ? "border-emerald-200 bg-emerald-50 text-[#059669]"
                                : node.status === "available"
                                  ? "border-blue-200 bg-blue-50 text-[#2563EB]"
                                  : "border-zinc-200 bg-zinc-100 text-zinc-600"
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

                      <h3 className="mt-2 text-sm font-medium text-[#18181B]">
                        {node.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-zinc-600">
                        {node.description}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3 font-mono text-[11px] text-zinc-500 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" strokeWidth={1.5} />
                        {node.estimatedHours} hrs
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#18181B] font-sans text-xs font-medium">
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
          </section>
        ))}
      </div>
    </div>
  );
}
