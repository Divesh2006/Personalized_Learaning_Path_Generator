import { Grid, QuadraticBezierLine } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import {
  Component,
  type ErrorInfo,
  type ReactNode,
  useCallback,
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
import { BASE_FOG_FAR, BASE_FOG_NEAR } from "./tourLevels.ts";

export interface GraphCanvasProps {
  activePathId: string;
  nodes: LearningNode[];
  tourView: TourView;
  activeLayerIndex: number;
  selectedNodeId: string | null;
  resetCameraSignal: number;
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
  onSelectNode,
  fallbackView,
}: GraphCanvasProps) {
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [pulseState, setPulseState] = useState<{
    id: number;
    reducedMotion: boolean;
  } | null>(null);
  const fogRef = useRef<THREE.Fog | null>(null);

  const handleFlightPulse = useCallback((reducedMotion: boolean) => {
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

        let color = "#A1A1AA";
        let opacity = 0.28;
        let lineWidth = 1.4;

        if (parent.status === "completed" && child.status === "completed") {
          color = "#059669";
          opacity = 0.92;
          lineWidth = 2.4;
        } else if (child.isRemedial) {
          color = "#D97706";
          opacity = 0.88;
          lineWidth = 2.2;
        } else if (parent.status === "completed" && child.status === "available") {
          color = "#2563EB";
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
  }, [hoveredNodeId, layout.positions, nodeById, nodes, selectedNodeId]);

  return (
    <CanvasErrorBoundary fallback={fallbackView}>
      <div className="relative h-full w-full bg-[#F4F4F5]">
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [10, 9, 20], fov: 42, near: 0.1, far: 150 }}
          gl={{ antialias: true, powerPreference: "high-performance" }}
          onPointerMissed={() => onSelectNode(null)}
        >
          <color attach="background" args={["#F4F4F5"]} />
          <fog
            ref={fogRef}
            attach="fog"
            args={["#F4F4F5", BASE_FOG_NEAR, BASE_FOG_FAR]}
          />

          {/* Soft directional studio lighting without heavy shadow maps or bloom */}
          <ambientLight intensity={0.82} />
          <directionalLight position={[10, 18, 12]} intensity={1.1} />
          <directionalLight position={[-10, 8, -10]} intensity={0.45} />

          {/* Subtle studio drafting grid */}
          <Grid
            position={[0, -0.35, 0]}
            args={[60, 60]}
            cellSize={1.2}
            cellThickness={0.55}
            cellColor="#E4E4E7"
            sectionSize={6}
            sectionThickness={0.95}
            sectionColor="#D4D4D8"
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

          {/* Interactive 3D module nodes */}
          {nodes.map((node) => {
            const pos = layout.positions[node.id];
            if (!pos) return null;
            return (
              <NodeMesh
                key={node.id}
                node={node}
                position={pos}
                isSelected={selectedNodeId === node.id}
                isHovered={hoveredNodeId === node.id}
                onSelect={(id) => onSelectNode(id)}
                onHoverChange={(id) => setHoveredNodeId(id)}
              />
            );
          })}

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
          />
        </Canvas>

        {/* Brief 200ms soft vignette pulse on camera flight (or gentle crossfade for reduced motion) */}
        {pulseState && (
          <div
            key={pulseState.id}
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 z-0 ${
              pulseState.reducedMotion
                ? "bg-[#F4F4F5] plpg-reduced-crossfade"
                : "plpg-vignette-pulse"
            }`}
            style={
              pulseState.reducedMotion
                ? undefined
                : {
                    background:
                      "radial-gradient(circle at 50% 50%, rgba(24,24,27,0) 56%, rgba(24,24,27,0.16) 100%)",
                  }
            }
          />
        )}
      </div>
    </CanvasErrorBoundary>
  );
}
