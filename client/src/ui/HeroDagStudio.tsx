import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { CURATED_TEMPLATES, type PresetTopicDefinition } from "../data/presets.ts";
import { TopicIcon } from "../icons/index.ts";
import type { LearningNode } from "../types/learningPath.ts";
import {
  canInsertRemedialNode,
  insertRemedialNode,
  markNodeCompletedAndPropagate,
} from "../utils/dagState.ts";
import { computeGraphLayout } from "../utils/layoutEngine.ts";

export interface HeroDagStudioProps {
  activeTemplate: PresetTopicDefinition;
  isGenerating: boolean;
  onSelectTemplate: (template: PresetTopicDefinition) => void;
  onLaunchTemplate: (template: PresetTopicDefinition) => Promise<unknown>;
}

type CameraPoseMode = "isometric" | "top" | "side";
type StudioViewMode = "canvas3d" | "trace";

const SVG_WIDTH = 840;
const SVG_HEIGHT = 380;

const POSE_ANGLES: Record<CameraPoseMode, { yaw: number; pitch: number; label: string }> = {
  isometric: { yaw: -0.46, pitch: 0.36, label: "3/4" },
  top: { yaw: 0, pitch: 1.24, label: "Top" },
  side: { yaw: 0.08, pitch: 0.14, label: "Side" },
};

interface ProjectedPoint {
  x: number;
  y: number;
  depth: number;
  scale: number;
}

function projectPoint3D(
  px: number,
  py: number,
  pz: number,
  center: readonly [number, number, number],
  radius: number,
  yaw: number,
  pitch: number,
): ProjectedPoint {
  const dx = px - center[0];
  const dy = py - center[1];
  const dz = pz - center[2];

  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const x1 = dx * cosY - dz * sinY;
  const z1 = dx * sinY + dz * cosY;

  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const y2 = dy * cosP - z1 * sinP;
  const z2 = dy * sinP + z1 * cosP;

  const focal = Math.max(24, radius * 3.1);
  const perspective = focal / Math.max(8, focal - z2);
  const baseScale =
    Math.min(SVG_WIDTH * 0.4, SVG_HEIGHT * 0.36) / Math.max(4.6, radius);
  const scale = perspective * baseScale;

  return {
    x: SVG_WIDTH / 2 + x1 * scale,
    y: SVG_HEIGHT / 2 + 22 - y2 * scale,
    depth: z2,
    scale,
  };
}

function getNodeVisualSpec(node: LearningNode): {
  topFill: string;
  sideFill: string;
  ringStroke: string;
  badgeFill: string;
  badgeStroke: string;
  label: string;
} {
  if (node.isRemedial) {
    return {
      topFill: "#201d1d",
      sideFill: "#302c2c",
      ringStroke: "#ff9f0a",
      badgeFill: "#302c2c",
      badgeStroke: "#ff9f0a",
      label: "remedial",
    };
  }
  if (node.status === "completed") {
    return {
      topFill: "#30d158",
      sideFill: "#1f8a3a",
      ringStroke: "#30d158",
      badgeFill: "#30d158",
      badgeStroke: "#30d158",
      label: "passed",
    };
  }
  if (node.status === "available") {
    return {
      topFill: "#302c2c",
      sideFill: "#171414",
      ringStroke: "#007aff",
      badgeFill: "#302c2c",
      badgeStroke: "#007aff",
      label: "available",
    };
  }
  return {
    topFill: "#3f3a3a",
    sideFill: "#2a2626",
    ringStroke: "#646262",
    badgeFill: "#201d1d",
    badgeStroke: "#646262",
    label: "locked",
  };
}

