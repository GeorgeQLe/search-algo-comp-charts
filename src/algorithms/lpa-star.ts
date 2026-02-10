import type { AlgorithmStep, AlgorithmResult, AlgorithmEntry } from '../types/algorithm.ts';
import type { Coord, GridState } from '../types/grid.ts';
import { coordKey, coordEquals } from '../types/grid.ts';
import { getNeighbors } from './utils/neighbors.ts';
import { manhattan } from './utils/heuristics.ts';
import { DStarHeap, keyLess } from './utils/d-star-heap.ts';
import type { DKey } from './utils/d-star-heap.ts';

const INF = Infinity;

function* lpaStar(
  grid: GridState,
  start: Coord,
  end: Coord,
): Generator<AlgorithmStep, AlgorithmResult, void> {
  // Work on a mutable copy to simulate dynamic changes
  const dynGrid: GridState = {
    rows: grid.rows,
    cols: grid.cols,
    cells: grid.cells.map(row => row.map(cell => ({ ...cell }))),
    start: grid.start,
    end: grid.end,
  };

  const g = new Map<string, number>();
  const rhs = new Map<string, number>();

  function getG(k: string): number { return g.get(k) ?? INF; }
  function getRhs(k: string): number { return rhs.get(k) ?? INF; }

  const heap = new DStarHeap();

  function calcKey(s: Coord): DKey {
    const sk = coordKey(s);
    const minVal = Math.min(getG(sk), getRhs(sk));
    return [minVal + manhattan(s, end), minVal];
  }

  function moveCost(a: Coord, b: Coord): number {
    if (dynGrid.cells[b[0]][b[1]].type === 'wall') return INF;
    if (dynGrid.cells[a[0]][a[1]].type === 'wall') return INF;
    return dynGrid.cells[b[0]][b[1]].weight;
  }

  function* updateVertex(s: Coord): Generator<AlgorithmStep, void, void> {
    const sk = coordKey(s);
    if (!coordEquals(s, start)) {
      let minVal = INF;
      for (const nbr of getNeighbors(dynGrid, s)) {
        const val = getG(coordKey(nbr)) + moveCost(nbr, s);
        if (val < minVal) minVal = val;
      }
      rhs.set(sk, minVal);
    }

    if (heap.contains(sk)) {
      heap.remove(sk);
    }

    if (getG(sk) !== getRhs(sk)) {
      heap.insert(s, calcKey(s));
      yield { type: 'frontier', coord: s, cost: getRhs(sk) };
    }
  }

  let nodesVisited = 0;

  // Initialize
  rhs.set(coordKey(start), 0);
  heap.insert(start, calcKey(start));

  function* computeShortestPath(): Generator<AlgorithmStep, void, void> {
    const endKey = coordKey(end);
    while (
      !heap.isEmpty() &&
      (keyLess(heap.topKey(), calcKey(end)) || getRhs(endKey) !== getG(endKey))
    ) {
      const u = heap.pop();
      const uk = coordKey(u.coord);
      nodesVisited++;

      yield { type: 'visit', coord: u.coord, cost: getG(uk) };

      if (getG(uk) > getRhs(uk)) {
        g.set(uk, getRhs(uk));
        yield { type: 'relax', coord: u.coord, cost: getG(uk) };
        for (const nbr of getNeighbors(dynGrid, u.coord)) {
          yield* updateVertex(nbr);
        }
      } else {
        g.set(uk, INF);
        yield* updateVertex(u.coord);
        for (const nbr of getNeighbors(dynGrid, u.coord)) {
          yield* updateVertex(nbr);
        }
      }
    }
  }

  // Initial search
  yield* computeShortestPath();

  // Extract path
  function extractPath(): Coord[] | null {
    if (getG(coordKey(end)) === INF) return null;
    const path: Coord[] = [end];
    let cur = end;
    const visited = new Set<string>();
    visited.add(coordKey(cur));
    while (!coordEquals(cur, start)) {
      let bestNbr: Coord | null = null;
      let bestCost = INF;
      for (const nbr of getNeighbors(dynGrid, cur)) {
        const c = getG(coordKey(nbr)) + moveCost(nbr, cur);
        if (c < bestCost) {
          bestCost = c;
          bestNbr = nbr;
        }
      }
      if (!bestNbr || visited.has(coordKey(bestNbr))) return null;
      visited.add(coordKey(bestNbr));
      path.unshift(bestNbr);
      cur = bestNbr;
    }
    return path;
  }

  let currentPath = extractPath();

  // Simulate dynamic obstacles and replan
  const maxObstacles = 3;
  let obstaclesPlaced = 0;

  if (currentPath && currentPath.length > 2) {
    for (let i = 1; i < currentPath.length - 1 && obstaclesPlaced < maxObstacles; i++) {
      if (i > currentPath.length / 2) break;

      const obstacle = currentPath[i];
      const oKey = coordKey(obstacle);

      dynGrid.cells[obstacle[0]][obstacle[1]] = {
        ...dynGrid.cells[obstacle[0]][obstacle[1]],
        type: 'wall',
        weight: 1,
      };
      obstaclesPlaced++;

      // Update affected vertices
      for (const nbr of getNeighbors(dynGrid, obstacle)) {
        yield* updateVertex(nbr);
      }
      rhs.set(oKey, INF);
      if (heap.contains(oKey)) {
        heap.remove(oKey);
      }
      if (getG(oKey) !== INF) {
        g.set(oKey, INF);
        heap.insert(obstacle, calcKey(obstacle));
      }

      yield* computeShortestPath();
      currentPath = extractPath();
      if (!currentPath) break;
    }
  }

  const finalPath = extractPath();

  if (finalPath) {
    for (const coord of finalPath) {
      yield { type: 'path', coord };
    }
    return { path: finalPath, nodesVisited, pathFound: true };
  }

  return { path: [], nodesVisited, pathFound: false };
}

export const lpaStarEntry: AlgorithmEntry = {
  meta: {
    id: 'lpa-star',
    name: 'LPA*',
    category: 'incremental',
    description: 'Lifelong Planning A* is a forward incremental search that maintains g/rhs consistency. When the environment changes, it efficiently replans by updating only affected nodes rather than restarting.',
    timeComplexity: 'O(E log V)',
    spaceComplexity: 'O(V)',
    weighted: true,
    guaranteesShortestPath: true,
    directional: '4-dir',
  },
  run: lpaStar,
};
