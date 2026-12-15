import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, CheckCircle2, GitBranch, RotateCcw } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { CURATED_TEMPLATES, type PresetTopicDefinition } from "../data/presets.ts";
import { TopicIcon } from "../icons/index.ts";
import type { UiTheme } from "../scene/themePalette.ts";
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
  theme?: UiTheme;
  onSelectTemplate: (template: PresetTopicDefinition) => void;
  onLaunchTemplate: (template: PresetTopicDefinition) => Promise<unknown>;
}

type CameraPoseMode = "isometric" | "top" | "side";
type StudioViewMode = "canvas3d" | "trace";

const SVG_WIDTH = 840;
const SVG_HEIGHT = 380;
const EASE_CURVE = [0.22, 1, 0.36, 1] as const;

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

function getNodeVisualSpec(
  node: LearningNode,
  isLight: boolean,
): {
  topFill: string;
  sideFill: string;
  ringStroke: string;
  badgeFill: string;
  badgeStroke: string;
  badgeText: string;
  label: string;
} {
  if (node.isRemedial) {
    return isLight
      ? {
          topFill: "#ffffff",
          sideFill: "#e6e3dc",
          ringStroke: "#b87b28",
          badgeFill: "#fcfbf9",
          badgeStroke: "#b87b28",
          badgeText: "#8a5a18",
          label: "remedial",
        }
      : {
          topFill: "#1a1e28",
          sideFill: "#11141c",
          ringStroke: "#d49a45",
          badgeFill: "#1a1e28",
          badgeStroke: "#d49a45",
          badgeText: "#eef0f6",
          label: "remedial",
        };
  }
  if (node.status === "completed") {
    return isLight
      ? {
          topFill: "#3aa173",
          sideFill: "#256e4e",
          ringStroke: "#2e8b62",
          badgeFill: "#2e8b62",
          badgeStroke: "#2e8b62",
          badgeText: "#ffffff",
          label: "passed",
        }
      : {
          topFill: "#4bb583",
          sideFill: "#2d7a56",
          ringStroke: "#4bb583",
          badgeFill: "#3a986c",
          badgeStroke: "#4bb583",
          badgeText: "#0e1015",
          label: "passed",
        };
  }
  if (node.status === "available") {
    return isLight
      ? {
          topFill: "#1f232c",
          sideFill: "#14171f",
          ringStroke: "#3b6fd8",
          badgeFill: "#1f232c",
          badgeStroke: "#3b6fd8",
          badgeText: "#ffffff",
          label: "available",
        }
      : {
          topFill: "#1e2433",
          sideFill: "#11141c",
          ringStroke: "#5b8def",
          badgeFill: "#1a1e28",
          badgeStroke: "#5b8def",
          badgeText: "#eef0f6",
          label: "available",
        };
  }
  return isLight
    ? {
        topFill: "#e3e0d8",
        sideFill: "#cbc7bd",
        ringStroke: "#a9a59c",
        badgeFill: "#f6f5f2",
        badgeStroke: "#b5b1a8",
        badgeText: "#525763",
        label: "locked",
      }
    : {
        topFill: "#262b38",
        sideFill: "#181c26",
        ringStroke: "#464f63",
        badgeFill: "#14171f",
        badgeStroke: "#363e50",
        badgeText: "#a0a6b5",
        label: "locked",
      };
}

