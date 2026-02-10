import type { AlgorithmStep, AlgorithmResult, AlgorithmEntry } from '../types/algorithm.ts';
import type { Coord, GridState } from '../types/grid.ts';
import { coordKey } from '../types/grid.ts';
import { getNeighbors } from './utils/neighbors.ts';
import { MinHeap } from './utils/priority-queue.ts';

function* dijkstra(grid: GridState, start: Coord, end: Coord): Generator<AlgorithmStep, AlgorithmResult, void> {
  const dist = new Map<string, number>();
  const parentMap = new Map<string, Coord>();
  const heap = new MinHeap<Coord>();
  let nodesVisited = 0;

  const startKey = coordKey(start);
  dist.set(startKey, 0);
  heap.push(start, 0);

  while (!heap.isEmpty()) {
    const current = heap.pop()!;
    const currentKey = coordKey(current);
    const currentCost = dist.get(currentKey)!;

    nodesVisited++;

    yield { type: 'visit', coord: current, cost: currentCost };

    if (current[0] === end[0] && current[1] === end[1]) {
      const path = reconstructPath(parentMap, start, end);
      for (const coord of path) {
        yield { type: 'path', coord };
      }
      return { path, nodesVisited, pathFound: true };
    }

    for (const neighbor of getNeighbors(grid, current)) {
      const key = coordKey(neighbor);
      const weight = grid.cells[neighbor[0]][neighbor[1]].weight;
      const newCost = currentCost + weight;
      const prevCost = dist.get(key);

      if (prevCost === undefined || newCost < prevCost) {
        dist.set(key, newCost);
        parentMap.set(key, current);
        heap.push(neighbor, newCost);
        yield { type: 'frontier', coord: neighbor, parent: current, cost: newCost };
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

export const dijkstraEntry: AlgorithmEntry = {
  meta: {
    id: 'dijkstra',
    name: "Dijkstra's",
    category: 'weighted',
    description: "Dijkstra's algorithm finds the shortest path by always expanding the lowest-cost node. Guarantees shortest path on weighted grids with non-negative weights.",
    timeComplexity: 'O((V + E) log V)',
    spaceComplexity: 'O(V)',
    weighted: true,
    guaranteesShortestPath: true,
    directional: '4-dir',
  },
  run: dijkstra,
};
