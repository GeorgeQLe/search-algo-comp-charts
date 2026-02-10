import { create } from 'zustand';
import type { PlaybackMode } from '../types/playback.ts';

interface ComparisonStore {
  selectedAlgorithms: string[];
  playbackMode: PlaybackMode;
  isRunning: boolean;
  setSelectedAlgorithms: (ids: string[]) => void;
  toggleAlgorithm: (id: string) => void;
  setPlaybackMode: (mode: PlaybackMode) => void;
  setIsRunning: (running: boolean) => void;
}

export const useComparisonStore = create<ComparisonStore>((set) => ({
  selectedAlgorithms: ['bfs'],
  playbackMode: 'sync',
  isRunning: false,

  setSelectedAlgorithms: (ids) => set({ selectedAlgorithms: ids }),

  toggleAlgorithm: (id) =>
    set((state) => {
      const has = state.selectedAlgorithms.includes(id);
      if (has) {
        if (state.selectedAlgorithms.length <= 1) return state;
        return { selectedAlgorithms: state.selectedAlgorithms.filter((a) => a !== id) };
      }
      if (state.selectedAlgorithms.length >= 4) return state;
      return { selectedAlgorithms: [...state.selectedAlgorithms, id] };
    }),

  setPlaybackMode: (mode) => set({ playbackMode: mode }),
  setIsRunning: (running) => set({ isRunning: running }),
}));
