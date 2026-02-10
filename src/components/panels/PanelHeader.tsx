import type { AlgorithmMeta } from '../../types/algorithm.ts';

interface PanelHeaderProps {
  meta: AlgorithmMeta;
}

export function PanelHeader({ meta }: PanelHeaderProps) {
  const categoryBadgeColors: Record<string, string> = {
    unweighted: 'bg-cell-start/20 text-cell-start',
    weighted: 'bg-weighted/20 text-weighted',
    informed: 'bg-visiting/20 text-visiting',
    incremental: 'bg-frontier/20 text-frontier',
    'all-pairs': 'bg-cell-end/20 text-cell-end',
    heuristic: 'bg-path/20 text-path',
    probabilistic: 'bg-pink-400/20 text-pink-400',
  };

  return (
    <div className="flex items-center justify-between px-3 py-2">
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-bold">{meta.name}</h3>
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${categoryBadgeColors[meta.category] || ''}`}>
          {meta.category}
        </span>
      </div>
      <div className="flex items-center gap-2 text-[10px] text-text-secondary">
        <span>{meta.timeComplexity}</span>
        {meta.guaranteesShortestPath && (
          <span className="text-cell-start" title="Guarantees shortest path">
            SP
          </span>
        )}
      </div>
    </div>
  );
}
