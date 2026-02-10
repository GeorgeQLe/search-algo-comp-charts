import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { StoreApi } from 'zustand';
import type { PanelStore } from './stores/panel-store.ts';
import { createPanelStore } from './stores/panel-store.ts';
import { useMazeStore } from './stores/maze-store.ts';
import { useComparisonStore } from './stores/comparison-store.ts';
import { getAlgorithm } from './algorithms/index.ts';
import { useAlgorithmRunner } from './hooks/use-algorithm-runner.ts';
import { useVisualizerController } from './hooks/use-visualizer-controller.ts';
import { Header } from './components/layout/Header.tsx';
import { ConfigBar } from './components/layout/ConfigBar.tsx';
import { ComparisonGrid } from './components/panels/ComparisonGrid.tsx';
import { PlaybackControls } from './components/controls/PlaybackControls.tsx';
import { Legend } from './components/shared/Legend.tsx';
import { ComparisonTable } from './components/shared/ComparisonTable.tsx';
import { PresetPicker } from './components/config/PresetPicker.tsx';
import { mazeGenerators } from './maze/generators/index.ts';
import { mazePresets } from './maze/presets/index.ts';
import type { MazePreset } from './maze/presets/index.ts';
import { ErrorBoundary } from './components/shared/ErrorBoundary.tsx';

function App() {
  const grid = useMazeStore((s) => s.grid);
  const setGrid = useMazeStore((s) => s.setGrid);
  const selectedAlgorithms = useComparisonStore((s) => s.selectedAlgorithms);
  const playbackMode = useComparisonStore((s) => s.playbackMode);
  const isRunning = useComparisonStore((s) => s.isRunning);
  const setIsRunning = useComparisonStore((s) => s.setIsRunning);
  const setSelectedAlgorithms = useComparisonStore((s) => s.setSelectedAlgorithms);

  const { run } = useAlgorithmRunner();
  const panelStoresRef = useRef<Map<string, StoreApi<PanelStore>>>(new Map());

  const panelStores = useMemo(() => {
    const stores: StoreApi<PanelStore>[] = [];
    for (const id of selectedAlgorithms) {
      let store = panelStoresRef.current.get(id);
      if (!store) {
        store = createPanelStore(id);
        panelStoresRef.current.set(id, store);
      }
      stores.push(store);
    }
    for (const [id, store] of panelStoresRef.current) {
      if (!selectedAlgorithms.includes(id)) {
        store.getState().reset();
        panelStoresRef.current.delete(id);
      }
    }
    return stores;
  }, [selectedAlgorithms]);

  const controller = useVisualizerController(panelStores);

  const handleRun = useCallback(() => {
    for (const store of panelStores) {
      const state = store.getState();
      const entry = getAlgorithm(state.algorithmId);
      if (!entry) continue;
      const result = run(entry.run, grid, grid.start, grid.end);
      state.setSteps(result.steps, result.result);
    }

    if (playbackMode === 'sync') {
      for (const store of panelStores) {
        store.getState().setStatus('running');
      }
      setIsRunning(true);
      controller.playAll();
    } else {
      for (const store of panelStores) {
        store.getState().setStatus('running');
      }
    }
  }, [panelStores, grid, run, playbackMode, setIsRunning, controller]);

  const handleGenerate = useCallback(
    (type: string) => {
      const gen = mazeGenerators.find((g) => g.id === type);
      if (!gen) return;
      const newGrid = gen.generate(grid.rows, grid.cols);
      setGrid(newGrid);
      for (const store of panelStores) {
        store.getState().reset();
      }
    },
    [grid.rows, grid.cols, setGrid, panelStores],
  );

  const handlePreset = useCallback(
    (preset: MazePreset) => {
      const newGrid = preset.generate();
      setGrid(newGrid);
      // Set recommended algorithms if available
      if (preset.recommendedAlgorithms.length > 0) {
        const validAlgos = preset.recommendedAlgorithms
          .filter((id) => getAlgorithm(id))
          .slice(0, 4);
        if (validAlgos.length > 0) {
          setSelectedAlgorithms(validAlgos);
        }
      }
      for (const store of panelStores) {
        store.getState().reset();
      }
    },
    [setGrid, setSelectedAlgorithms, panelStores],
  );

  const handleReset = useCallback(() => {
    controller.resetAll();
    setIsRunning(false);
  }, [controller, setIsRunning]);

  const speed = panelStores[0]?.getState().speed ?? 60;
  const anyRunning = panelStores.some((s) => s.getState().status === 'running');
  const anyPaused = panelStores.some((s) => s.getState().status === 'paused');
  const allFinished = panelStores.length > 0 && panelStores.every((s) => s.getState().status === 'finished');

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      switch (e.code) {
        case 'Space':
          e.preventDefault();
          if (anyRunning) controller.pauseAll();
          else controller.playAll();
          break;
        case 'ArrowRight':
          e.preventDefault();
          controller.stepAll();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          for (const store of panelStores) {
            store.getState().stepBack();
          }
          break;
        case 'KeyR':
          if (!e.metaKey && !e.ctrlKey) {
            e.preventDefault();
            handleReset();
          }
          break;
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [anyRunning, controller, handleReset, panelStores]);

  return (
    <ErrorBoundary>
      <div className="flex flex-col h-screen">
        <Header />
        <ConfigBar onGenerate={handleGenerate} onRun={handleRun} isRunning={isRunning} />

        <main className="flex-1 overflow-auto p-3">
          <div className="mb-3">
            <PresetPicker presets={mazePresets} onSelect={handlePreset} />
          </div>

          {panelStores.length > 0 ? (
            <>
              <ComparisonGrid panelStores={panelStores} />
              <ComparisonTable panelStores={panelStores} />
            </>
          ) : (
            <div className="flex items-center justify-center h-64 text-text-secondary">
              Select an algorithm to get started
            </div>
          )}
        </main>

        {playbackMode === 'sync' && panelStores.length > 0 && (
          <footer className="flex items-center justify-between px-4 py-3 bg-surface border-t border-surface-light flex-wrap gap-3">
            <PlaybackControls
              isRunning={anyRunning}
              isPaused={anyPaused}
              isFinished={allFinished}
              speed={speed}
              onPlay={() => controller.playAll()}
              onPause={() => controller.pauseAll()}
              onStep={() => controller.stepAll()}
              onReset={handleReset}
              onSpeedChange={(s) => controller.setSpeedAll(s)}
            />
            <Legend />
          </footer>
        )}

        {playbackMode === 'independent' && (
          <footer className="flex items-center justify-end px-4 py-3 bg-surface border-t border-surface-light">
            <Legend />
          </footer>
        )}
      </div>
    </ErrorBoundary>
  );
}

export default App;
