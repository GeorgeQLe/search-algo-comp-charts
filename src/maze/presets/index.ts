import type { GridState } from '../../types/grid.ts';
import { createEmptyGrid } from '../../types/grid.ts';
import { generateRandomWalls } from '../generators/random-walls.ts';
import { generateRecursiveBacktracker } from '../generators/recursive-backtracker.ts';
import { generateRecursiveDivision } from '../generators/recursive-division.ts';
import { generatePrims } from '../generators/prims.ts';
import { generateKruskals } from '../generators/kruskals.ts';

export interface MazePreset {
  id: string;
  name: string;
  description: string;
  recommendedAlgorithms: string[];
  generate: (rows?: number, cols?: number) => GridState;
}

/**
 * Apply random weights to all non-wall, non-start, non-end cells.
 * Cells with weights get type 'weight'.
 */
function applyRandomWeights(grid: GridState, min: number, max: number): GridState {
  for (const row of grid.cells) {
    for (const cell of row) {
      if (cell.type === 'empty') {
        const w = Math.floor(Math.random() * (max - min + 1)) + min;
        cell.type = 'weight';
        cell.weight = w;
      }
    }
  }
  return grid;
}

/**
 * Apply random weights including negative values to empty cells.
 * Some cells get negative weight (-1), others get positive weights.
 */
function applyMixedWeights(grid: GridState, negativeChance: number): GridState {
  for (const row of grid.cells) {
    for (const cell of row) {
      if (cell.type === 'empty') {
        if (Math.random() < negativeChance) {
          cell.type = 'weight';
          cell.weight = -1;
        } else {
          const w = Math.floor(Math.random() * 5) + 1;
          cell.type = 'weight';
          cell.weight = w;
        }
      }
    }
  }
  return grid;
}

