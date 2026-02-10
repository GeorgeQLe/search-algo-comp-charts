import { AlgorithmSelector } from '../config/AlgorithmSelector.tsx';
import { MazeConfigurator } from '../config/MazeConfigurator.tsx';

interface ConfigBarProps {
  onGenerate: (type: string) => void;
  onRun: () => void;
  isRunning: boolean;
}

export function ConfigBar({ onGenerate, onRun, isRunning }: ConfigBarProps) {
  return (
    <div className="flex flex-col gap-3 px-4 py-3 bg-surface/50 border-b border-surface-light">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <AlgorithmSelector />
        <button
          onClick={onRun}
          disabled={isRunning}
          className="px-5 py-2 bg-accent text-white rounded-lg text-sm font-bold
            hover:bg-accent/80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isRunning ? 'Running...' : 'Run'}
        </button>
      </div>
      <MazeConfigurator onGenerate={onGenerate} />
    </div>
  );
}
