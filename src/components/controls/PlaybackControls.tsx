interface PlaybackControlsProps {
  isRunning: boolean;
  isPaused: boolean;
  isFinished: boolean;
  speed: number;
  onPlay: () => void;
  onPause: () => void;
  onStep: () => void;
  onStepBack?: () => void;
  onReset: () => void;
  onSpeedChange: (speed: number) => void;
}

export function PlaybackControls({
  isRunning,
  isPaused,
  isFinished,
  speed,
  onPlay,
  onPause,
  onStep,
  onStepBack,
  onReset,
  onSpeedChange,
}: PlaybackControlsProps) {
  return (
    <div className="flex items-center gap-3 flex-wrap">
      <div className="flex items-center gap-1">
        {onStepBack && (
          <button
            onClick={onStepBack}
            disabled={isRunning}
            className="px-3 py-2 bg-surface-light rounded-lg text-sm font-medium
              hover:bg-accent/20 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            title="Step Back"
          >
            {'<<'}
          </button>
        )}
        {isRunning ? (
          <button
            onClick={onPause}
            className="px-4 py-2 bg-visiting text-empty rounded-lg text-sm font-bold
              hover:bg-visiting/80 transition-colors"
          >
            Pause
          </button>
        ) : (
          <button
            onClick={onPlay}
            className="px-4 py-2 bg-accent text-white rounded-lg text-sm font-bold
              hover:bg-accent/80 transition-colors"
          >
            {isPaused ? 'Resume' : isFinished ? 'Replay' : 'Play'}
          </button>
        )}
        <button
          onClick={onStep}
          disabled={isRunning}
          className="px-3 py-2 bg-surface-light rounded-lg text-sm font-medium
            hover:bg-accent/20 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          title="Step Forward"
        >
          {'>>'}
        </button>
        <button
          onClick={onReset}
          className="px-3 py-2 bg-surface-light rounded-lg text-sm font-medium
            hover:bg-cell-end/20 transition-colors"
        >
          Reset
        </button>
      </div>

      <div className="flex items-center gap-2">
        <label className="text-xs text-text-secondary">Speed:</label>
        <input
          type="range"
          min={1}
          max={500}
          value={speed}
          onChange={(e) => onSpeedChange(Number(e.target.value))}
          className="w-24 accent-accent"
        />
        <span className="text-xs text-text-secondary w-16">{speed} s/s</span>
      </div>
    </div>
  );
}
