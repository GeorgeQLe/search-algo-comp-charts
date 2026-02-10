import { ModeToggle } from '../controls/ModeToggle.tsx';
import { useComparisonStore } from '../../stores/comparison-store.ts';

export function Header() {
  const playbackMode = useComparisonStore((s) => s.playbackMode);
  const setPlaybackMode = useComparisonStore((s) => s.setPlaybackMode);

  return (
    <header className="flex items-center justify-between px-4 py-3 bg-surface border-b border-surface-light">
      <h1 className="text-lg font-bold tracking-tight">
        Maze Algorithm Visualizer
      </h1>
      <ModeToggle mode={playbackMode} onChange={setPlaybackMode} />
    </header>
  );
}