export const mazePresets: MazePreset[] = [
  {
    id: 'sparse-obstacles',
    name: 'Sparse Obstacles',
    description: 'A large grid with 15% randomly placed walls -- ideal for BFS to find shortest paths.',
    recommendedAlgorithms: ['bfs'],
    generate: (rows = 35, cols = 55) => generateRandomWalls(rows, cols, 0.15),
  },
  {
    id: 'dense-corridors',
    name: 'Dense Corridors',
    description: 'A tight maze carved by recursive backtracker -- great for DFS depth-first exploration.',
    recommendedAlgorithms: ['dfs'],
    generate: (rows = 31, cols = 51) => generateRecursiveBacktracker(rows, cols),
  },
  {
    id: 'weighted-terrain',
    name: 'Weighted Terrain',
    description: 'An open grid with random weights from 1 to 10 -- showcases Dijkstra finding the lowest-cost path.',
    recommendedAlgorithms: ['dijkstra'],
    generate: (rows = 25, cols = 45) => {
      const grid = createEmptyGrid(rows, cols);
      return applyRandomWeights(grid, 1, 10);
    },
  },
  {
    id: 'weighted-obstacles',
    name: 'Weighted Obstacles',
    description: 'Random walls combined with weighted cells -- A* uses heuristic + weight to find optimal paths efficiently.',
    recommendedAlgorithms: ['a-star'],
    generate: (rows = 25, cols = 45) => {
      const grid = generateRandomWalls(rows, cols, 0.2);
      for (const row of grid.cells) {
        for (const cell of row) {
          if (cell.type === 'empty') {
            const w = Math.floor(Math.random() * 8) + 1;
            cell.type = 'weight';
            cell.weight = w;
          }
        }
      }
      return grid;
    },
  },
  {
    id: 'open-field',
    name: 'Open Field',
    description: 'A mostly open grid with 10% walls -- Greedy Best-First races toward the goal using heuristics.',
    recommendedAlgorithms: ['greedy-best-first'],
    generate: (rows = 25, cols = 45) => generateRandomWalls(rows, cols, 0.1),
  },
  {
    id: 'large-sparse',
    name: 'Large Sparse',
    description: 'A large grid with 20% scattered walls -- Bidirectional BFS searches from both ends to meet in the middle.',
    recommendedAlgorithms: ['bidirectional-bfs'],
    generate: (rows = 41, cols = 61) => generateRandomWalls(rows, cols, 0.2),
  },
  {
    id: 'narrow-passages',
    name: 'Narrow Passages',
    description: 'Recursive division creates rooms with narrow openings -- IDA* uses iterative deepening to navigate them.',
    recommendedAlgorithms: ['ida-star'],
    generate: (rows = 31, cols = 51) => generateRecursiveDivision(rows, cols),
  },
  {
    id: 'open-arena',
    name: 'Open Arena',
    description: 'A wide-open grid with few walls (10%) -- JPS excels by jumping over empty space in 8 directions.',
    recommendedAlgorithms: ['jps'],
    generate: (rows = 31, cols = 51) => generateRandomWalls(rows, cols, 0.1),
  },
  {
    id: 'dynamic-maze',
    name: 'Dynamic Maze',
    description: 'A recursive backtracker maze for D* Lite -- designed for scenarios where the grid may change during search.',
    recommendedAlgorithms: ['d-star-lite'],
    generate: (rows = 31, cols = 51) => generateRecursiveBacktracker(rows, cols),
  },
  {
    id: 'negative-weights',
    name: 'Negative Weights',
    description: 'An open grid where some cells have weight -1 -- only Bellman-Ford can handle negative edge weights correctly.',
    recommendedAlgorithms: ['bellman-ford'],
    generate: (rows = 21, cols = 35) => {
      const grid = createEmptyGrid(rows, cols);
      return applyMixedWeights(grid, 0.15);
    },
  },
  {
    id: 'tiny-grid',
    name: 'Tiny Grid',
    description: 'A small 10x10 grid with 20% walls -- Floyd-Warshall computes all-pairs shortest paths on this compact graph.',
    recommendedAlgorithms: ['floyd-warshall'],
    generate: (rows = 10, cols = 10) => generateRandomWalls(rows, cols, 0.2),
  },
  {
    id: 'bottleneck-corridors',
    name: 'Bottleneck Corridors',
    description: "Prim's algorithm creates a maze with winding corridors and bottlenecks -- Swarm search explores multiple fronts.",
    recommendedAlgorithms: ['swarm'],
    generate: (rows = 31, cols = 51) => generatePrims(rows, cols),
  },
  {
    id: 'clear-corridor',
    name: 'Clear Corridor',
    description: "Kruskal's algorithm produces a maze with longer open stretches -- Convergent Swarm focuses its multi-front search.",
    recommendedAlgorithms: ['convergent-swarm'],
    generate: (rows = 31, cols = 51) => generateKruskals(rows, cols),
  },
  {
    id: 'long-detour',
    name: 'Long Detour',
    description: 'A horizontal wall barrier forces a long detour -- Weighted A* trades optimality for speed with its inflated heuristic.',
    recommendedAlgorithms: ['weighted-a-star'],
    generate: (rows = 25, cols = 45) => {
      const grid = createEmptyGrid(rows, cols);
      // Horizontal wall across the middle with one gap
      const wallRow = Math.floor(rows / 2);
      const gapCol = Math.floor(cols * 0.8);
      for (let c = 0; c < cols; c++) {
        if (c !== gapCol && grid.cells[wallRow][c].type === 'empty') {
          grid.cells[wallRow][c].type = 'wall';
        }
      }
      return applyRandomWeights(grid, 1, 5);
    },
  },
  {
    id: 'layered-rooms',
    name: 'Layered Rooms',
    description: 'Recursive division creates layered rooms -- IDDFS gradually explores deeper layers with each iteration.',
    recommendedAlgorithms: ['iddfs'],
    generate: (rows = 31, cols = 51) => generateRecursiveDivision(rows, cols),
  },
  {
    id: 'island-gaps',
    name: 'Island Gaps',
    description: 'Random walls at 30% density create island-like clusters -- Wavefront produces beautiful concentric distance rings.',
    recommendedAlgorithms: ['wavefront'],
    generate: (rows = 35, cols = 55) => generateRandomWalls(rows, cols, 0.3),
  },
  {
    id: 'wide-scatter',
    name: 'Wide Scatter',
    description: 'A large grid with 25% scattered walls -- Beam Search races its narrow frontier toward the goal.',
    recommendedAlgorithms: ['beam-search'],
    generate: (rows = 35, cols = 55) => generateRandomWalls(rows, cols, 0.25),
  },
  {
    id: 'heavy-weighted',
    name: 'Heavy Weighted',
    description: 'An open grid with weights from 1 to 15 -- Bidirectional Dijkstra explores cost-aware search from both ends.',
    recommendedAlgorithms: ['bidirectional-dijkstra'],
    generate: (rows = 25, cols = 45) => {
      const grid = createEmptyGrid(rows, cols);
      return applyRandomWeights(grid, 1, 15);
    },
  },
  {
    id: 'sparse-pillars',
    name: 'Sparse Pillars',
    description: 'Scattered 2x2 wall clusters act as pillars -- Theta* finds smooth any-angle paths around them.',
    recommendedAlgorithms: ['theta-star'],
    generate: (rows = 31, cols = 51) => {
      const grid = createEmptyGrid(rows, cols);
      // Place 2x2 pillar clusters
      for (let r = 2; r < rows - 3; r += 5) {
        for (let c = 2; c < cols - 3; c += 7) {
          if (Math.random() < 0.6) {
            for (let dr = 0; dr < 2; dr++) {
              for (let dc = 0; dc < 2; dc++) {
                if (grid.cells[r + dr][c + dc].type === 'empty') {
                  grid.cells[r + dr][c + dc].type = 'wall';
                }
              }
            }
          }
        }
      }
      return grid;
    },
  },
  {
    id: 'zigzag-corridor',
    name: 'Zigzag Corridor',
    description: 'Recursive division creates zigzag corridors -- Fringe Search uses iterative threshold deepening to navigate them.',
    recommendedAlgorithms: ['fringe-search'],
    generate: (rows = 31, cols = 51) => generateRecursiveDivision(rows, cols),
  },
  {
    id: 'memory-pressure',
    name: 'Memory Pressure',
    description: 'A large recursive backtracker maze pushes SMA* to its 500-node memory limit, forcing node eviction and re-expansion.',
    recommendedAlgorithms: ['sma-star'],
    generate: (rows = 41, cols = 61) => generateRecursiveBacktracker(rows, cols),
  },
  {
    id: 'dynamic-weighted',
    name: 'Dynamic Weighted',
    description: 'Random walls with weights simulate a changing weighted environment -- LPA* demonstrates forward incremental replanning.',
    recommendedAlgorithms: ['lpa-star'],
    generate: (rows = 25, cols = 45) => {
      const grid = generateRandomWalls(rows, cols, 0.15);
      return applyRandomWeights(grid, 1, 5);
    },
  },
  {
    id: 'force-field',
    name: 'Force Field',
    description: 'Sparse random walls at 15% -- Potential Field shows attractive/repulsive force interaction and local minima traps.',
    recommendedAlgorithms: ['potential-field'],
    generate: (rows = 25, cols = 45) => generateRandomWalls(rows, cols, 0.15),
  },
  {
    id: 'open-expanse',
    name: 'Open Expanse',
    description: 'A large grid with only 10% walls -- RRT grows its random tree across the open space to reach the goal.',
    recommendedAlgorithms: ['rrt'],
    generate: (rows = 41, cols = 61) => generateRandomWalls(rows, cols, 0.1),
  },
  {
    id: 'pheromone-trails',
    name: 'Pheromone Trails',
    description: 'Random walls at 20% create varied paths -- Ant Colony Optimization shows pheromone convergence over iterations.',
    recommendedAlgorithms: ['ant-colony'],
    generate: (rows = 25, cols = 45) => generateRandomWalls(rows, cols, 0.2),
  },
  {
    id: 'symmetric-maze',
    name: 'Symmetric Maze',
    description: "Kruskal's algorithm produces a symmetric maze -- NBA* efficiently meets in the middle with bidirectional A* search.",
    recommendedAlgorithms: ['nba-star'],
    generate: (rows = 31, cols = 51) => generateKruskals(rows, cols),
  },
];
