import type { AlgorithmStep, AlgorithmResult, AlgorithmEntry } from '../types/algorithm.ts';
import type { Coord, GridState } from '../types/grid.ts';
import { coordKey } from '../types/grid.ts';
import { getNeighbors } from './utils/neighbors.ts';
import { MinHeap } from './utils/priority-queue.ts';
import { manhattan } from './utils/heuristics.ts';

function* aStar(grid: GridState, start: Coord, end: Coord): Generator<AlgorithmStep, AlgorithmResult, void> {
  const parentMap = new Map<string, Coord>();
  const gCost = new Map<string, number>();
  const openHeap = new MinHeap<Coord>();
  let nodesVisited = 0;

  const startKey = coordKey(start);
  gCost.set(startKey, 0);
  openHeap.push(start, manhattan(start, end));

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
        const f = tentativeG + manhattan(neighbor, end);
        openHeap.push(neighbor, f);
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

export const aStarEntry: AlgorithmEntry = {
  meta: {
    id: 'a-star',
    name: 'A*',
    category: 'informed',
    description: 'A* Search uses f(n) = g(n) + h(n) to combine actual path cost with a heuristic estimate. Guarantees the shortest path when the heuristic is admissible.',
    timeComplexity: 'O(E log V)',
    spaceComplexity: 'O(V)',
    weighted: true,
    guaranteesShortestPath: true,
    directional: '4-dir',
  },
  run: aStar,
};
