import { Grid, QuadraticBezierLine } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import {
  Component,
  type ErrorInfo,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import * as THREE from "three";
import type { TourView } from "../store/pathStore.ts";
import type { LearningNode } from "../types/learningPath.ts";
import { computeGraphLayout } from "../utils/layoutEngine.ts";
import { CameraRig } from "./CameraRig.tsx";
import { NodeMesh } from "./NodeMesh.tsx";
import {
  BASE_LEADER_HEIGHT_PX,
  getPinLodMode,
  resolvePinLayout,
} from "./pinLayout.ts";
import { getSceneThemePalette, type UiTheme } from "./themePalette.ts";
import {
  BASE_FOG_FAR,
  BASE_FOG_NEAR,
  type CameraPose,
  computeLayerPose,
  computeModulePose,
  computeOverviewPose,
} from "./tourLevels.ts";

export interface GraphCanvasProps {
  activePathId: string;
  nodes: LearningNode[];
  tourView: TourView;
  activeLayerIndex: number;
  selectedNodeId: string | null;
  resetCameraSignal: number;
  theme: UiTheme;
  onSelectNode: (nodeId: string | null) => void;
  fallbackView: ReactNode;
}

interface EdgeSpec {
  id: string;
  start: [number, number, number];
  end: [number, number, number];
  mid: [number, number, number];
  color: string;
  opacity: number;
  lineWidth: number;
}

interface BoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface BoundaryState {
  hasError: boolean;
}

class CanvasErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Graceful fallback handled by state switch to ListView.
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export function GraphCanvas({
  activePathId,
  nodes,
  tourView,
  activeLayerIndex,
  selectedNodeId,
  resetCameraSignal,
  theme,
  onSelectNode,
  fallbackView,
}: GraphCanvasProps) {
  const palette = useMemo(() => getSceneThemePalette(theme), [theme]);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [pulseState, setPulseState] = useState<{
    id: number;
    reducedMotion: boolean;
  } | null>(null);
  const [viewportSize, setViewportSize] = useState<{
    width: number;
    height: number;
  }>(() => ({
    width: typeof window !== "undefined" ? window.innerWidth : 1280,
    height: typeof window !== "undefined" ? window.innerHeight : 720,
  }));
  const [settledPose, setSettledPose] = useState<CameraPose | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const fogRef = useRef<THREE.Fog | null>(null);
  const nodesGroupRef = useRef<THREE.Group>(null);
  const [occludeTargets, setOccludeTargets] = useState<
    RefObject<THREE.Object3D>[] | boolean
  >(true);

  useEffect(() => {
    if (nodesGroupRef.current) {
      setOccludeTargets([
        nodesGroupRef as unknown as RefObject<THREE.Object3D>,
      ]);
    }
  }, [activePathId]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0 && rect.height > 0) {
        setViewportSize({
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleFlightPulse = useCallback((reducedMotion: boolean) => {
    setSettledPose(null);
    setPulseState((prev) => ({
      id: (prev?.id ?? 0) + 1,
      reducedMotion,
    }));
  }, []);

  const layout = useMemo(() => computeGraphLayout(nodes), [nodes]);
  const nodeById = useMemo(
    () => new Map(nodes.map((node) => [node.id, node])),
    [nodes]
  );

  const targetCameraPose = useMemo<CameraPose>(() => {
    const aspect =
      viewportSize.height > 0
        ? viewportSize.width / viewportSize.height
        : 16 / 9;

    if (
      tourView === "module" &&
      selectedNodeId &&
      layout.positions[selectedNodeId]
    ) {
      return computeModulePose(layout.positions[selectedNodeId]);
    }
    if (tourView === "layer") {
      return computeLayerPose(nodes, layout, activeLayerIndex, 42, aspect);
    }
    return computeOverviewPose(layout, 42, aspect);
  }, [activeLayerIndex, layout, nodes, selectedNodeId, tourView, viewportSize]);

  const pinResolutions = useMemo(
    () =>
      resolvePinLayout({
        nodes,
        positions: layout.positions,
        cameraPose: settledPose ?? targetCameraPose,
        tourView,
        activeLayerIndex,
        selectedNodeId,
        viewportWidth: viewportSize.width,
        viewportHeight: viewportSize.height,
        fovDeg: 42,
      }),
    [
      activeLayerIndex,
      layout.positions,
      nodes,
      selectedNodeId,
      settledPose,
      targetCameraPose,
      tourView,
      viewportSize.height,
      viewportSize.width,
    ]
  );

  const edges = useMemo<EdgeSpec[]>(() => {
    const result: EdgeSpec[] = [];

    for (const child of nodes) {
      const childPos = layout.positions[child.id];
      if (!childPos) continue;

      for (const prereqId of child.prerequisites) {
        const parent = nodeById.get(prereqId);
        const parentPos = layout.positions[prereqId];
        if (!parent || !parentPos) continue;

        const isFocused =
          selectedNodeId === child.id ||
          selectedNodeId === parent.id ||
          hoveredNodeId === child.id ||
          hoveredNodeId === parent.id;

        let color = palette.edgeLocked;
        let opacity = 0.28;
        let lineWidth = 1.4;

        if (parent.status === "completed" && child.status === "completed") {
          color = palette.edgeCompleted;
          opacity = 0.92;
          lineWidth = 2.4;
        } else if (child.isRemedial) {
          color = palette.edgeRemedial;
          opacity = 0.88;
          lineWidth = 2.2;
        } else if (parent.status === "completed" && child.status === "available") {
          color = palette.edgeAvailable;
          opacity = 0.88;
          lineWidth = 2.2;
        }

        if (isFocused) {
          opacity = Math.max(opacity, 0.95);
          lineWidth += 0.6;
        }

        const start: [number, number, number] = [
          parentPos.x,
          parentPos.y + 0.26,
          parentPos.z,
        ];
        const end: [number, number, number] = [
          childPos.x,
          childPos.y - 0.24,
          childPos.z,
        ];
        const mid: [number, number, number] = [
          (start[0] + end[0]) / 2,
          (start[1] + end[1]) / 2,
          (start[2] + end[2]) / 2 + 0.45,
        ];

        result.push({
          id: `${parent.id}->${child.id}`,
          start,
          end,
          mid,
          color,
          opacity,
          lineWidth,
        });
      }
    }

    return result;
  }, [
    hoveredNodeId,
    layout.positions,
    nodeById,
    nodes,
    palette.edgeAvailable,
    palette.edgeCompleted,
    palette.edgeLocked,
    palette.edgeRemedial,
    selectedNodeId,
  ]);

  return (
    <CanvasErrorBoundary fallback={fallbackView}>
      <div
        ref={containerRef}
        className="relative h-full w-full"
        style={{ backgroundColor: palette.canvasBg }}
      >
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [10, 9, 20], fov: 42, near: 0.1, far: 150 }}
          gl={{ antialias: true, powerPreference: "high-performance" }}
          onPointerMissed={() => onSelectNode(null)}
        >
          <color attach="background" args={[palette.canvasBg]} />
          <fog
            ref={fogRef}
            attach="fog"
            args={[palette.canvasBg, BASE_FOG_NEAR, BASE_FOG_FAR]}
          />

          {/* Soft directional studio lighting without heavy shadow maps or bloom */}
          <ambientLight intensity={theme === "opencode" ? 0.95 : 0.82} />
          <directionalLight position={[10, 18, 12]} intensity={1.1} />
          <directionalLight position={[-10, 8, -10]} intensity={0.45} />

          {/* Subtle drafting grid */}
          <Grid
            position={[0, -0.35, 0]}
            args={[60, 60]}
            cellSize={1.2}
            cellThickness={0.55}
            cellColor={palette.gridCell}
            sectionSize={6}
            sectionThickness={0.95}
            sectionColor={palette.gridSection}
            fadeDistance={42}
            fadeStrength={1.6}
            infiniteGrid
          />

          {/* Directed prerequisite connectors */}
          {edges.map((edge) => (
            <QuadraticBezierLine
              key={edge.id}
              start={edge.start}
              end={edge.end}
              mid={edge.mid}
              color={edge.color}
              lineWidth={edge.lineWidth}
              transparent
              opacity={edge.opacity}
            />
          ))}

          {/* Interactive 3D module nodes & pin markers */}
          <group ref={nodesGroupRef}>
            {nodes.map((node, index) => {
              const pos = layout.positions[node.id];
              if (!pos) return null;
              const resolved = pinResolutions[node.id];
              const lodMode =
                resolved?.lodMode ??
                getPinLodMode(
                  node,
                  pos.layer,
                  tourView,
                  activeLayerIndex,
                  selectedNodeId
                );

              return (
                <NodeMesh
                  key={node.id}
                  node={node}
                  moduleNumber={index + 1}
                  position={pos}
                  lodMode={lodMode}
                  leaderHeightPx={
                    resolved?.leaderHeightPx ?? BASE_LEADER_HEIGHT_PX
                  }
                  theme={theme}
                  isSelected={selectedNodeId === node.id}
                  isHovered={hoveredNodeId === node.id}
                  occludeTargets={occludeTargets}
                  onSelect={(id) => onSelectNode(id)}
                  onHoverChange={(id) => setHoveredNodeId(id)}
                />
              );
            })}
          </group>

          <CameraRig
            activePathId={activePathId}
            nodes={nodes}
            layout={layout}
            tourView={tourView}
            activeLayerIndex={activeLayerIndex}
            selectedNodeId={selectedNodeId}
            resetSignal={resetCameraSignal}
            fogRef={fogRef}
            onFlightPulse={handleFlightPulse}
            onCameraSettled={setSettledPose}
          />
        </Canvas>

        {/* Brief 200ms soft vignette pulse on camera flight (or gentle crossfade for reduced motion) */}
        {pulseState && (
          <div
            key={pulseState.id}
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 z-0 ${
              pulseState.reducedMotion
                ? "plpg-reduced-crossfade"
                : "plpg-vignette-pulse"
            }`}
            style={
              pulseState.reducedMotion
                ? { backgroundColor: palette.canvasBg }
                : {
                    background: `radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 56%, ${palette.vignetteColor} 100%)`,
                  }
            }
          />
        )}
      </div>
    </CanvasErrorBoundary>
  );
}