export function HeroDagStudio({
  activeTemplate,
  isGenerating,
  theme = "opencode",
  onSelectTemplate,
  onLaunchTemplate,
}: HeroDagStudioProps) {
  const shouldReduceMotion = useReducedMotion();
  const isLight = theme === "studio";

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
  const poseAnimRef = useRef<number | null>(null);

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

  useEffect(() => {
    return () => {
      if (poseAnimRef.current !== null) {
        cancelAnimationFrame(poseAnimRef.current);
      }
    };
  }, []);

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
    const target = POSE_ANGLES[mode];
    if (poseAnimRef.current !== null) {
      cancelAnimationFrame(poseAnimRef.current);
      poseAnimRef.current = null;
    }

    if (shouldReduceMotion || typeof requestAnimationFrame === "undefined") {
      setAngles({ yaw: target.yaw, pitch: target.pitch });
      return;
    }

    const startYaw = angles.yaw;
    const startPitch = angles.pitch;
    const startTime = performance.now();
    const duration = 360;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      // Cubic-bezier approximation matching ease-out
      const eased = 1 - Math.pow(1 - t, 3);
      setAngles({
        yaw: startYaw + (target.yaw - startYaw) * eased,
        pitch: startPitch + (target.pitch - startPitch) * eased,
      });
      if (t < 1) {
        poseAnimRef.current = requestAnimationFrame(tick);
      } else {
        poseAnimRef.current = null;
      }
    };

    poseAnimRef.current = requestAnimationFrame(tick);
  };

  const handlePointerDown = (event: PointerEvent<SVGSVGElement>) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest("[data-dag-node='true']")) {
      return;
    }
    if (poseAnimRef.current !== null) {
      cancelAnimationFrame(poseAnimRef.current);
      poseAnimRef.current = null;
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
  const surfaceHex = isLight ? "#fcfbf9" : "#14171f";
  const rowActiveHex = isLight ? "#efede8" : "#1a1e28";

  return (
    <div className="mt-10 overflow-hidden rounded-[14px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-surface)] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
      {/* Window Header: Underline tabs + 3D/Trace toggle + Camera pose selector */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-surface)] px-5 pt-2.5">
        <div
          role="tablist"
          aria-label="Interactive DAG preview templates"
          className="flex flex-wrap items-center gap-5"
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
                className={`relative inline-flex items-center gap-2 pb-3 font-mono text-xs sm:text-[13px] font-medium leading-none transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)] ${
                  selected
                    ? "text-[var(--plpg-text-primary)]"
                    : "text-[var(--plpg-text-muted)] hover:text-[var(--plpg-text-secondary)]"
                }`}
              >
                <TopicIcon
                  slug={template.iconKey}
                  title={template.label}
                  category={template.category}
                  size={14}
                  surfaceHex={surfaceHex}
                />
                <span>{template.filename}</span>
                {selected && (
                  <motion.span
                    layoutId="hero-tab-underline"
                    transition={
                      shouldReduceMotion
                        ? { duration: 0 }
                        : { duration: 0.24, ease: EASE_CURVE }
                    }
                    className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[var(--plpg-accent)]"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pb-2.5">
          <div
            role="group"
            aria-label="Preview view mode"
            className="flex items-center rounded-[8px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] p-0.5 text-xs"
          >
            {(
              [
                { id: "canvas3d", label: "3D preview" },
                { id: "trace", label: "Trace" },
              ] as const
            ).map((mode) => {
              const active = studioMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setStudioMode(mode.id)}
                  className={`relative rounded-[6px] px-2.5 py-1 font-medium transition-colors duration-150 ${
                    active
                      ? "text-[var(--plpg-text-primary)]"
                      : "text-[var(--plpg-text-muted)] hover:text-[var(--plpg-text-secondary)]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="hero-mode-pill"
                      transition={
                        shouldReduceMotion
                          ? { duration: 0 }
                          : { duration: 0.22, ease: EASE_CURVE }
                      }
                      className="absolute inset-0 rounded-[6px] bg-[var(--plpg-bg-elevated)] shadow-2xs"
                    />
                  )}
                  <span className="relative z-10">{mode.label}</span>
                </button>
              );
            })}
          </div>

          {studioMode === "canvas3d" && (
            <div
              role="group"
              aria-label="3D preview camera pose"
              className="hidden sm:flex items-center rounded-[8px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] p-0.5 text-xs"
            >
              {(Object.keys(POSE_ANGLES) as CameraPoseMode[]).map((mode) => {
                const active = poseMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => switchPose(mode)}
                    className={`relative rounded-[6px] px-2.5 py-1 font-medium transition-colors duration-150 ${
                      active
                        ? "text-[var(--plpg-text-primary)]"
                        : "text-[var(--plpg-text-muted)] hover:text-[var(--plpg-text-secondary)]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="hero-pose-pill"
                        transition={
                          shouldReduceMotion
                            ? { duration: 0 }
                            : { duration: 0.22, ease: EASE_CURVE }
                        }
                        className="absolute inset-0 rounded-[6px] bg-[var(--plpg-bg-elevated)] shadow-2xs"
                      />
                    )}
                    <span className="relative z-10">{POSE_ANGLES[mode].label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Viewport */}
      <AnimatePresence mode="wait">
        {studioMode === "canvas3d" ? (
          <motion.div
            key="canvas3d"
            initial={shouldReduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.18, ease: EASE_CURVE }}
            className="relative bg-[var(--plpg-bg-canvas)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-3.5 text-xs text-[var(--plpg-text-muted)] tabular-nums">
              <span>Drag canvas to orbit · Click any node to test checkpoints</span>
              <span className="font-mono">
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
              <defs>
                <radialGradient id="hero-grid-fade" cx="50%" cy="62%" r="52%">
                  <stop offset="0%" stopColor="white" stopOpacity="1" />
                  <stop offset="70%" stopColor="white" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="white" stopOpacity="0" />
                </radialGradient>
                <mask id="hero-grid-mask">
                  <rect width={SVG_WIDTH} height={SVG_HEIGHT} fill="url(#hero-grid-fade)" />
                </mask>
              </defs>

              {/* 3D Perspective ground grid with radial edge fade */}
              <g aria-hidden="true" mask="url(#hero-grid-mask)">
                {gridLines.map((line) => (
                  <line
                    key={line.id}
                    x1={line.a.x}
                    y1={line.a.y}
                    x2={line.b.x}
                    y2={line.b.y}
                    stroke={isLight ? "rgba(24, 26, 32, 0.08)" : "rgba(238, 240, 246, 0.07)"}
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

                    let stroke = isLight
                      ? "rgba(24, 26, 32, 0.16)"
                      : "rgba(238, 240, 246, 0.16)";
                    if (child.isRemedial) {
                      stroke = isLight ? "#b87b28" : "#d49a45";
                    } else if (
                      parentEntry.node.status === "completed" &&
                      child.status === "completed"
                    ) {
                      stroke = isLight ? "#2e8b62" : "#4bb583";
                    } else if (
                      parentEntry.node.status === "completed" &&
                      child.status === "available"
                    ) {
                      stroke = isLight ? "#3b6fd8" : "#5b8def";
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
                        strokeWidth={highlighted ? 1.9 : 1.25}
                        strokeDasharray={child.status === "locked" ? "4 4" : undefined}
                        opacity={highlighted ? 0.95 : 0.7}
                      />
                    );
                  });
                })}
              </g>

              {/* Painter-sorted 3D isometric puck nodes + leader pin badges */}
              {projectedNodes.map(({ node, projected }) => {
                const spec = getNodeVisualSpec(node, isLight);
                const isSelected = node.id === selectedNode?.id;
                const isHovered = node.id === hoveredNodeId;
                const rx = Math.max(15, Math.min(22, projected.scale * 0.78));
                const ry = rx * (0.42 + Math.sin(angles.pitch) * 0.34);
                const puckHeight = Math.max(6, Math.min(11, 10 * (1 - angles.pitch * 0.55)));
                const leaderHeight = 20;
                const pinY = projected.y - leaderHeight;
                const selectionStroke = isLight ? "#181a20" : "#eef0f6";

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
                    {(isSelected ||
                      isHovered ||
                      node.status === "available" ||
                      node.isRemedial) && (
                      <ellipse
                        cx={projected.x}
                        cy={projected.y + 1}
                        rx={rx + (isSelected ? 5 : 3.5)}
                        ry={ry + (isSelected ? 3 : 2)}
                        fill="none"
                        stroke={isSelected ? selectionStroke : spec.ringStroke}
                        strokeWidth={isSelected ? 1.6 : 1.25}
                        opacity={isSelected ? 0.95 : 0.8}
                      />
                    )}

                    {/* Cylinder extruded side wall */}
                    <path
                      d={`M ${(projected.x - rx).toFixed(1)} ${projected.y.toFixed(1)} L ${(projected.x - rx).toFixed(1)} ${(projected.y + puckHeight).toFixed(1)} A ${rx.toFixed(1)} ${ry.toFixed(1)} 0 0 0 ${(projected.x + rx).toFixed(1)} ${(projected.y + puckHeight).toFixed(1)} L ${(projected.x + rx).toFixed(1)} ${projected.y.toFixed(1)} Z`}
                      fill={spec.sideFill}
                      stroke={isLight ? "rgba(24,26,32,0.18)" : "rgba(238,240,246,0.12)"}
                      strokeWidth={0.75}
                    />

                    {/* Top disc */}
                    <ellipse
                      cx={projected.x}
                      cy={projected.y}
                      rx={rx}
                      ry={ry}
                      fill={spec.topFill}
                      stroke={spec.ringStroke}
                      strokeWidth={1}
                    />

                    {/* 1px Leader line */}
                    <line
                      x1={projected.x}
                      y1={projected.y - ry * 0.35}
                      x2={projected.x}
                      y2={pinY}
                      stroke={isSelected ? selectionStroke : spec.ringStroke}
                      strokeWidth={1}
                      opacity={node.status === "locked" ? 0.45 : 0.85}
                    />

                    {/* Pin tag */}
                    <rect
                      x={projected.x - 27}
                      y={pinY - 17}
                      width={54}
                      height={17}
                      rx={5}
                      fill={spec.badgeFill}
                      stroke={isSelected ? selectionStroke : spec.badgeStroke}
                      strokeWidth={1}
                    />
                    <text
                      x={projected.x}
                      y={pinY - 5.5}
                      textAnchor="middle"
                      fill={spec.badgeText}
                      fontSize={9.5}
                      fontWeight={node.status === "available" || isSelected ? 600 : 500}
                      style={{ fontFamily: "var(--plpg-font-mono)" }}
                    >
                      {node.id}
                    </text>
                  </g>
                );
              })}
            </svg>
          </motion.div>
        ) : (
          /* Terminal DAG Trace View */
          <motion.div
            key="trace"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.2, ease: EASE_CURVE }}
            className="bg-[var(--plpg-bg-canvas)] p-5 sm:p-6"
          >
            <div className="font-mono text-xs leading-[2] text-[var(--plpg-text-muted)]">
              <span className="text-[var(--plpg-accent)]">$</span> plpg inspect --topic{" "}
              <span className="text-[var(--plpg-text-primary)]">
                &quot;{activeTemplate.topic}&quot;
              </span>{" "}
              --weekly-hours {activeTemplate.weeklyHours}
            </div>

            <div className="mt-4 divide-y divide-[var(--plpg-border-subtle)] overflow-hidden rounded-[10px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-surface)]">
              {simNodes.map((node) => {
                const spec = getNodeVisualSpec(node, isLight);
                const layer = layout.positions[node.id]?.layer ?? 0;
                const isSelected = node.id === selectedNode?.id;
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => setSelectedNodeId(node.id)}
                    className={`flex w-full flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-left text-sm leading-[1.5] transition-colors duration-150 ${
                      isSelected
                        ? "bg-[var(--plpg-bg-elevated)]"
                        : "hover:bg-[var(--plpg-bg-elevated)]/60"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="w-7 shrink-0 font-mono text-xs text-[var(--plpg-text-muted)] tabular-nums">
                        L{layer}
                      </span>
                      <span className="w-20 shrink-0 font-mono text-xs text-[var(--plpg-text-secondary)] tabular-nums">
                        {node.id}
                      </span>
                      <TopicIcon
                        slug={node.iconKey}
                        title={node.title}
                        category={node.category}
                        size={15}
                        surfaceHex={isSelected ? rowActiveHex : surfaceHex}
                      />
                      <span className="truncate font-medium text-[var(--plpg-text-primary)]">
                        {node.title}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-4 tabular-nums">
                      <span className="hidden md:inline font-mono text-xs text-[var(--plpg-text-muted)]">
                        {node.prerequisites.length > 0
                          ? `<- ${node.prerequisites.join(", ")}`
                          : "root"}
                      </span>
                      <span className="w-10 text-right font-mono text-xs text-[var(--plpg-text-secondary)]">
                        {node.estimatedHours}h
                      </span>
                      <span className="inline-flex w-20 items-center gap-1.5 text-xs text-[var(--plpg-text-secondary)]">
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: spec.ringStroke }}
                        />
                        <span>{spec.label}</span>
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Selected Node Interactive Simulation Strip */}
      {selectedNode && (
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-surface)] px-5 py-3.5 text-sm">
          <div className="flex min-w-0 items-center gap-3">
            <TopicIcon
              slug={selectedNode.iconKey}
              title={selectedNode.title}
              category={selectedNode.category}
              size={18}
              surfaceHex={surfaceHex}
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[var(--plpg-text-primary)]">
                <span className="font-mono text-xs font-medium text-[var(--plpg-accent)]">
                  {selectedNode.id}
                </span>
                <span className="truncate font-medium">{selectedNode.title}</span>
                <span className="font-mono text-xs text-[var(--plpg-text-muted)] tabular-nums">
                  {selectedNode.estimatedHours}h ·{" "}
                  {selectedNode.prerequisites.length > 0
                    ? `requires ${selectedNode.prerequisites.join(", ")}`
                    : "entry node"}
                </span>
              </div>
              <p className="truncate text-xs text-[var(--plpg-text-secondary)]">
                {selectedNode.description}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {selectedNode.status === "available" && (
              <>
                <button
                  type="button"
                  onClick={handleSimulatePass}
                  className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--plpg-success)]/35 bg-[var(--plpg-success)]/10 px-3 py-1.5 text-xs font-medium text-[var(--plpg-success)] transition-[background-color,border-color,transform] duration-150 hover:bg-[var(--plpg-success)]/20 active:scale-[0.98]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Pass quiz</span>
                </button>
                {canInsertRemedialNode(simNodes, selectedNode.id) && (
                  <button
                    type="button"
                    onClick={handleSimulateRemedial}
                    className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--plpg-warning)]/35 bg-[var(--plpg-warning)]/10 px-3 py-1.5 text-xs font-medium text-[var(--plpg-warning)] transition-[background-color,border-color,transform] duration-150 hover:bg-[var(--plpg-warning)]/20 active:scale-[0.98]"
                  >
                    <GitBranch className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>Miss quiz (remedial)</span>
                  </button>
                )}
              </>
            )}

            {hasSimulatedChanges && (
              <button
                type="button"
                onClick={handleResetSimulation}
                className="inline-flex items-center gap-1 rounded-[8px] px-2.5 py-1.5 text-xs text-[var(--plpg-text-muted)] transition-colors duration-150 hover:text-[var(--plpg-text-primary)]"
              >
                <RotateCcw className="h-3 w-3" strokeWidth={1.5} />
                <span>Reset</span>
              </button>
            )}

            <button
              type="button"
              disabled={isGenerating}
              onClick={() => onLaunchTemplate(activeTemplate)}
              className="inline-flex items-center gap-1 rounded-[8px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--plpg-text-primary)] transition-[background-color,border-color,transform] duration-150 hover:border-[var(--plpg-border-strong)] hover:bg-[var(--plpg-bg-hover)] active:scale-[0.98] disabled:opacity-50"
            >
              <span>Open {activeTemplate.filename}</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[var(--plpg-text-muted)]" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
