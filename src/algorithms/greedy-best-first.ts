import type { AlgorithmStep, AlgorithmResult, AlgorithmEntry } from '../types/algorithm.ts';
import type { Coord, GridState } from '../types/grid.ts';
import { coordKey } from '../types/grid.ts';
import { getNeighbors } from './utils/neighbors.ts';
import { MinHeap } from './utils/priority-queue.ts';
import { manhattan } from './utils/heuristics.ts';

function* greedyBestFirst(grid: GridState, start: Coord, end: Coord): Generator<AlgorithmStep, AlgorithmResult, void> {
  const visited = new Set<string>();
  const parentMap = new Map<string, Coord>();
  const openHeap = new MinHeap<Coord>();
  let nodesVisited = 0;

  visited.add(coordKey(start));
  openHeap.push(start, manhattan(start, end));

  while (!openHeap.isEmpty()) {
    const current = openHeap.pop()!;
    nodesVisited++;

    yield { type: 'visit', coord: current };

    if (current[0] === end[0] && current[1] === end[1]) {
      const path = reconstructPath(parentMap, start, end);
      for (const coord of path) {
        yield { type: 'path', coord };
      }
      return { path, nodesVisited, pathFound: true };
    }

    for (const neighbor of getNeighbors(grid, current)) {
      const neighborKey = coordKey(neighbor);
      if (!visited.has(neighborKey)) {
        visited.add(neighborKey);
        parentMap.set(neighborKey, current);
        const h = manhattan(neighbor, end);
        openHeap.push(neighbor, h);
        yield { type: 'frontier', coord: neighbor, parent: current, cost: h };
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

export const greedyBestFirstEntry: AlgorithmEntry = {
  meta: {
    id: 'greedy-best-first',
    name: 'Greedy Best-First',
    category: 'informed',
    description: 'Greedy Best-First Search expands the node closest to the goal by heuristic estimate alone. Fast but does not guarantee the shortest path.',
    timeComplexity: 'O(E log V)',
    spaceComplexity: 'O(V)',
    weighted: false,
    guaranteesShortestPath: false,
    directional: '4-dir',
  },
  run: greedyBestFirst,
};
