import type { AlgorithmStep, AlgorithmResult, AlgorithmEntry } from '../types/algorithm.ts';
import type { Coord, GridState } from '../types/grid.ts';
import { coordKey } from '../types/grid.ts';
import { getNeighbors } from './utils/neighbors.ts';

function* dfs(grid: GridState, start: Coord, end: Coord): Generator<AlgorithmStep, AlgorithmResult, void> {
  const visited = new Set<string>();
  const parentMap = new Map<string, Coord>();
  const stack: Coord[] = [start];
  visited.add(coordKey(start));
  let nodesVisited = 0;

  while (stack.length > 0) {
    const current = stack.pop()!;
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
        stack.push(neighbor);
        yield { type: 'frontier', coord: neighbor, parent: current };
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

export const dfsEntry: AlgorithmEntry = {
  meta: {
    id: 'dfs',
    name: 'DFS',
    category: 'unweighted',
    description: 'Depth-First Search explores as far as possible along each branch before backtracking. Does not guarantee shortest path.',
    timeComplexity: 'O(V + E)',
    spaceComplexity: 'O(V)',
    weighted: false,
    guaranteesShortestPath: false,
    directional: '4-dir',
  },
  run: dfs,
};