export function HeroDagStudio({
  activeTemplate,
  isGenerating,
  onSelectTemplate,
  onLaunchTemplate,
}: HeroDagStudioProps) {
  const [studioMode, setStudioMode] = useState<StudioViewMode>("canvas3d");
  const [poseMode, setPoseMode] = useState<CameraPoseMode>("isometric");
  const [angles, setAngles] = useState<{ yaw: number; pitch: number }>({
    yaw: POSE_ANGLES.isometric.yaw,
    pitch: POSE_ANGLES.isometric.pitch,
  });

  const [simNodes, setSimNodes] = useState<LearningNode[]>(() =>
    activeTemplate.previewNodes.map((n) => ({ ...n, prerequisites: [...n.prerequisites] })),
  );
  const [selectedNodeId, setSelectedNodeId] = useState<string>(
    () =>
      activeTemplate.previewNodes.find((n) => n.status === "available")?.id ??
      activeTemplate.previewNodes[0]?.id ??
      "",
  );
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const dragOriginRef = useRef<{
    x: number;
    y: number;
    yaw: number;
    pitch: number;
  } | null>(null);

  // Sync simulation nodes when active template changes.
  useEffect(() => {
    const nextNodes = activeTemplate.previewNodes.map((node) => ({
      ...node,
      prerequisites: [...node.prerequisites],
    }));
    setSimNodes(nextNodes);
    const firstAvailable =
      nextNodes.find((n) => n.status === "available") ?? nextNodes[0];
    setSelectedNodeId(firstAvailable?.id ?? "");
  }, [activeTemplate]);

  const layout = useMemo(() => computeGraphLayout(simNodes), [simNodes]);

  const selectedNode = useMemo(
    () => simNodes.find((n) => n.id === selectedNodeId) ?? simNodes[0],
    [selectedNodeId, simNodes],
  );

  const hasSimulatedChanges =
    simNodes.length !== activeTemplate.previewNodes.length ||
    simNodes.some(
      (node, index) => node.status !== activeTemplate.previewNodes[index]?.status,
    );

  const switchPose = (mode: CameraPoseMode) => {
    setPoseMode(mode);
    setAngles({
      yaw: POSE_ANGLES[mode].yaw,
      pitch: POSE_ANGLES[mode].pitch,
    });
  };

  const handlePointerDown = (event: PointerEvent<SVGSVGElement>) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest("[data-dag-node='true']")) {
      return;
    }
    dragOriginRef.current = {
      x: event.clientX,
      y: event.clientY,
      yaw: angles.yaw,
      pitch: angles.pitch,
    };
    setIsDragging(true);
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handlePointerMove = (event: PointerEvent<SVGSVGElement>) => {
    if (!dragOriginRef.current) return;
    const dx = event.clientX - dragOriginRef.current.x;
    const dy = event.clientY - dragOriginRef.current.y;
    const nextYaw = dragOriginRef.current.yaw + dx * 0.008;
    const nextPitch = Math.max(
      0.08,
      Math.min(1.32, dragOriginRef.current.pitch + dy * 0.006),
    );
    setAngles({ yaw: nextYaw, pitch: nextPitch });
  };

  const handlePointerUp = (event: PointerEvent<SVGSVGElement>) => {
    if (!dragOriginRef.current) return;
    dragOriginRef.current = null;
    setIsDragging(false);
    event.currentTarget.releasePointerCapture?.(event.pointerId);
  };

  const handleSimulatePass = () => {
    if (!selectedNode || selectedNode.status === "locked") return;
    const nextNodes = markNodeCompletedAndPropagate(simNodes, selectedNode.id);
    setSimNodes(nextNodes);
    const newlyAvailable =
      nextNodes.find(
        (n) => n.status === "available" && n.id !== selectedNode.id,
      ) ?? selectedNode;
    setSelectedNodeId(newlyAvailable.id);
  };

  const handleSimulateRemedial = () => {
    if (!selectedNode || !canInsertRemedialNode(simNodes, selectedNode.id)) {
      return;
    }
    const existingIds = new Set(simNodes.map((n) => n.id));
    let counter = 1;
    let remId = `rem-${selectedNode.id}-${counter}`;
    while (existingIds.has(remId)) {
      counter += 1;
      remId = `rem-${selectedNode.id}-${counter}`;
    }

    const remedialNode: LearningNode = {
      id: remId,
      title: `Review: ${selectedNode.title}`.slice(0, 160),
      description: `Targeted foundation inserted upstream of ${selectedNode.title}.`,
      prerequisites: [...selectedNode.prerequisites],
      estimatedHours: 1.5,
      status: "available",
      isRemedial: true,
      ...(selectedNode.iconKey ? { iconKey: selectedNode.iconKey } : {}),
      category: selectedNode.category,
      resources: [
        {
          title: "Core Reference Guide",
          url: "https://developer.mozilla.org",
          type: "docs",
        },
      ],
      checkpointQuiz: [
        {
          question: `Verify prerequisite foundation before ${selectedNode.title}`,
          options: ["Check core mental model", "Skip prerequisite check"],
          correctIndex: 0,
        },
      ],
    };

    const result = insertRemedialNode(simNodes, selectedNode.id, remedialNode);
    if (result.inserted) {
      setSimNodes(result.nodes);
      setSelectedNodeId(remedialNode.id);
    }
  };

  const handleResetSimulation = () => {
    const reset = activeTemplate.previewNodes.map((n) => ({
      ...n,
      prerequisites: [...n.prerequisites],
    }));
    setSimNodes(reset);
    const firstAvailable = reset.find((n) => n.status === "available") ?? reset[0];
    setSelectedNodeId(firstAvailable?.id ?? "");
  };

  // Projected 3D ground grid lines at y = 0
  const gridLines = useMemo(() => {
    const lines: Array<{ id: string; a: ProjectedPoint; b: ProjectedPoint }> = [];
    const extent = Math.ceil(Math.max(8, layout.bounds.radius * 1.4));
    const step = 4;
    for (let v = -extent; v <= extent; v += step) {
      lines.push({
        id: `gx-${v}`,
        a: projectPoint3D(
          -extent,
          0,
          v,
          layout.bounds.center,
          layout.bounds.radius,
          angles.yaw,
          angles.pitch,
        ),
        b: projectPoint3D(
          extent,
          0,
          v,
          layout.bounds.center,
          layout.bounds.radius,
          angles.yaw,
          angles.pitch,
        ),
      });
      lines.push({
        id: `gz-${v}`,
        a: projectPoint3D(
          v,
          0,
          -extent,
          layout.bounds.center,
          layout.bounds.radius,
          angles.yaw,
          angles.pitch,
        ),
        b: projectPoint3D(
          v,
          0,
          extent,
          layout.bounds.center,
          layout.bounds.radius,
          angles.yaw,
          angles.pitch,
        ),
      });
    }
    return lines;
  }, [angles.pitch, angles.yaw, layout.bounds.center, layout.bounds.radius]);

  // Projected nodes sorted back-to-front (painter's order)
  const projectedNodes = useMemo(() => {
    return simNodes
      .map((node) => {
        const coords = layout.positions[node.id] ?? { x: 0, y: 0.7, z: 0, layer: 0 };
        const projected = projectPoint3D(
          coords.x,
          coords.y,
          coords.z,
          layout.bounds.center,
          layout.bounds.radius,
          angles.yaw,
          angles.pitch,
        );
        return { node, coords, projected };
      })
      .sort((a, b) => a.projected.depth - b.projected.depth);
  }, [angles.pitch, angles.yaw, layout.bounds.center, layout.bounds.radius, layout.positions, simNodes]);

  const projectedById = useMemo(
    () => new Map(projectedNodes.map((item) => [item.node.id, item])),
    [projectedNodes],
  );

  // Tabs show the 3 canonical paths, plus any custom template currently active from the gallery
  const tabTemplates = useMemo(() => {
    const core = CURATED_TEMPLATES.slice(0, 3);
    if (core.some((t) => t.id === activeTemplate.id)) {
      return core;
    }
    return [...core, activeTemplate];
  }, [activeTemplate]);

  const totalHours = simNodes.reduce((sum, n) => sum + n.estimatedHours, 0);

  return (
    <div className="mt-12 rounded-[4px] border border-[#646262] bg-[#302c2c]">
      {/* Window Header: Underline tabs + 3D/Trace toggle + Camera pose selector */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#646262] bg-[#201d1d] px-4 pt-2">
        <div
          role="tablist"
          aria-label="Interactive DAG preview templates"
          className="flex flex-wrap items-center gap-6"
        >
          {tabTemplates.map((template) => {
            const selected = template.id === activeTemplate.id;
            return (
              <button
                key={template.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => onSelectTemplate(template)}
                className={`inline-flex items-center gap-2 pb-2.5 text-sm sm:text-base font-medium leading-none transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#007aff] ${
                  selected
                    ? "border-b-2 border-[#9a9898] text-[#fdfcfc]"
                    : "border-b-2 border-transparent text-[#9a9898] hover:text-[#fdfcfc]"
                }`}
              >
                <TopicIcon
                  slug={template.iconKey}
                  title={template.label}
                  category={template.category}
                  size={14}
                  surfaceHex="#201d1d"
                />
                <span>{template.filename}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 pb-2">
          <div
            role="group"
            aria-label="Preview view mode"
            className="flex items-center rounded-[4px] border border-[#646262] bg-[#201d1d] p-0.5 text-xs"
          >
            <button
              type="button"
              onClick={() => setStudioMode("canvas3d")}
              className={`rounded-[2px] px-2.5 py-1 transition-colors duration-150 ${
                studioMode === "canvas3d"
                  ? "bg-[#302c2c] text-[#fdfcfc]"
                  : "text-[#9a9898] hover:text-[#fdfcfc]"
              }`}
            >
              3D preview
            </button>
            <button
              type="button"
              onClick={() => setStudioMode("trace")}
              className={`rounded-[2px] px-2.5 py-1 transition-colors duration-150 ${
                studioMode === "trace"
                  ? "bg-[#302c2c] text-[#fdfcfc]"
                  : "text-[#9a9898] hover:text-[#fdfcfc]"
              }`}
            >
              Trace
            </button>
          </div>

          {studioMode === "canvas3d" && (
            <div
              role="group"
              aria-label="3D preview camera pose"
              className="hidden sm:flex items-center rounded-[4px] border border-[#646262] bg-[#201d1d] p-0.5 text-xs"
            >
              {(Object.keys(POSE_ANGLES) as CameraPoseMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => switchPose(mode)}
                  className={`rounded-[2px] px-2 py-1 transition-colors duration-150 ${
                    poseMode === mode
                      ? "bg-[#302c2c] text-[#fdfcfc]"
                      : "text-[#9a9898] hover:text-[#fdfcfc]"
                  }`}
                >
                  {POSE_ANGLES[mode].label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Viewport */}
      {studioMode === "canvas3d" ? (
        <div className="relative bg-[#201d1d]">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3 text-xs text-[#9a9898] tabular-nums">
            <span>
              Drag canvas to orbit · Click any node to test checkpoints
            </span>
            <span>
              {simNodes.length} nodes · {layout.maxLayer + 1} layers · {totalHours}h
            </span>
          </div>

          <svg
            viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
            role="img"
            aria-label={`Interactive 3D prerequisite graph preview for ${activeTemplate.topic}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`block w-full select-none touch-none ${
              isDragging ? "cursor-grabbing" : "cursor-grab"
            }`}
            style={{ height: "auto", maxHeight: "380px" }}
          >
            {/* 3D Perspective ground grid */}
            <g aria-hidden="true">
              {gridLines.map((line) => (
                <line
                  key={line.id}
                  x1={line.a.x}
                  y1={line.a.y}
                  x2={line.b.x}
                  y2={line.b.y}
                  stroke="rgba(253, 252, 252, 0.07)"
                  strokeWidth={1}
                />
              ))}
            </g>

            {/* Prerequisite curved Bezier edges */}
            <g aria-hidden="true">
              {simNodes.flatMap((child) => {
                const childEntry = projectedById.get(child.id);
                if (!childEntry) return [];
                return child.prerequisites.map((prereqId) => {
                  const parentEntry = projectedById.get(prereqId);
                  if (!parentEntry) return null;

                  const x1 = parentEntry.projected.x;
                  const y1 = parentEntry.projected.y;
                  const x2 = childEntry.projected.x;
                  const y2 = childEntry.projected.y;
                  const midX = (x1 + x2) / 2;
                  const midY = (y1 + y2) / 2 - 14;

                  let stroke = "rgba(253, 252, 252, 0.2)";
                  if (child.isRemedial) {
                    stroke = "#ff9f0a";
                  } else if (
                    parentEntry.node.status === "completed" &&
                    child.status === "completed"
                  ) {
                    stroke = "#30d158";
                  } else if (
                    parentEntry.node.status === "completed" &&
                    child.status === "available"
                  ) {
                    stroke = "#007aff";
                  }

                  const highlighted =
                    hoveredNodeId === child.id ||
                    hoveredNodeId === prereqId ||
                    selectedNodeId === child.id ||
                    selectedNodeId === prereqId;

                  return (
                    <path
                      key={`${prereqId}->${child.id}`}
                      d={`M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={highlighted ? 2 : 1.35}
                      strokeDasharray={child.status === "locked" ? "4 4" : undefined}
                      opacity={highlighted ? 0.95 : 0.72}
                    />
                  );
                });
              })}
            </g>

            {/* Painter-sorted 3D isometric puck nodes + leader pin badges */}
            {projectedNodes.map(({ node, projected }) => {
              const spec = getNodeVisualSpec(node);
              const isSelected = node.id === selectedNode?.id;
              const isHovered = node.id === hoveredNodeId;
              const rx = Math.max(15, Math.min(22, projected.scale * 0.78));
              const ry = rx * (0.42 + Math.sin(angles.pitch) * 0.34);
              const puckHeight = Math.max(6, Math.min(11, 10 * (1 - angles.pitch * 0.55)));
              const leaderHeight = 20;
              const pinY = projected.y - leaderHeight;

              return (
                <g
                  key={node.id}
                  data-dag-node="true"
                  role="button"
                  tabIndex={0}
                  aria-label={`${node.id}: ${node.title} (${spec.label})`}
                  onClick={() => setSelectedNodeId(node.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedNodeId(node.id);
                    }
                  }}
                  onMouseEnter={() => setHoveredNodeId(node.id)}
                  onMouseLeave={() => setHoveredNodeId(null)}
                  className="cursor-pointer focus:outline-none"
                >
                  {/* Selection / accent ring */}
                  {(isSelected || isHovered || node.status === "available" || node.isRemedial) && (
                    <ellipse
                      cx={projected.x}
                      cy={projected.y + 1}
                      rx={rx + (isSelected ? 5 : 3.5)}
                      ry={ry + (isSelected ? 3 : 2)}
                      fill="none"
                      stroke={isSelected ? "#fdfcfc" : spec.ringStroke}
                      strokeWidth={isSelected ? 1.8 : 1.4}
                    />
                  )}

                  {/* Cylinder extruded side wall */}
                  <path
                    d={`M ${(projected.x - rx).toFixed(1)} ${projected.y.toFixed(1)} L ${(projected.x - rx).toFixed(1)} ${(projected.y + puckHeight).toFixed(1)} A ${rx.toFixed(1)} ${ry.toFixed(1)} 0 0 0 ${(projected.x + rx).toFixed(1)} ${(projected.y + puckHeight).toFixed(1)} L ${(projected.x + rx).toFixed(1)} ${projected.y.toFixed(1)} Z`}
                    fill={spec.sideFill}
                    stroke="#646262"
                    strokeWidth={0.8}
                  />

                  {/* Top disc */}
                  <ellipse
                    cx={projected.x}
                    cy={projected.y}
                    rx={rx}
                    ry={ry}
                    fill={spec.topFill}
                    stroke={spec.ringStroke}
                    strokeWidth={1.1}
                  />

                  {/* Leader line */}
                  <line
                    x1={projected.x}
                    y1={projected.y - ry * 0.35}
                    x2={projected.x}
                    y2={pinY}
                    stroke={isSelected ? "#fdfcfc" : spec.ringStroke}
                    strokeWidth={1}
                    opacity={node.status === "locked" ? 0.55 : 0.9}
                  />

                  {/* Pin tag */}
                  <rect
                    x={projected.x - 27}
                    y={pinY - 17}
                    width={54}
                    height={17}
                    rx={4}
                    fill={spec.badgeFill}
                    stroke={isSelected ? "#fdfcfc" : spec.badgeStroke}
                    strokeWidth={1}
                  />
                  <text
                    x={projected.x}
                    y={pinY - 5.5}
                    textAnchor="middle"
                    fill={
                      node.status === "completed" && !node.isRemedial
                        ? "#201d1d"
                        : "#fdfcfc"
                    }
                    fontSize={9.5}
                    fontWeight={node.status === "available" || isSelected ? 700 : 500}
                    style={{ fontFamily: "inherit" }}
                  >
                    {node.id}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      ) : (
        /* Terminal DAG Trace View */
        <div className="bg-[#201d1d] p-4 sm:p-6">
          <div className="text-sm leading-[2] text-[#9a9898]">
            <span className="text-[#fdfcfc]">$</span> plpg inspect --topic{" "}
            <span className="text-[#fdfcfc]">"{activeTemplate.topic}"</span>{" "}
            --weekly-hours {activeTemplate.weeklyHours}
          </div>

          <div className="mt-4 divide-y divide-[rgba(253,252,252,0.12)] rounded-[4px] border border-[#646262] bg-[#302c2c]">
            {simNodes.map((node) => {
              const spec = getNodeVisualSpec(node);
              const layer = layout.positions[node.id]?.layer ?? 0;
              const isSelected = node.id === selectedNode?.id;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedNodeId(node.id)}
                  className={`flex w-full flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-left text-sm leading-[1.5] transition-colors duration-150 ${
                    isSelected ? "bg-[#201d1d]" : "hover:bg-[#201d1d]/60"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="w-8 shrink-0 text-[#9a9898] tabular-nums">
                      L{layer}
                    </span>
                    <span className="w-24 shrink-0 text-[#9a9898] tabular-nums">
                      {node.id}
                    </span>
                    <TopicIcon
                      slug={node.iconKey}
                      title={node.title}
                      category={node.category}
                      size={16}
                      surfaceHex={isSelected ? "#201d1d" : "#302c2c"}
                    />
                    <span className="truncate font-medium text-[#fdfcfc]">
                      {node.title}
                    </span>
                  </div>

                  <div className="flex items-center gap-4 shrink-0 tabular-nums">
                    <span className="hidden md:inline text-[#9a9898]">
                      {node.prerequisites.length > 0
                        ? `<- ${node.prerequisites.join(", ")}`
                        : "root"}
                    </span>
                    <span className="w-12 text-right text-[#9a9898]">
                      {node.estimatedHours}h
                    </span>
                    <span className="inline-flex w-20 items-center gap-1.5 text-sm text-[#fdfcfc]">
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 shrink-0 rounded-[2px]"
                        style={{ backgroundColor: spec.ringStroke }}
                      />
                      <span>{spec.label}</span>
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Selected Node Interactive Simulation Strip */}
      {selectedNode && (
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#646262] bg-[#302c2c] px-4 py-3 text-sm">
          <div className="flex min-w-0 items-center gap-3">
            <TopicIcon
              slug={selectedNode.iconKey}
              title={selectedNode.title}
              category={selectedNode.category}
              size={18}
              surfaceHex="#302c2c"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[#fdfcfc]">
                <span className="font-bold">{selectedNode.id}</span>
                <span className="truncate font-medium">{selectedNode.title}</span>
                <span className="text-xs text-[#9a9898] tabular-nums">
                  {selectedNode.estimatedHours}h ·{" "}
                  {selectedNode.prerequisites.length > 0
                    ? `requires ${selectedNode.prerequisites.join(", ")}`
                    : "entry node"}
                </span>
              </div>
              <p className="truncate text-xs text-[#9a9898]">
                {selectedNode.description}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {selectedNode.status === "available" && (
              <>
                <button
                  type="button"
                  onClick={handleSimulatePass}
                  className="rounded-[4px] border border-[#30d158] bg-[#201d1d] px-3 py-1 text-xs font-medium text-[#fdfcfc] transition-colors duration-150 hover:bg-[#30d158] hover:text-[#201d1d]"
                >
                  Pass quiz
                </button>
                {canInsertRemedialNode(simNodes, selectedNode.id) && (
                  <button
                    type="button"
                    onClick={handleSimulateRemedial}
                    className="rounded-[4px] border border-[#ff9f0a] bg-[#201d1d] px-3 py-1 text-xs font-medium text-[#fdfcfc] transition-colors duration-150 hover:bg-[#ff9f0a] hover:text-[#201d1d]"
                  >
                    Miss quiz (remedial)
                  </button>
                )}
              </>
            )}

            {hasSimulatedChanges && (
              <button
                type="button"
                onClick={handleResetSimulation}
                className="text-xs text-[#9a9898] underline underline-offset-4 hover:text-[#fdfcfc]"
              >
                Reset
              </button>
            )}

            <button
              type="button"
              disabled={isGenerating}
              onClick={() => onLaunchTemplate(activeTemplate)}
              className="text-xs sm:text-sm font-medium text-[#fdfcfc] underline underline-offset-4 transition-colors duration-150 hover:text-[#007aff] disabled:opacity-50"
            >
              Open {activeTemplate.filename} in 3D canvas
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
