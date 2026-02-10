import { getAllAlgorithms } from '../../algorithms/index.ts';
import { useComparisonStore } from '../../stores/comparison-store.ts';

export function AlgorithmSelector() {
  const selectedAlgorithms = useComparisonStore((s) => s.selectedAlgorithms);
  const toggleAlgorithm = useComparisonStore((s) => s.toggleAlgorithm);
  const isRunning = useComparisonStore((s) => s.isRunning);
  const algorithms = getAllAlgorithms();

  const categoryColors: Record<string, string> = {
    unweighted: 'border-cell-start/50 hover:border-cell-start',
    weighted: 'border-weighted/50 hover:border-weighted',
    informed: 'border-visiting/50 hover:border-visiting',
    incremental: 'border-frontier/50 hover:border-frontier',
    'all-pairs': 'border-cell-end/50 hover:border-cell-end',
    heuristic: 'border-path/50 hover:border-path',
    probabilistic: 'border-pink-400/50 hover:border-pink-400',
  };

  return (
    <div className="flex flex-wrap gap-2">
      {algorithms.map((algo) => {
        const isSelected = selectedAlgorithms.includes(algo.meta.id);
        return (
          <button
            key={algo.meta.id}
            onClick={() => toggleAlgorithm(algo.meta.id)}
            disabled={isRunning}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all
              disabled:opacity-50 disabled:cursor-not-allowed
              ${isSelected
                ? 'bg-accent/20 border-accent text-white'
                : `bg-surface border ${categoryColors[algo.meta.category] || 'border-surface-light'} text-text-secondary`
              }`}
            title={algo.meta.description}
          >
            {algo.meta.name}
          </button>
        );
      })}
      <span className="text-xs text-text-secondary self-center ml-1">
        {selectedAlgorithms.length}/4 selected
      </span>
    </div>
  );
}
