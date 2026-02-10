import type { AlgorithmStep, AlgorithmResult, AlgorithmEntry } from '../types/algorithm.ts';
import type { Coord, GridState } from '../types/grid.ts';
import { coordKey } from '../types/grid.ts';
import { getNeighbors } from './utils/neighbors.ts';
import { MinHeap } from './utils/priority-queue.ts';

function* bidirectionalDijkstra(
  grid: GridState,
  start: Coord,
  end: Coord,
): Generator<AlgorithmStep, AlgorithmResult, void> {
  const distFwd = new Map<string, number>();
  const distBwd = new Map<string, number>();
  const parentFwd = new Map<string, Coord>();
  const parentBwd = new Map<string, Coord>();
  const heapFwd = new MinHeap<Coord>();
  const heapBwd = new MinHeap<Coord>();
  const visitedFwd = new Set<string>();
  const visitedBwd = new Set<string>();

  let nodesVisited = 0;
  let mu = Infinity;
  let meetingNode: string | null = null;

  distFwd.set(coordKey(start), 0);
  distBwd.set(coordKey(end), 0);
  heapFwd.push(start, 0);
  heapBwd.push(end, 0);

  while (!heapFwd.isEmpty() || !heapBwd.isEmpty()) {
    // Check stopping condition
    const topFwd = heapFwd.isEmpty() ? Infinity : distFwd.get(coordKey(heapFwd.peek()!)) ?? Infinity;
    const topBwd = heapBwd.isEmpty() ? Infinity : distBwd.get(coordKey(heapBwd.peek()!)) ?? Infinity;

    if (topFwd + topBwd >= mu) break;

    // Expand from whichever side has smaller top
    if (topFwd <= topBwd && !heapFwd.isEmpty()) {
      const current = heapFwd.pop()!;
      const currentKey = coordKey(current);
      if (visitedFwd.has(currentKey)) continue;
      visitedFwd.add(currentKey);
      const currentDist = distFwd.get(currentKey)!;
      nodesVisited++;

      yield { type: 'visit', coord: current, cost: currentDist, direction: 'forward' };

      for (const neighbor of getNeighbors(grid, current)) {
        const key = coordKey(neighbor);
        const moveCost = grid.cells[neighbor[0]][neighbor[1]].weight;
        const tentative = currentDist + moveCost;

        if (!distFwd.has(key) || tentative < distFwd.get(key)!) {
          distFwd.set(key, tentative);
          parentFwd.set(key, current);
          heapFwd.push(neighbor, tentative);
          yield { type: 'frontier', coord: neighbor, parent: current, cost: tentative, direction: 'forward' };
        }

        // Check if backward search reached this node
        if (distBwd.has(key)) {
          const totalCost = tentative + distBwd.get(key)!;
          if (totalCost < mu) {
            mu = totalCost;
            meetingNode = key;
          }
        }
      }
    } else if (!heapBwd.isEmpty()) {
      const current = heapBwd.pop()!;
      const currentKey = coordKey(current);
      if (visitedBwd.has(currentKey)) continue;
      visitedBwd.add(currentKey);
      const currentDist = distBwd.get(currentKey)!;
      nodesVisited++;

      yield { type: 'visit-reverse', coord: current, cost: currentDist, direction: 'backward' };

      for (const neighbor of getNeighbors(grid, current)) {
        const key = coordKey(neighbor);
        const moveCost = grid.cells[neighbor[0]][neighbor[1]].weight;
        const tentative = currentDist + moveCost;

        if (!distBwd.has(key) || tentative < distBwd.get(key)!) {
          distBwd.set(key, tentative);
          parentBwd.set(key, current);
          heapBwd.push(neighbor, tentative);
          yield { type: 'frontier', coord: neighbor, parent: current, cost: tentative, direction: 'backward' };
        }

        // Check if forward search reached this node
        if (distFwd.has(key)) {
          const totalCost = tentative + distFwd.get(key)!;
          if (totalCost < mu) {
            mu = totalCost;
            meetingNode = key;
          }
        }
      }
    } else {
      break;
    }
  }

  if (meetingNode === null) {
    return { path: [], nodesVisited, pathFound: false };
  }

  // Build path: start -> meeting <- end
  const fwdPath: Coord[] = [];
  let cur: string | undefined = meetingNode;
  while (cur) {
    const [r, c] = cur.split(',').map(Number);
    fwdPath.unshift([r, c]);
    const parent = parentFwd.get(cur);
    cur = parent ? coordKey(parent) : undefined;
  }

  const bwdPath: Coord[] = [];
  let cur2: string | undefined = parentBwd.get(meetingNode) ? coordKey(parentBwd.get(meetingNode)!) : undefined;
  while (cur2) {
    const [r, c] = cur2.split(',').map(Number);
    bwdPath.push([r, c]);
    const parent = parentBwd.get(cur2);
    cur2 = parent ? coordKey(parent) : undefined;
  }

  const path = [...fwdPath, ...bwdPath];

  for (const coord of path) {
    yield { type: 'path', coord };
  }

  return { path, nodesVisited, pathFound: true };
}

export const bidirectionalDijkstraEntry: AlgorithmEntry = {
  meta: {
    id: 'bidirectional-dijkstra',
    name: 'Bidirectional Dijkstra',
    category: 'weighted',
    description: 'Bidirectional Dijkstra runs two Dijkstra searches simultaneously from start and end. Stops when the two frontiers can no longer improve the best known path. Handles weighted grids optimally.',
    timeComplexity: 'O((V + E) log V)',
    spaceComplexity: 'O(V)',
    weighted: true,
    guaranteesShortestPath: true,
    directional: '4-dir',
  },
  run: bidirectionalDijkstra,
};
