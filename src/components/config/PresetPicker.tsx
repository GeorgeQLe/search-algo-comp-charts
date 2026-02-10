import { useComparisonStore } from '../../stores/comparison-store.ts';

interface Preset {
  id: string;
  name: string;
  description: string;
  recommendedAlgorithms: string[];
  generate: (rows?: number, cols?: number) => import('../../types/grid.ts').GridState;
}

interface PresetPickerProps {
  presets: Preset[];
  onSelect: (preset: Preset) => void;
}

export function PresetPicker({ presets, onSelect }: PresetPickerProps) {
  const isRunning = useComparisonStore((s) => s.isRunning);

  return (
    <div className="flex flex-col gap-2">
      <label className="text-xs text-text-secondary font-medium">Presets:</label>
      <div className="flex flex-wrap gap-2">
        {presets.map((preset) => (
          <button
            key={preset.id}
            onClick={() => onSelect(preset)}
            disabled={isRunning}
            className="group relative px-3 py-1.5 bg-surface border border-surface-light rounded-lg text-xs
              font-medium hover:bg-accent/20 hover:border-accent disabled:opacity-50
              disabled:cursor-not-allowed transition-all"
            title={`${preset.description}\nRecommended: ${preset.recommendedAlgorithms.join(', ')}`}
          >
            {preset.name}
          </button>
        ))}
      </div>
    </div>
  );
}
