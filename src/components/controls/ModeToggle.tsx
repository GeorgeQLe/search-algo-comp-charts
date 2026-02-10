import type { PlaybackMode } from '../../types/playback.ts';

interface ModeToggleProps {
  mode: PlaybackMode;
  onChange: (mode: PlaybackMode) => void;
}

export function ModeToggle({ mode, onChange }: ModeToggleProps) {
  return (
    <div className="flex items-center bg-surface rounded-lg p-0.5">
      <button
        onClick={() => onChange('sync')}
        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
          mode === 'sync'
            ? 'bg-accent text-white'
            : 'text-text-secondary hover:text-text-primary'
        }`}
      >
        Sync
      </button>
      <button
        onClick={() => onChange('independent')}
        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
          mode === 'independent'
            ? 'bg-accent text-white'
            : 'text-text-secondary hover:text-text-primary'
        }`}
      >
        Independent
      </button>
    </div>
  );
}
