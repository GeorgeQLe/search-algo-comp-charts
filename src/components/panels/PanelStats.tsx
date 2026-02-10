interface PanelStatsProps {
  visitedCount: number;
  frontierCount: number;
  pathLength: number;
  totalSteps: number;
  currentStep: number;
  pathFound: boolean | null;
  warning?: string | null;
}

export function PanelStats({
  visitedCount,
  frontierCount,
  pathLength,
  totalSteps,
  currentStep,
  pathFound,
  warning,
}: PanelStatsProps) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-4 text-xs">
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-sm bg-visited" />
          <span className="text-text-secondary">Visited:</span>
          <span className="font-mono font-medium">{visitedCount}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-sm bg-frontier" />
          <span className="text-text-secondary">Frontier:</span>
          <span className="font-mono font-medium">{frontierCount}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-sm bg-path" />
          <span className="text-text-secondary">Path:</span>
          <span className="font-mono font-medium">{pathLength}</span>
        </div>
        <div className="text-text-secondary">
          Step {currentStep}/{totalSteps}
        </div>
        {pathFound !== null && (
          <div className={pathFound ? 'text-cell-start' : 'text-cell-end'}>
            {pathFound ? 'Path found' : 'No path'}
          </div>
        )}
      </div>
      {warning && (
        <div className="text-xs text-amber-400">{warning}</div>
      )}
    </div>
  );
}
