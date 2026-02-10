import type { AlgorithmStep, AlgorithmResult, AlgorithmEntry } from '../types/algorithm.ts';
import type { Coord, GridState } from '../types/grid.ts';
import { coordKey } from '../types/grid.ts';
import { getNeighbors } from './utils/neighbors.ts';
import { reconstructPath } from './utils/reconstruct-path.ts';

function* bfs(grid: GridState, start: Coord, end: Coord): Generator<AlgorithmStep, AlgorithmResult, void> {
  const visited = new Set<string>();
  const parentMap = new Map<string, Coord>();
  const queue: Coord[] = [start];
  visited.add(coordKey(start));
  let nodesVisited = 0;

  while (queue.length > 0) {
    const current = queue.shift()!;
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
      const key = coordKey(neighbor);
      if (!visited.has(key)) {
        visited.add(key);
        parentMap.set(key, current);
        queue.push(neighbor);
        yield { type: 'frontier', coord: neighbor, parent: current };
      }
    }
  }

  return { path: [], nodesVisited, pathFound: false };
}

export const bfsEntry: AlgorithmEntry = {
  meta: {
    id: 'bfs',
    name: 'BFS',
    category: 'unweighted',
    description: 'Breadth-First Search explores all neighbors at the current depth before moving deeper. Guarantees shortest path on unweighted grids.',
    timeComplexity: 'O(V + E)',
    spaceComplexity: 'O(V)',
    weighted: false,
    guaranteesShortestPath: true,
    directional: '4-dir',
  },
  run: bfs,
};
