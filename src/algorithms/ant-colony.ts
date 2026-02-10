import type { AlgorithmStep, AlgorithmResult, AlgorithmEntry } from '../types/algorithm.ts';
import type { Coord, GridState } from '../types/grid.ts';
import { coordKey } from '../types/grid.ts';
import { manhattan } from './utils/heuristics.ts';

const NUM_ANTS = 10;
const NUM_ITERATIONS = 20;
const ALPHA = 1;     // pheromone importance
const BETA = 2;      // heuristic importance
const EVAP = 0.3;    // evaporation rate
const Q = 100;       // pheromone deposit factor
const INIT_PHEROMONE = 0.1;

function* antColony(
  grid: GridState,
  start: Coord,
  end: Coord,
): Generator<AlgorithmStep, AlgorithmResult, void> {
  let nodesVisited = 0;

  // Initialize pheromone matrix
  const pheromone = new Map<string, number>();
  for (let r = 0; r < grid.rows; r++) {
    for (let c = 0; c < grid.cols; c++) {
      if (grid.cells[r][c].type !== 'wall') {
        pheromone.set(coordKey([r, c]), INIT_PHEROMONE);
      }
    }
  }

  let bestPath: Coord[] | null = null;
  let bestCost = Infinity;

  const dirs: Coord[] = [[-1, 0], [1, 0], [0, -1], [0, 1]];

  for (let iteration = 0; iteration < NUM_ITERATIONS; iteration++) {
    const antPaths: Coord[][] = [];
    const antCosts: number[] = [];

    for (let ant = 0; ant < NUM_ANTS; ant++) {
      const path: Coord[] = [start];
      const visited = new Set<string>([coordKey(start)]);
      let current = start;
      let cost = 0;
      let found = false;

      const maxSteps = grid.rows * grid.cols;

      for (let step = 0; step < maxSteps; step++) {
        if (current[0] === end[0] && current[1] === end[1]) {
          found = true;
          break;
        }

        // Get valid neighbors
        const candidates: { coord: Coord; prob: number }[] = [];
        let totalProb = 0;

        for (const [dr, dc] of dirs) {
          const nr = current[0] + dr;
          const nc = current[1] + dc;
          if (nr < 0 || nr >= grid.rows || nc < 0 || nc >= grid.cols) continue;
          if (grid.cells[nr][nc].type === 'wall') continue;

          const neighbor: Coord = [nr, nc];
          const key = coordKey(neighbor);
          if (visited.has(key)) continue;

          const tau = pheromone.get(key) ?? INIT_PHEROMONE;
          const h = manhattan(neighbor, end);
          const eta = h > 0 ? 1 / h : 10;
          const prob = Math.pow(tau, ALPHA) * Math.pow(eta, BETA);
          candidates.push({ coord: neighbor, prob });
          totalProb += prob;
        }

        if (candidates.length === 0) break;

        // Roulette wheel selection
        let r = Math.random() * totalProb;
        let chosen = candidates[0];
        for (const c of candidates) {
          r -= c.prob;
          if (r <= 0) {
            chosen = c;
            break;
          }
        }

        const moveCost = grid.cells[chosen.coord[0]][chosen.coord[1]].weight;
        cost += moveCost;
        visited.add(coordKey(chosen.coord));
        path.push(chosen.coord);
        current = chosen.coord;
        nodesVisited++;

        yield { type: 'visit', coord: chosen.coord, parent: path[path.length - 2] };

        if (step % 3 === 0) {
          yield { type: 'sample', coord: chosen.coord, cost: pheromone.get(coordKey(chosen.coord)) };
        }
      }

      if (found) {
        antPaths.push(path);
        antCosts.push(cost);

        if (cost < bestCost) {
          bestCost = cost;
          bestPath = [...path];
        }
      }
    }

    // Evaporate pheromones
    for (const [key, val] of pheromone) {
      pheromone.set(key, val * (1 - EVAP));
    }

    // Deposit pheromones on successful paths
    for (let i = 0; i < antPaths.length; i++) {
      const deposit = Q / antCosts[i];
      for (const coord of antPaths[i]) {
        const key = coordKey(coord);
        pheromone.set(key, (pheromone.get(key) ?? 0) + deposit);
      }
    }
  }

  if (bestPath) {
    for (const coord of bestPath) {
      yield { type: 'path', coord };
    }
    return { path: bestPath, nodesVisited, pathFound: true };
  }

  return { path: [], nodesVisited, pathFound: false };
}

export const antColonyEntry: AlgorithmEntry = {
  meta: {
    id: 'ant-colony',
    name: 'Ant Colony',
    category: 'probabilistic',
    description: 'Ant Colony Optimization uses 10 ants over 20 iterations. Ants build paths probabilistically based on pheromone trails and heuristic distance. Pheromones evaporate and accumulate on good paths.',
    timeComplexity: 'O(iter × ants × V)',
    spaceComplexity: 'O(V)',
    weighted: true,
    guaranteesShortestPath: false,
    directional: '4-dir',
  },
  run: antColony,
};
