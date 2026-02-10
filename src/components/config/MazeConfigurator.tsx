import { useMazeStore } from '../../stores/maze-store.ts';
import { useComparisonStore } from '../../stores/comparison-store.ts';
import { mazeGenerators } from '../../maze/generators/index.ts';

interface MazeConfiguratorProps {
  onGenerate?: (type: string) => void;
}

export function MazeConfigurator({ onGenerate }: MazeConfiguratorProps) {
  const { grid, resetGrid } = useMazeStore();
  const isRunning = useComparisonStore((s) => s.isRunning);

  return (
    <div className="flex items-center gap-3 flex-wrap">
      <div className="flex items-center gap-2">
        <label className="text-xs text-text-secondary">Size:</label>
        <select
          value={`${grid.rows}x${grid.cols}`}
          onChange={(e) => {
            const [r, c] = e.target.value.split('x').map(Number);
            resetGrid(r, c);
          }}
          disabled={isRunning}
          className="bg-surface border border-surface-light rounded-lg px-2 py-1.5 text-xs
            text-text-primary disabled:opacity-50"
        >
          <option value="10x10">Tiny (10x10)</option>
          <option value="15x25">Small (15x25)</option>
          <option value="25x45">Medium (25x45)</option>
          <option value="35x65">Large (35x65)</option>
          <option value="50x90">XL (50x90)</option>
        </select>
      </div>

      <div className="flex items-center gap-1">
        {mazeGenerators.map((gen) => (
          <button
            key={gen.id}
            onClick={() => onGenerate?.(gen.id)}
            disabled={isRunning}
            className="px-3 py-1.5 bg-surface border border-surface-light rounded-lg text-xs
              font-medium hover:bg-accent/20 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {gen.name}
          </button>
        ))}
        <button
          onClick={() => resetGrid(grid.rows, grid.cols)}
          disabled={isRunning}
          className="px-3 py-1.5 bg-surface border border-surface-light rounded-lg text-xs
            font-medium hover:bg-cell-end/20 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          Clear
        </button>
      </div>
    </div>
  );
}
