import type { AlgorithmStep, AlgorithmResult, AlgorithmEntry } from '../types/algorithm.ts';
import type { Coord, GridState } from '../types/grid.ts';
import { coordKey } from '../types/grid.ts';
import { getNeighbors } from './utils/neighbors.ts';
import { MinHeap } from './utils/priority-queue.ts';
import { manhattan } from './utils/heuristics.ts';

function* nbaStar(
  grid: GridState,
  start: Coord,
  end: Coord,
): Generator<AlgorithmStep, AlgorithmResult, void> {
  const gFwd = new Map<string, number>();
  const gBwd = new Map<string, number>();
  const parentFwd = new Map<string, Coord>();
  const parentBwd = new Map<string, Coord>();
  const heapFwd = new MinHeap<Coord>();
  const heapBwd = new MinHeap<Coord>();
  const closedFwd = new Set<string>();
  const closedBwd = new Set<string>();

  let nodesVisited = 0;
  let mu = Infinity;
  let meetingNode: string | null = null;

  const startKey = coordKey(start);
  const endKey = coordKey(end);

  gFwd.set(startKey, 0);
  gBwd.set(endKey, 0);

  const fStartFwd = manhattan(start, end);
  const fStartBwd = manhattan(end, start);

  heapFwd.push(start, fStartFwd);
  heapBwd.push(end, fStartBwd);

  let fMinFwd = fStartFwd;
  let fMinBwd = fStartBwd;

  while (!heapFwd.isEmpty() && !heapBwd.isEmpty()) {
    if (fMinFwd + fMinBwd >= mu) break;

    // Expand forward
    if (!heapFwd.isEmpty()) {
      const current = heapFwd.pop()!;
      const currentKey = coordKey(current);

      if (!closedFwd.has(currentKey)) {
        closedFwd.add(currentKey);
        const currentG = gFwd.get(currentKey)!;
        nodesVisited++;

        yield { type: 'visit', coord: current, cost: currentG, direction: 'forward' };

        for (const neighbor of getNeighbors(grid, current)) {
          const key = coordKey(neighbor);
          if (closedFwd.has(key)) continue;

          const moveCost = grid.cells[neighbor[0]][neighbor[1]].weight;
          const tentativeG = currentG + moveCost;

          if (!gFwd.has(key) || tentativeG < gFwd.get(key)!) {
            gFwd.set(key, tentativeG);
            parentFwd.set(key, current);
            const f = tentativeG + manhattan(neighbor, end);
            heapFwd.push(neighbor, f);

            yield { type: 'frontier', coord: neighbor, parent: current, cost: tentativeG, direction: 'forward' };
          }

          // Check meeting
          if (gBwd.has(key)) {
            const totalCost = (gFwd.get(key) ?? Infinity) + gBwd.get(key)!;
            if (totalCost < mu) {
              mu = totalCost;
              meetingNode = key;
            }
          }
        }
      }

      // Update fMinFwd
      if (!heapFwd.isEmpty()) {
        const nextFwd = heapFwd.peek()!;
        const nextFwdKey = coordKey(nextFwd);
        const nextFwdG = gFwd.get(nextFwdKey) ?? 0;
        fMinFwd = nextFwdG + manhattan(nextFwd, end);
      }
    }

    if (fMinFwd + fMinBwd >= mu) break;

    // Expand backward
    if (!heapBwd.isEmpty()) {
      const current = heapBwd.pop()!;
      const currentKey = coordKey(current);

      if (!closedBwd.has(currentKey)) {
        closedBwd.add(currentKey);
        const currentG = gBwd.get(currentKey)!;
        nodesVisited++;

        yield { type: 'visit-reverse', coord: current, cost: currentG, direction: 'backward' };

        for (const neighbor of getNeighbors(grid, current)) {
          const key = coordKey(neighbor);
          if (closedBwd.has(key)) continue;

          const moveCost = grid.cells[neighbor[0]][neighbor[1]].weight;
          const tentativeG = currentG + moveCost;

          if (!gBwd.has(key) || tentativeG < gBwd.get(key)!) {
            gBwd.set(key, tentativeG);
            parentBwd.set(key, current);
            const f = tentativeG + manhattan(neighbor, start);
            heapBwd.push(neighbor, f);

            yield { type: 'frontier', coord: neighbor, parent: current, cost: tentativeG, direction: 'backward' };
          }

          // Check meeting
          if (gFwd.has(key)) {
            const totalCost = gFwd.get(key)! + (gBwd.get(key) ?? Infinity);
            if (totalCost < mu) {
              mu = totalCost;
              meetingNode = key;
            }
          }
        }
      }

      // Update fMinBwd
      if (!heapBwd.isEmpty()) {
        const nextBwd = heapBwd.peek()!;
        const nextBwdKey = coordKey(nextBwd);
        const nextBwdG = gBwd.get(nextBwdKey) ?? 0;
        fMinBwd = nextBwdG + manhattan(nextBwd, start);
      }
    }
  }

  if (meetingNode === null) {
    return { path: [], nodesVisited, pathFound: false };
  }

  // Build path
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

export const nbaStarEntry: AlgorithmEntry = {
  meta: {
    id: 'nba-star',
    name: 'NBA*',
    category: 'informed',
    description: 'New Bidirectional A* runs two A* searches simultaneously. Tracks minimum f-values and best meeting cost (mu). Stops when fMinFwd + fMinBwd >= mu, guaranteeing optimality.',
    timeComplexity: 'O(E log V)',
    spaceComplexity: 'O(V)',
    weighted: true,
    guaranteesShortestPath: true,
    directional: '4-dir',
  },
  run: nbaStar,
};
