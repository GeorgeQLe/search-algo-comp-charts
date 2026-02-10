import type { AlgorithmStep, AlgorithmResult, AlgorithmEntry } from '../types/algorithm.ts';
import type { Coord, GridState } from '../types/grid.ts';
import { coordKey } from '../types/grid.ts';
import { getNeighbors } from './utils/neighbors.ts';

function* wavefront(
  grid: GridState,
  start: Coord,
  end: Coord,
): Generator<AlgorithmStep, AlgorithmResult, void> {
  let nodesVisited = 0;

  // Phase 1: BFS from end to compute distance field
  const dist = new Map<string, number>();
  const queue: Coord[] = [end];
  dist.set(coordKey(end), 0);

  while (queue.length > 0) {
    const current = queue.shift()!;
    const currentDist = dist.get(coordKey(current))!;
    nodesVisited++;

    yield { type: 'visit', coord: current, cost: currentDist };

    for (const neighbor of getNeighbors(grid, current)) {
      const key = coordKey(neighbor);
      if (!dist.has(key)) {
        dist.set(key, currentDist + 1);
        queue.push(neighbor);
        yield { type: 'frontier', coord: neighbor, parent: current, cost: currentDist + 1 };
      }
    }
  }

  // Phase 2: Gradient descent from start following decreasing distance
  const startKey = coordKey(start);
  if (!dist.has(startKey)) {
    return { path: [], nodesVisited, pathFound: false };
  }

  const path: Coord[] = [start];
  let current = start;

  while (!(current[0] === end[0] && current[1] === end[1])) {
    let bestNeighbor: Coord | null = null;
    let bestDist = Infinity;

    for (const neighbor of getNeighbors(grid, current)) {
      const d = dist.get(coordKey(neighbor));
      if (d !== undefined && d < bestDist) {
        bestDist = d;
        bestNeighbor = neighbor;
      }
    }

    if (!bestNeighbor) break;
    path.push(bestNeighbor);
    current = bestNeighbor;
  }

  for (const coord of path) {
    yield { type: 'path', coord };
  }

  return { path, nodesVisited, pathFound: current[0] === end[0] && current[1] === end[1] };
}

export const wavefrontEntry: AlgorithmEntry = {
  meta: {
    id: 'wavefront',
    name: 'Wavefront',
    category: 'unweighted',
    description: 'Wavefront (Brushfire) computes a distance field via BFS from the goal, then follows the gradient descent from start to goal. Creates beautiful concentric distance rings.',
    timeComplexity: 'O(V + E)',
    spaceComplexity: 'O(V)',
    weighted: false,
    guaranteesShortestPath: true,
    directional: '4-dir',
  },
  run: wavefront,
};
