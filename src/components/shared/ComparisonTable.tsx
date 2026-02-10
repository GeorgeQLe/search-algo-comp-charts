import { useEffect, useState } from 'react';
import type { StoreApi } from 'zustand';
import type { PanelStore } from '../../stores/panel-store.ts';
import { getAlgorithm } from '../../algorithms/index.ts';

interface ComparisonTableProps {
  panelStores: StoreApi<PanelStore>[];
}

export function ComparisonTable({ panelStores }: ComparisonTableProps) {
  const [, forceUpdate] = useState(0);

  // Subscribe to all panel stores — only re-render when status changes
  useEffect(() => {
    const unsubs = panelStores.map((store) =>
      store.subscribe((state, prev) => {
        if (state.status !== prev.status) {
          forceUpdate((n) => n + 1);
        }
      }),
    );
    return () => unsubs.forEach((u) => u());
  }, [panelStores]);

  const allFinished = panelStores.every((s) => s.getState().status === 'finished');

  if (!allFinished || panelStores.length < 2) return null;

  const rows = panelStores.map((store) => {
    const state = store.getState();
    const entry = getAlgorithm(state.algorithmId);
    return {
      name: entry?.meta.name ?? state.algorithmId,
      visited: state.visitedCount,
      pathLength: state.pathLength,
      pathFound: state.result?.pathFound ?? false,
      totalSteps: state.totalSteps,
    };
  });

  const foundRows = rows.filter((r) => r.pathFound);
  const minVisited = foundRows.length > 0 ? Math.min(...foundRows.map((r) => r.visited)) : 0;
  const minPath = foundRows.length > 0 ? Math.min(...foundRows.map((r) => r.pathLength)) : 0;

  return (
    <div className="mt-3 bg-surface rounded-xl border border-surface-light overflow-hidden">
      <div className="px-4 py-2 border-b border-surface-light">
        <h3 className="text-sm font-bold">Comparison Results</h3>
      </div>
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b border-surface-light text-text-secondary">
            <th className="px-4 py-2 text-left font-medium">Algorithm</th>
            <th className="px-4 py-2 text-right font-medium">Visited</th>
            <th className="px-4 py-2 text-right font-medium">Path Length</th>
            <th className="px-4 py-2 text-right font-medium">Total Steps</th>
            <th className="px-4 py-2 text-center font-medium">Result</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.name} className="border-b border-surface-light/50 last:border-0">
              <td className="px-4 py-2 font-medium">{row.name}</td>
              <td className={`px-4 py-2 text-right font-mono ${row.visited === minVisited && row.pathFound ? 'text-cell-start font-bold' : ''}`}>
                {row.visited}
                {row.visited === minVisited && row.pathFound && ' *'}
              </td>
              <td className={`px-4 py-2 text-right font-mono ${row.pathLength === minPath && row.pathFound ? 'text-cell-start font-bold' : ''}`}>
                {row.pathLength}
                {row.pathLength === minPath && row.pathFound && ' *'}
              </td>
              <td className="px-4 py-2 text-right font-mono">{row.totalSteps}</td>
              <td className={`px-4 py-2 text-center ${row.pathFound ? 'text-cell-start' : 'text-cell-end'}`}>
                {row.pathFound ? 'Found' : 'No Path'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="px-4 py-1.5 text-[10px] text-text-secondary border-t border-surface-light">
        * = best in category
      </div>
    </div>
  );
}
