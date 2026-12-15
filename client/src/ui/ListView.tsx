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

export function ListView({
  nodes,
  selectedNodeId,
  theme,
  onSelectNode,
  webglFallbackNotice = false,
}: ListViewProps) {
  const layout = useMemo(() => computeGraphLayout(nodes), [nodes]);
  const isOpenCode = theme === "opencode";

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
    <div
      className={`h-full w-full overflow-y-auto px-4 pb-12 pt-44 min-[1680px]:pt-28 sm:px-8 ${
        isOpenCode ? "bg-[#201d1d] text-[#fdfcfc]" : "bg-[#F4F4F5] text-[#18181B]"
      }`}
    >
      <div className="mx-auto max-w-4xl space-y-6">
        {webglFallbackNotice && (
          <div
            className={`border px-4 py-3 text-xs ${
              isOpenCode
                ? "rounded-[4px] border-[#ff9f0a] bg-[#302c2c] text-[#fdfcfc]"
                : "rounded-xl border-amber-200 bg-amber-50 text-amber-900"
            }`}
          >
            WebGL 3D context is unavailable in this browser environment — showing
            the interactive topological module list instead.
          </div>
        )}

        {layers.map(([layerIndex, layerNodes]) => (
          <section key={layerIndex} className="space-y-2.5">
            <h2
              className={`font-mono text-xs font-medium tabular-nums ${
                isOpenCode ? "text-[#9a9898]" : "text-zinc-500"
              }`}
            >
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
                    className={`group flex flex-col justify-between border p-4 text-left transition-colors duration-150 focus-visible:outline-2 ${
                      isOpenCode
                        ? isSelected
                          ? "rounded-[4px] border-[#007aff] bg-[#302c2c] focus-visible:outline-[#007aff]"
                          : "rounded-[4px] border-[#646262] bg-[#302c2c] hover:border-[#9a9898] focus-visible:outline-[#007aff]"
                        : isSelected
                          ? "rounded-xl border-[#2563EB] bg-white shadow-sm focus-visible:outline-[#2563EB]"
                          : "rounded-xl border-zinc-200 bg-white hover:border-zinc-300 focus-visible:outline-[#2563EB]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`font-mono text-xs tabular-nums ${
                            isOpenCode ? "text-[#9a9898]" : "text-zinc-500"
                          }`}
                        >
                          {node.id}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {node.isRemedial && (
                            <span
                              className={`inline-flex items-center gap-1 border px-1.5 py-0.5 text-[11px] font-medium ${
                                isOpenCode
                                  ? "rounded-[4px] border-[#ff9f0a] bg-[#201d1d] text-[#ff9f0a]"
                                  : "rounded border-amber-200 bg-amber-50 text-[#D97706]"
                              }`}
                            >
                              <GitBranch className="h-3 w-3" strokeWidth={1.5} />
                              Remedial
                            </span>
                          )}
                          <span
                            className={`inline-flex items-center gap-1 border px-1.5 py-0.5 text-[11px] font-medium ${
                              isOpenCode
                                ? node.status === "completed"
                                  ? "rounded-[4px] border-[#30d158] bg-[#201d1d] text-[#30d158]"
                                  : node.status === "available"
                                    ? "rounded-[4px] border-[#007aff] bg-[#201d1d] text-[#fdfcfc]"
                                    : "rounded-[4px] border-[#646262] bg-[#201d1d] text-[#9a9898]"
                                : node.status === "completed"
                                  ? "rounded border-emerald-200 bg-emerald-50 text-[#059669]"
                                  : node.status === "available"
                                    ? "rounded border-blue-200 bg-blue-50 text-[#2563EB]"
                                    : "rounded border-zinc-200 bg-zinc-100 text-zinc-600"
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

                      <div className="mt-2.5 flex items-start gap-2">
                        <TopicIcon
                          slug={node.iconKey}
                          title={node.title}
                          category={node.category}
                          size={18}
                          surfaceHex={isOpenCode ? "#302c2c" : "#FFFFFF"}
                          className="mt-0.5"
                        />
                        <h3 className="text-sm font-medium leading-snug">
                          {node.title}
                        </h3>
                      </div>
                      <p
                        className={`mt-1 line-clamp-2 text-xs leading-relaxed ${
                          isOpenCode ? "text-[#9a9898]" : "text-zinc-600"
                        }`}
                      >
                        {node.description}
                      </p>
                    </div>

                    <div
                      className={`mt-4 flex items-center justify-between border-t pt-3 font-mono text-[11px] tabular-nums ${
                        isOpenCode
                          ? "border-[rgba(253,252,252,0.14)] text-[#9a9898]"
                          : "border-zinc-100 text-zinc-500"
                      }`}
                    >
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" strokeWidth={1.5} />
                        {node.estimatedHours} hrs
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-medium ${
                          isOpenCode ? "text-[#fdfcfc]" : "font-sans text-[#18181B]"
                        }`}
                      >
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
