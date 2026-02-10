import { useCallback } from 'react';
import type { AlgorithmGenerator, AlgorithmResult } from '../types/algorithm.ts';
import type { StepSnapshot } from '../types/playback.ts';
import type { GridState, Coord } from '../types/grid.ts';

interface RunResult {
  steps: StepSnapshot[];
  result: AlgorithmResult;
}

export function useAlgorithmRunner() {
  const run = useCallback(
    (algorithm: AlgorithmGenerator, grid: GridState, start: Coord, end: Coord): RunResult => {
      const generator = algorithm(grid, start, end);
      const steps: StepSnapshot[] = [];
      let index = 0;
      let iterResult = generator.next();

      while (!iterResult.done) {
        steps.push({ step: iterResult.value, index });
        index++;
        iterResult = generator.next();
      }

      return { steps, result: iterResult.value };
    },
    [],
  );

  return { run };
}
