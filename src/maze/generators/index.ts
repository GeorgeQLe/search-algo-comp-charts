import type { GridState } from '../../types/grid.ts';
import { generateRecursiveBacktracker } from './recursive-backtracker.ts';
import { generateRandomWalls } from './random-walls.ts';
import { generatePrims } from './prims.ts';
import { generateKruskals } from './kruskals.ts';
import { generateRecursiveDivision } from './recursive-division.ts';

export interface MazeGenerator {
  id: string;
  name: string;
  generate: (rows: number, cols: number) => GridState;
}

export const mazeGenerators: MazeGenerator[] = [
  {
    id: 'recursive-backtracker',
    name: 'Recursive Backtracker',
    generate: generateRecursiveBacktracker,
  },
  {
    id: 'random-walls',
    name: 'Random Walls',
    generate: (rows, cols) => generateRandomWalls(rows, cols),
  },
  {
    id: 'prims',
    name: "Prim's Algorithm",
    generate: generatePrims,
  },
  {
    id: 'kruskals',
    name: "Kruskal's Algorithm",
    generate: generateKruskals,
  },
  {
    id: 'recursive-division',
    name: 'Recursive Division',
    generate: generateRecursiveDivision,
  },
];

export {
  generateRecursiveBacktracker,
  generateRandomWalls,
  generatePrims,
  generateKruskals,
  generateRecursiveDivision,
};
