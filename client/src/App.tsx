import { Suspense, lazy, useMemo, useState } from "react";
import {
  quizAnswerKey,
  selectActivePath,
  usePathStore,
} from "./store/pathStore.ts";

const GraphCanvas = lazy(() =>
  import("./scene/GraphCanvas.tsx").then((m) => ({ default: m.GraphCanvas }))
);
import { ListView } from "./ui/ListView.tsx";
import { NodeDrawer } from "./ui/NodeDrawer.tsx";
import { OnboardingForm } from "./ui/OnboardingForm.tsx";
import { StudioHud, type WorkspaceViewMode } from "./ui/StudioHud.tsx";
import { computeGraphLayout } from "./utils/layoutEngine.ts";

export default function App() {
  const savedPaths = usePathStore((state) => state.savedPaths);
  const activePath = usePathStore(selectActivePath);
  const selectedNodeId = usePathStore((state) => state.selectedNodeId);
  const tourView = usePathStore((state) => state.tourView);
  const activeLayerIndex = usePathStore((state) => state.activeLayerIndex);
  const quizAnswersByNode = usePathStore((state) => state.quizAnswersByNode);
  const isGenerating = usePathStore((state) => state.isGenerating);
  const isRecalibrating = usePathStore((state) => state.isRecalibrating);
  const error = usePathStore((state) => state.error);
  const dataSourceByPathId = usePathStore((state) => state.dataSourceByPathId);
  const lastRecalibrationNotice = usePathStore(
    (state) => state.lastRecalibrationNotice
  );

  const generatePath = usePathStore((state) => state.generatePath);
  const selectPath = usePathStore((state) => state.selectPath);
  const selectNode = usePathStore((state) => state.selectNode);
  const setTourOverview = usePathStore((state) => state.setTourOverview);
  const setTourLayer = usePathStore((state) => state.setTourLayer);
  const setTourModule = usePathStore((state) => state.setTourModule);
  const setQuizAnswer = usePathStore((state) => state.setQuizAnswer);
  const submitNodeQuiz = usePathStore((state) => state.submitNodeQuiz);
  const clearLocalData = usePathStore((state) => state.clearLocalData);
  const clearError = usePathStore((state) => state.clearError);

  const [showNewPathModal, setShowNewPathModal] = useState(false);
  const [viewMode, setViewMode] = useState<WorkspaceViewMode>("3d");
  const [resetCameraSignal, setResetCameraSignal] = useState(0);

  const layout = useMemo(
    () => (activePath ? computeGraphLayout(activePath.nodes) : null),
    [activePath]
  );

  const selectedNode = useMemo(() => {
    if (!activePath || !selectedNodeId) return null;
    return activePath.nodes.find((n) => n.id === selectedNodeId) ?? null;
  }, [activePath, selectedNodeId]);

  const selectedAnswers = useMemo(() => {
    if (!activePath || !selectedNode) return [];
    return (
      quizAnswersByNode[quizAnswerKey(activePath.pathId, selectedNode.id)] ?? []
    );
  }, [activePath, quizAnswersByNode, selectedNode]);

  const showOnboarding = !activePath || showNewPathModal;

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#F4F4F5] text-[#18181B]">
      {activePath && (
        <>
          <StudioHud
            activePath={activePath}
            savedPaths={savedPaths}
            dataSource={dataSourceByPathId[activePath.pathId]}
            viewMode={viewMode}
            tourView={tourView}
            activeLayerIndex={activeLayerIndex}
            maxLayerIndex={layout?.maxLayer ?? 0}
            onChangeViewMode={setViewMode}
            onSelectPath={selectPath}
            onSelectOverview={setTourOverview}
            onSelectLayer={setTourLayer}
            onOpenNewPath={() => {
              clearError();
              setShowNewPathModal(true);
            }}
            onResetCamera={() => {
              setTourOverview();
              setResetCameraSignal((n) => n + 1);
            }}
            onClearLocalData={() => {
              clearLocalData();
              setShowNewPathModal(false);
            }}
          />

          {viewMode === "3d" ? (
            <Suspense
              fallback={
                <div className="flex h-full w-full items-center justify-center bg-[#F4F4F5] font-mono text-xs text-zinc-500">
                  Loading 3D workspace...
                </div>
              }
            >
              <GraphCanvas
                activePathId={activePath.pathId}
                nodes={activePath.nodes}
                tourView={tourView}
                activeLayerIndex={activeLayerIndex}
                selectedNodeId={selectedNodeId}
                resetCameraSignal={resetCameraSignal}
                onSelectNode={(id) => {
                  if (id === null) {
                    selectNode(null);
                  } else {
                    const layerIdx = layout?.positions[id]?.layer;
                    setTourModule(id, layerIdx);
                  }
                }}
                fallbackView={
                  <ListView
                    nodes={activePath.nodes}
                    selectedNodeId={selectedNodeId}
                    onSelectNode={(id) => {
                      const layerIdx = layout?.positions[id]?.layer;
                      setTourModule(id, layerIdx);
                    }}
                    webglFallbackNotice
                  />
                }
              />
            </Suspense>
          ) : (
            <ListView
              nodes={activePath.nodes}
              selectedNodeId={selectedNodeId}
              onSelectNode={(id) => {
                const layerIdx = layout?.positions[id]?.layer;
                setTourModule(id, layerIdx);
              }}
            />
          )}

          <NodeDrawer
            node={selectedNode}
            layer={
              selectedNode && layout
                ? (layout.positions[selectedNode.id]?.layer ?? 0)
                : 0
            }
            allNodes={activePath.nodes}
            savedAnswers={selectedAnswers}
            isRecalibrating={isRecalibrating}
            recalibrationNotice={lastRecalibrationNotice}
            error={error}
            onClose={() => selectNode(null)}
            onSelectNode={(id) => {
              const layerIdx = layout?.positions[id]?.layer;
              setTourModule(id, layerIdx);
            }}
            onSelectAnswer={(qIdx, optIdx) => {
              if (selectedNode) {
                setQuizAnswer(selectedNode.id, qIdx, optIdx);
              }
            }}
            onSubmitQuiz={submitNodeQuiz}
          />
        </>
      )}

      {showOnboarding && (
        <OnboardingForm
          isGenerating={isGenerating}
          error={error}
          canDismiss={Boolean(activePath)}
          onDismiss={() => setShowNewPathModal(false)}
          onClearError={clearError}
          onGenerate={async (input) => {
            const created = await generatePath(input);
            if (created) {
              setShowNewPathModal(false);
            }
          }}
        />
      )}
    </main>
  );
}
