import { useMemo } from 'react';
import type { StoreApi } from 'zustand';
import { useStore } from 'zustand';
import type { PanelStore } from '../../stores/panel-store.ts';
import { PanelStoreContext } from '../../stores/panel-store.ts';
import { getAlgorithm } from '../../algorithms/index.ts';
import { useMazeStore } from '../../stores/maze-store.ts';
import { useComparisonStore } from '../../stores/comparison-store.ts';
import { usePlayback } from '../../hooks/use-playback.ts';
import { GridCanvas } from '../grid/GridCanvas.tsx';
import { PanelHeader } from './PanelHeader.tsx';
import { PanelStats } from './PanelStats.tsx';
import { PlaybackControls } from '../controls/PlaybackControls.tsx';

interface AlgorithmPanelProps {
  store: StoreApi<PanelStore>;
}

export function AlgorithmPanel({ store }: AlgorithmPanelProps) {
  const grid = useMazeStore((s) => s.grid);
  const playbackMode = useComparisonStore((s) => s.playbackMode);

  const algorithmId = useStore(store, (s) => s.algorithmId);
  const steps = useStore(store, (s) => s.steps);
  const currentStep = useStore(store, (s) => s.currentStep);
  const status = useStore(store, (s) => s.status);
  const speed = useStore(store, (s) => s.speed);
  const visitedCount = useStore(store, (s) => s.visitedCount);
  const frontierCount = useStore(store, (s) => s.frontierCount);
  const pathLength = useStore(store, (s) => s.pathLength);
  const totalSteps = useStore(store, (s) => s.totalSteps);
  const result = useStore(store, (s) => s.result);

  const { play, pause, stepForward, stepBackward, reset, setSpeed } = usePlayback(
    playbackMode === 'independent' ? store : null,
  );

  const entry = useMemo(() => getAlgorithm(algorithmId), [algorithmId]);

  if (!entry) return null;

  return (
    <PanelStoreContext.Provider value={store}>
      <div className="flex flex-col bg-surface rounded-xl border border-surface-light overflow-hidden">
        <PanelHeader meta={entry.meta} />
        <div className="flex-1 min-h-0 aspect-[16/10]">
          <GridCanvas grid={grid} steps={steps} currentStep={currentStep} interactive={false} />
        </div>
        <div className="px-3 py-2 border-t border-surface-light">
          <PanelStats
            visitedCount={visitedCount}
            frontierCount={frontierCount}
            pathLength={pathLength}
            totalSteps={totalSteps}
            currentStep={currentStep}
            pathFound={status === 'finished' ? result?.pathFound ?? null : null}
            warning={status === 'finished' ? result?.warning : null}
          />
        </div>
        {playbackMode === 'independent' && (
          <div className="px-3 py-2 border-t border-surface-light">
            <PlaybackControls
              isRunning={status === 'running'}
              isPaused={status === 'paused'}
              isFinished={status === 'finished'}
              speed={speed}
              onPlay={play}
              onPause={pause}
              onStep={stepForward}
              onStepBack={stepBackward}
              onReset={reset}
              onSpeedChange={setSpeed}
            />
          </div>
        )}
      </div>
    </PanelStoreContext.Provider>
  );
}
