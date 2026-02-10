import type { Coord, GridState } from './grid.ts';

export type StepType = 'visit' | 'frontier' | 'path' | 'visit-reverse' | 'jump' | 'relax' | 'sample';

export interface AlgorithmStep {
  type: StepType;
  coord: Coord;
  parent?: Coord;
  cost?: number;
  direction?: 'forward' | 'backward';
}

export interface AlgorithmResult {
  path: Coord[];
  nodesVisited: number;
  pathFound: boolean;
  warning?: string;
}

export type AlgorithmGenerator = (
  grid: GridState,
  start: Coord,
  end: Coord,
) => Generator<AlgorithmStep, AlgorithmResult, void>;

export type AlgorithmCategory = 'unweighted' | 'weighted' | 'informed' | 'incremental' | 'all-pairs' | 'heuristic' | 'probabilistic';

export interface AlgorithmMeta {
  id: string;
  name: string;
  category: AlgorithmCategory;
  description: string;
  timeComplexity: string;
  spaceComplexity: string;
  weighted: boolean;
  guaranteesShortestPath: boolean;
  directional: '4-dir' | '8-dir';
}

export interface AlgorithmEntry {
  meta: AlgorithmMeta;
  run: AlgorithmGenerator;
}
