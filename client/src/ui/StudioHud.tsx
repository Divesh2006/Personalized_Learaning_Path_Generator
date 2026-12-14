import { Box, List, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useState } from "react";
import type { TourView } from "../store/pathStore.ts";
import type { DataSource, LearningPath } from "../types/learningPath.ts";
import { computePathProgress } from "../utils/dagState.ts";

export type WorkspaceViewMode = "3d" | "list";

export interface StudioHudProps {
  activePath: LearningPath;
  savedPaths: LearningPath[];
  dataSource?: DataSource;
  viewMode: WorkspaceViewMode;
  tourView: TourView;
  activeLayerIndex: number;
  maxLayerIndex: number;
  onChangeViewMode: (mode: WorkspaceViewMode) => void;
  onSelectPath: (pathId: string) => void;
  onSelectOverview: () => void;
  onSelectLayer: (layerIndex: number) => void;
  onOpenNewPath: () => void;
  onResetCamera: () => void;
  onClearLocalData: () => void;
}

export function StudioHud({
  activePath,
  savedPaths,
  dataSource,
  viewMode,
  tourView,
  activeLayerIndex,
  maxLayerIndex,
  onChangeViewMode,
  onSelectPath,
  onSelectOverview,
  onSelectLayer,
  onOpenNewPath,
  onResetCamera,
  onClearLocalData,
}: StudioHudProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const progress = computePathProgress(activePath);

  return (
    <>
      {/* Top Studio Bar */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-10 flex flex-wrap items-start justify-between gap-3 p-4">
        {/* Path selector & progress telemetry */}
        <div className="pointer-events-auto flex flex-col gap-2 rounded-xl border border-zinc-200 bg-white/95 px-4 py-3 shadow-xs backdrop-blur-xs max-w-full sm:max-w-lg">
          <div className="flex flex-wrap items-center gap-2.5">
            {savedPaths.length > 1 ? (
              <label className="sr-only" htmlFor="path-switcher">
                Active learning path
              </label>
            ) : null}
            {savedPaths.length > 1 ? (
              <select
                id="path-switcher"
                value={activePath.pathId}
                onChange={(e) => onSelectPath(e.target.value)}
                className="max-w-[230px] rounded-md border border-zinc-200 bg-[#F4F4F5] px-2.5 py-1 text-sm font-medium text-[#18181B] focus:border-[#2563EB] focus:outline-none"
              >
                {savedPaths.map((path) => (
                  <option key={path.pathId} value={path.pathId}>
                    {path.topic}
                  </option>
                ))}
              </select>
            ) : (
              <h1 className="text-sm font-medium text-[#18181B] truncate max-w-[240px]">
                {activePath.topic}
              </h1>
            )}

            <span className="rounded border border-zinc-200 bg-[#F4F4F5] px-2 py-0.5 font-mono text-[11px] text-zinc-600">
              {activePath.level}
            </span>

            {dataSource && (
              <span className="rounded border border-zinc-200 bg-white px-2 py-0.5 font-mono text-[11px] text-zinc-500">
                {dataSource}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div
              className="h-1.5 w-28 overflow-hidden rounded-full bg-zinc-200"
              aria-hidden="true"
            >
              <div
                className="h-full rounded-full bg-[#059669] transition-[width] duration-300"
                style={{ width: `${progress.completionPercent}%` }}
              />
            </div>
            <span className="font-mono text-xs text-zinc-600 tabular-nums">
              {progress.completedNodes}/{progress.totalNodes} done ·{" "}
              {progress.remainingHours}h left
              {progress.estimatedWeeksRemaining > 0
                ? ` · ~${progress.estimatedWeeksRemaining}w`
                : ""}
            </span>
          </div>
        </div>

        {/* Workspace actions */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-xl border border-zinc-200 bg-white/95 p-1.5 shadow-xs backdrop-blur-xs">
          <div
            role="group"
            aria-label="View mode"
            className="flex items-center rounded-lg bg-[#F4F4F5] p-0.5"
          >
            <button
              type="button"
              onClick={() => onChangeViewMode("3d")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#2563EB] ${
                viewMode === "3d"
                  ? "bg-white text-[#18181B] shadow-xs"
                  : "text-zinc-600 hover:text-[#18181B]"
              }`}
            >
              <Box className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>3D Graph</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode("list")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#2563EB] ${
                viewMode === "list"
                  ? "bg-white text-[#18181B] shadow-xs"
                  : "text-zinc-600 hover:text-[#18181B]"
              }`}
            >
              <List className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>List View</span>
            </button>
          </div>

          {viewMode === "3d" && (
            <>
              <div
                role="group"
                aria-label="Camera zoom level"
                className="hidden md:flex items-center gap-0.5 rounded-lg bg-[#F4F4F5] p-0.5"
              >
                <button
                  type="button"
                  onClick={onSelectOverview}
                  className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#2563EB] ${
                    tourView === "overview"
                      ? "bg-white text-[#18181B] shadow-xs"
                      : "text-zinc-600 hover:text-[#18181B]"
                  }`}
                >
                  Overview
                </button>
                {Array.from({ length: maxLayerIndex + 1 }, (_, layerIdx) => (
                  <button
                    key={layerIdx}
                    type="button"
                    onClick={() => onSelectLayer(layerIdx)}
                    className={`rounded-md px-2 py-1.5 font-mono text-[11px] font-medium transition-colors duration-150 tabular-nums focus-visible:outline-2 focus-visible:outline-[#2563EB] ${
                      tourView === "layer" && activeLayerIndex === layerIdx
                        ? "bg-white text-[#18181B] shadow-xs"
                        : "text-zinc-600 hover:text-[#18181B]"
                    }`}
                  >
                    L{layerIdx}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={onResetCamera}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-[#2563EB]"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Reset camera</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onOpenNewPath}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#18181B] px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-[#2563EB]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>New path</span>
          </button>

          {confirmClear ? (
            <div className="flex items-center gap-1.5 pl-1">
              <button
                type="button"
                onClick={() => {
                  setConfirmClear(false);
                  onClearLocalData();
                }}
                className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-red-600"
              >
                Confirm clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              aria-label="Reset / Clear Local Data"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:border-red-200 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-[#2563EB]"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span className="hidden sm:inline">Clear local data</span>
            </button>
          )}
        </div>
      </header>

      {/* Bottom-left Legend (3D View) */}
      {viewMode === "3d" && (
        <div
          aria-label="Node state legend"
          className="pointer-events-auto fixed bottom-4 left-4 z-10 hidden sm:flex items-center gap-4 rounded-xl border border-zinc-200 bg-white/95 px-3.5 py-2 text-xs text-zinc-600 shadow-xs backdrop-blur-xs"
        >
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#D4D4D8] border border-zinc-400" />
            Locked
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#18181B] ring-2 ring-[#2563EB]" />
            Available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#059669]" />
            Completed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-white ring-2 ring-[#D97706]" />
            Remedial
          </span>
        </div>
      )}
    </>
  );
}
