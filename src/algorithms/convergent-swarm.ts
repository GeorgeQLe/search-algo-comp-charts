import type { AlgorithmStep, AlgorithmResult, AlgorithmEntry } from '../types/algorithm.ts';
import type { Coord, GridState } from '../types/grid.ts';
import { coordKey } from '../types/grid.ts';
import { getNeighbors } from './utils/neighbors.ts';
import { MinHeap } from './utils/priority-queue.ts';
import { manhattan } from './utils/heuristics.ts';

function* convergentSwarm(
  grid: GridState,
  start: Coord,
  end: Coord,
): Generator<AlgorithmStep, AlgorithmResult, void> {
  // Convergent Swarm: starts wide like Swarm but converges faster
  // Uses an accelerating convergence curve toward the best-known corridor
  const gCost = new Map<string, number>();
  const parentMap = new Map<string, Coord>();
  const heap = new MinHeap<Coord>();
  let nodesVisited = 0;
  let bestHeuristic = Infinity;

  const startKey = coordKey(start);
  gCost.set(startKey, 0);
  heap.push(start, 0);

  while (!heap.isEmpty()) {
    const current = heap.pop()!;
    const currentKey = coordKey(current);
    const currentG = gCost.get(currentKey)!;
    nodesVisited++;

    const currentH = manhattan(current, end);
    if (currentH < bestHeuristic) {
      bestHeuristic = currentH;
    }

    yield { type: 'visit', coord: current, cost: currentG };

    if (current[0] === end[0] && current[1] === end[1]) {
      const path = reconstructPath(parentMap, start, end);
      for (const coord of path) {
        yield { type: 'path', coord };
      }
      return { path, nodesVisited, pathFound: true };
    }

    for (const neighbor of getNeighbors(grid, current)) {
      const nKey = coordKey(neighbor);
      const weight = grid.cells[neighbor[0]][neighbor[1]].weight;
      const tentativeG = currentG + weight;

      if (!gCost.has(nKey) || tentativeG < gCost.get(nKey)!) {
        gCost.set(nKey, tentativeG);
        parentMap.set(nKey, current);

        const h = manhattan(neighbor, end);
        const totalNodes = grid.rows * grid.cols;
        // Convergent: uses quadratic convergence (progress^2)
        // making it snap to the best corridor faster than regular swarm
        const progress = Math.min(nodesVisited / (totalNodes * 0.2), 1);
        const convergence = progress * progress; // Quadratic convergence
        // Additionally penalize nodes far from the best-known heuristic
        const deviation = Math.max(0, h - bestHeuristic);
        const f = tentativeG * convergence + h * (1.5 - convergence) + deviation * convergence;

        heap.push(neighbor, f);
        yield { type: 'frontier', coord: neighbor, parent: current, cost: tentativeG };
      }
    }
  }

  return { path: [], nodesVisited, pathFound: false };
}

function reconstructPath(parentMap: Map<string, Coord>, start: Coord, end: Coord): Coord[] {
  const path: Coord[] = [];
  let current: Coord | undefined = end;
  while (current && !(current[0] === start[0] && current[1] === start[1])) {
    path.unshift(current);
    current = parentMap.get(coordKey(current));
  }
  path.unshift(start);
  return path;
}

export const convergentSwarmEntry: AlgorithmEntry = {
  meta: {
    id: 'convergent-swarm',
    name: 'Convergent Swarm',
    category: 'heuristic',
    description: 'Convergent Swarm starts wide like Swarm but uses quadratic convergence to snap toward the best corridor faster. Balances exploration with exploitation.',
    timeComplexity: 'O(E log V)',
    spaceComplexity: 'O(V)',
    weighted: true,
    guaranteesShortestPath: false,
    directional: '4-dir',
  },
  run: convergentSwarm,
};
