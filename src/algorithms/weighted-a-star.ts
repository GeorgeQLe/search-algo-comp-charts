import type { AlgorithmStep, AlgorithmResult, AlgorithmEntry } from '../types/algorithm.ts';
import type { Coord, GridState } from '../types/grid.ts';
import { coordKey } from '../types/grid.ts';
import { getNeighbors } from './utils/neighbors.ts';
import { MinHeap } from './utils/priority-queue.ts';
import { manhattan } from './utils/heuristics.ts';
import { reconstructPath } from './utils/reconstruct-path.ts';

const W = 1.5;

function* weightedAStar(grid: GridState, start: Coord, end: Coord): Generator<AlgorithmStep, AlgorithmResult, void> {
  const parentMap = new Map<string, Coord>();
  const gCost = new Map<string, number>();
  const openHeap = new MinHeap<Coord>();
  let nodesVisited = 0;

  const startKey = coordKey(start);
  gCost.set(startKey, 0);
  openHeap.push(start, W * manhattan(start, end));

  while (!openHeap.isEmpty()) {
    const current = openHeap.pop()!;
    const currentKey = coordKey(current);
    const currentG = gCost.get(currentKey)!;
    nodesVisited++;

    yield { type: 'visit', coord: current, cost: currentG };

    if (current[0] === end[0] && current[1] === end[1]) {
      const path = reconstructPath(parentMap, start, end);
      for (const coord of path) {
        yield { type: 'path', coord };
      }
      return { path, nodesVisited, pathFound: true };
    }

    for (const neighbor of getNeighbors(grid, current)) {
      const neighborKey = coordKey(neighbor);
      const moveCost = grid.cells[neighbor[0]][neighbor[1]].weight;
      const tentativeG = currentG + moveCost;

      if (!gCost.has(neighborKey) || tentativeG < gCost.get(neighborKey)!) {
        gCost.set(neighborKey, tentativeG);
        parentMap.set(neighborKey, current);
        const f = tentativeG + W * manhattan(neighbor, end);
        openHeap.push(neighbor, f);
        yield { type: 'frontier', coord: neighbor, parent: current, cost: tentativeG };
      }
    }
  }

  return { path: [], nodesVisited, pathFound: false };
}

export const weightedAStarEntry: AlgorithmEntry = {
  meta: {
    id: 'weighted-a-star',
    name: 'Weighted A*',
    category: 'informed',
    description: 'Weighted A* uses f(n) = g(n) + W*h(n) with W=1.5 to trade optimality for speed. Expands fewer nodes than A* but may find suboptimal paths.',
    timeComplexity: 'O(E log V)',
    spaceComplexity: 'O(V)',
    weighted: true,
    guaranteesShortestPath: false,
    directional: '4-dir',
  },
  run: weightedAStar,
};
