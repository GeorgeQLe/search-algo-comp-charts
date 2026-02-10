import type { AlgorithmStep, AlgorithmResult, AlgorithmEntry } from '../types/algorithm.ts';
import type { Coord, GridState } from '../types/grid.ts';
import { coordKey } from '../types/grid.ts';
import { getNeighbors } from './utils/neighbors.ts';

function* bidirectionalBfs(
  grid: GridState,
  start: Coord,
  end: Coord,
): Generator<AlgorithmStep, AlgorithmResult, void> {
  const visitedFwd = new Map<string, Coord | null>();
  const visitedBwd = new Map<string, Coord | null>();
  const queueFwd: Coord[] = [start];
  const queueBwd: Coord[] = [end];

  visitedFwd.set(coordKey(start), null);
  visitedBwd.set(coordKey(end), null);

  let nodesVisited = 0;

  while (queueFwd.length > 0 || queueBwd.length > 0) {
    // Forward step
    if (queueFwd.length > 0) {
      const current = queueFwd.shift()!;
      const currentKey = coordKey(current);
      nodesVisited++;

      yield { type: 'visit', coord: current, direction: 'forward' };

      if (visitedBwd.has(currentKey)) {
        const path = buildPath(visitedFwd, visitedBwd, current);
        for (const coord of path) {
          yield { type: 'path', coord };
        }
        return { path, nodesVisited, pathFound: true };
      }

      for (const neighbor of getNeighbors(grid, current)) {
        const key = coordKey(neighbor);
        if (!visitedFwd.has(key)) {
          visitedFwd.set(key, current);
          queueFwd.push(neighbor);
          yield { type: 'frontier', coord: neighbor, parent: current, direction: 'forward' };
        }
      }
    }

    // Backward step
    if (queueBwd.length > 0) {
      const current = queueBwd.shift()!;
      const currentKey = coordKey(current);
      nodesVisited++;

      yield { type: 'visit-reverse', coord: current, direction: 'backward' };

      if (visitedFwd.has(currentKey)) {
        const path = buildPath(visitedFwd, visitedBwd, current);
        for (const coord of path) {
          yield { type: 'path', coord };
        }
        return { path, nodesVisited, pathFound: true };
      }

      for (const neighbor of getNeighbors(grid, current)) {
        const key = coordKey(neighbor);
        if (!visitedBwd.has(key)) {
          visitedBwd.set(key, current);
          queueBwd.push(neighbor);
          yield { type: 'frontier', coord: neighbor, parent: current, direction: 'backward' };
        }
      }
    }
  }

  return { path: [], nodesVisited, pathFound: false };
}

function buildPath(
  visitedFwd: Map<string, Coord | null>,
  visitedBwd: Map<string, Coord | null>,
  meetingPoint: Coord,
): Coord[] {
  // Build forward path (start -> meeting)
  const fwdPath: Coord[] = [];
  let current: Coord | null = meetingPoint;
  while (current) {
    fwdPath.unshift(current);
    const parent = visitedFwd.get(coordKey(current));
    current = parent ?? null;
  }

  // Build backward path (meeting -> end)
  const bwdPath: Coord[] = [];
  let cur: Coord | null = visitedBwd.get(coordKey(meetingPoint)) ?? null;
  while (cur) {
    bwdPath.push(cur);
    const parent = visitedBwd.get(coordKey(cur));
    cur = parent ?? null;
  }

  return [...fwdPath, ...bwdPath];
}

export const bidirectionalBfsEntry: AlgorithmEntry = {
  meta: {
    id: 'bidirectional-bfs',
    name: 'Bidirectional BFS',
    category: 'unweighted',
    description: 'Runs BFS simultaneously from start and end. When the two frontiers meet, a path is found. Roughly halves the nodes visited.',
    timeComplexity: 'O(V + E)',
    spaceComplexity: 'O(V)',
    weighted: false,
    guaranteesShortestPath: true,
    directional: '4-dir',
  },
  run: bidirectionalBfs,
};
