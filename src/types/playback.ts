import type { AlgorithmStep, AlgorithmResult } from './algorithm.ts';

export type PlaybackStatus = 'idle' | 'running' | 'paused' | 'finished';
export type PlaybackMode = 'sync' | 'independent';

export interface StepSnapshot {
  step: AlgorithmStep;
  index: number;
}

export interface PlaybackState {
  status: PlaybackStatus;
  currentStep: number;
  totalSteps: number;
  speed: number; // steps per second: 1-1000
  steps: StepSnapshot[];
  result: AlgorithmResult | null;
}

export interface PanelConfig {
  algorithmId: string;
  playback: PlaybackState;
}
