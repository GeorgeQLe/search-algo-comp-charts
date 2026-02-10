import type { AlgorithmStep, AlgorithmResult, AlgorithmEntry } from '../types/algorithm.ts';
import type { Coord, GridState } from '../types/grid.ts';
import { coordKey } from '../types/grid.ts';
import { getNeighbors } from './utils/neighbors.ts';
import { MinHeap } from './utils/priority-queue.ts';
import { euclidean } from './utils/heuristics.ts';
import { lineOfSight } from './utils/line-of-sight.ts';
import { reconstructPath } from './utils/reconstruct-path.ts';

function* thetaStar(
  grid: GridState,
  start: Coord,
  end: Coord,
): Generator<AlgorithmStep, AlgorithmResult, void> {
  const parentMap = new Map<string, Coord>();
  const gCost = new Map<string, number>();
  const openHeap = new MinHeap<Coord>();
  const closed = new Set<string>();
  let nodesVisited = 0;

  const startKey = coordKey(start);
  gCost.set(startKey, 0);
  openHeap.push(start, euclidean(start, end));

  while (!openHeap.isEmpty()) {
    const current = openHeap.pop()!;
    const currentKey = coordKey(current);

    if (closed.has(currentKey)) continue;
    closed.add(currentKey);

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

    const parent = parentMap.get(currentKey) ?? current;

    for (const neighbor of getNeighbors(grid, current, '8-dir')) {
      const neighborKey = coordKey(neighbor);
      if (closed.has(neighborKey)) continue;

      const parentG = gCost.get(coordKey(parent)) ?? 0;

      // Theta* path 2: try line-of-sight from parent(current) to neighbor
      if (lineOfSight(grid, parent, neighbor)) {
        const tentativeG = parentG + euclidean(parent, neighbor);
        if (!gCost.has(neighborKey) || tentativeG < gCost.get(neighborKey)!) {
          gCost.set(neighborKey, tentativeG);
          parentMap.set(neighborKey, parent);
          openHeap.push(neighbor, tentativeG + euclidean(neighbor, end));
          yield { type: 'frontier', coord: neighbor, parent: parent, cost: tentativeG };
        }
      } else {
        // Path 1: normal A* update
        const moveCost = euclidean(current, neighbor);
        const tentativeG = currentG + moveCost;
        if (!gCost.has(neighborKey) || tentativeG < gCost.get(neighborKey)!) {
          gCost.set(neighborKey, tentativeG);
          parentMap.set(neighborKey, current);
          openHeap.push(neighbor, tentativeG + euclidean(neighbor, end));
          yield { type: 'frontier', coord: neighbor, parent: current, cost: tentativeG };
        }
      }
    }
  }

  return { path: [], nodesVisited, pathFound: false };
}

export const thetaStarEntry: AlgorithmEntry = {
  meta: {
    id: 'theta-star',
    name: 'Theta*',
    category: 'informed',
    description: 'Theta* is an any-angle pathfinding algorithm that extends A* with line-of-sight checks. It produces shorter, more natural paths by allowing diagonal shortcuts when no wall blocks the way.',
    timeComplexity: 'O(E log V)',
    spaceComplexity: 'O(V)',
    weighted: true,
    guaranteesShortestPath: false,
    directional: '8-dir',
  },
  run: thetaStar,
};
