import { createContext, useContext } from 'react';
import { createStore, useStore } from 'zustand';
import type { StepSnapshot, PlaybackStatus } from '../types/playback.ts';
import type { AlgorithmResult } from '../types/algorithm.ts';

export interface PanelState {
  algorithmId: string;
  status: PlaybackStatus;
  currentStep: number;
  totalSteps: number;
  speed: number;
  steps: StepSnapshot[];
  result: AlgorithmResult | null;
  visitedCount: number;
  frontierCount: number;
  pathLength: number;
}

export interface PanelActions {
  setSteps: (steps: StepSnapshot[], result: AlgorithmResult) => void;
  setStatus: (status: PlaybackStatus) => void;
  setCurrentStep: (step: number) => void;
  setSpeed: (speed: number) => void;
  advanceStep: () => boolean;
  reset: () => void;
  stepBack: () => void;
}

export type PanelStore = PanelState & PanelActions;

export function createPanelStore(algorithmId: string) {
  return createStore<PanelStore>((set, get) => ({
    algorithmId,
    status: 'idle',
    currentStep: 0,
    totalSteps: 0,
    speed: 60,
    steps: [],
    result: null,
    visitedCount: 0,
    frontierCount: 0,
    pathLength: 0,

    setSteps: (steps, result) =>
      set({
        steps,
        totalSteps: steps.length,
        result,
        currentStep: 0,
        status: 'idle',
        visitedCount: 0,
        frontierCount: 0,
        pathLength: 0,
      }),

    setStatus: (status) => set({ status }),

    setCurrentStep: (step) => {
      const { steps } = get();
      let visitedCount = 0;
      let frontierCount = 0;
      let pathLength = 0;
      for (let i = 0; i < step && i < steps.length; i++) {
        const s = steps[i].step;
        if (s.type === 'visit' || s.type === 'visit-reverse') visitedCount++;
        else if (s.type === 'frontier') frontierCount++;
        else if (s.type === 'path') pathLength++;
      }
      set({ currentStep: step, visitedCount, frontierCount, pathLength });
    },

    setSpeed: (speed) => set({ speed }),

    advanceStep: () => {
      const { currentStep, totalSteps, steps } = get();
      if (currentStep >= totalSteps) {
        set({ status: 'finished' });
        return false;
      }
      const step = steps[currentStep].step;
      const state = get();
      const updates: Partial<PanelState> = { currentStep: currentStep + 1 };
      if (step.type === 'visit' || step.type === 'visit-reverse') {
        updates.visitedCount = state.visitedCount + 1;
      } else if (step.type === 'frontier') {
        updates.frontierCount = state.frontierCount + 1;
      } else if (step.type === 'path') {
        updates.pathLength = state.pathLength + 1;
      }
      if (currentStep + 1 >= totalSteps) {
        updates.status = 'finished';
      }
      set(updates);
      return true;
    },

    reset: () =>
      set({
        currentStep: 0,
        status: 'idle',
        visitedCount: 0,
        frontierCount: 0,
        pathLength: 0,
      }),

    stepBack: () => {
      const { currentStep } = get();
      if (currentStep > 0) {
        get().setCurrentStep(currentStep - 1);
      }
    },
  }));
}

type PanelStoreApi = ReturnType<typeof createPanelStore>;

export const PanelStoreContext = createContext<PanelStoreApi | null>(null);

export function usePanelStore<T>(selector: (state: PanelStore) => T): T {
  const store = useContext(PanelStoreContext);
  if (!store) throw new Error('usePanelStore must be used within PanelStoreContext');
  return useStore(store, selector);
}
