import type { StoreApi } from 'zustand';
import type { PanelStore } from '../../stores/panel-store.ts';
import { AlgorithmPanel } from './AlgorithmPanel.tsx';

interface ComparisonGridProps {
  panelStores: StoreApi<PanelStore>[];
}

export function ComparisonGrid({ panelStores }: ComparisonGridProps) {
  const count = panelStores.length;

  const gridClass =
    count === 1
      ? 'grid-cols-1'
      : count === 2
        ? 'grid-cols-1 md:grid-cols-2'
        : count === 3
          ? 'grid-cols-1 md:grid-cols-2'
          : 'grid-cols-1 md:grid-cols-2';

  return (
    <div className={`grid ${gridClass} gap-3`}>
      {panelStores.map((store) => (
        <AlgorithmPanel key={store.getState().algorithmId} store={store} />
      ))}
    </div>
  );
}
