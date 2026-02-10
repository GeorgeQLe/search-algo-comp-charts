import type { AlgorithmStep, AlgorithmResult, AlgorithmEntry } from '../types/algorithm.ts';
import type { Coord, GridState } from '../types/grid.ts';
import { coordKey, coordEquals } from '../types/grid.ts';
import { getNeighbors } from './utils/neighbors.ts';
import { manhattan } from './utils/heuristics.ts';
import { DStarHeap, keyLess } from './utils/d-star-heap.ts';
import type { DKey } from './utils/d-star-heap.ts';

/**
 * D* Lite — an incremental heuristic search algorithm.
 *
 * D* Lite searches *backwards* from the goal to the start so that when
 * obstacles change near the agent the affected region can be re-planned
 * efficiently without restarting from scratch.
 *
 * This implementation performs an initial search and then simulates a
 * small number of dynamic obstacle changes (walls appearing on the
 * discovered path) to demonstrate the incremental re-planning behavior.
 *
 * Key concepts:
 *   g(s)   — current best known cost from goal to s
 *   rhs(s) — one-step lookahead value (min over successors + cost)
 *   km     — accumulated heuristic correction after the agent moves
 *   A node is *consistent* when g(s) === rhs(s) and *inconsistent*
 *   otherwise.  The priority queue contains all inconsistent nodes.
 */

// ── helpers ───────────────────────────────────────────────────────────

const INF = Infinity;

function moveCost(grid: GridState, _a: Coord, b: Coord): number {
  if (grid.cells[b[0]][b[1]].type === 'wall') return INF;
  return grid.cells[b[0]][b[1]].weight;
}

// ── main generator ────────────────────────────────────────────────────

function* dStarLite(
  grid: GridState,
  start: Coord,
  end: Coord,
): Generator<AlgorithmStep, AlgorithmResult, void> {
  // We work on a mutable shallow copy of the grid so we can inject
  // dynamic obstacles during the search.
  const dynGrid: GridState = {
    rows: grid.rows,
    cols: grid.cols,
    cells: grid.cells.map(row => row.map(cell => ({ ...cell }))),
    start: grid.start,
    end: grid.end,
  };

  // g and rhs maps, defaulting to INF.
  const g   = new Map<string, number>();
  const rhs = new Map<string, number>();

  function getG(k: string): number   { return g.get(k)   ?? INF; }
  function getRhs(k: string): number { return rhs.get(k) ?? INF; }

  let km = 0; // heuristic key modifier

  const heap = new DStarHeap();

  // Start and end in D* Lite terminology:
  //   sStart = agent's current position (our `start`)
  //   sGoal  = the goal (our `end`)
  // The search propagates *backwards* from sGoal to sStart.
  const sStart = start;
  const sGoal  = end;
  let sLast: Coord = sStart; // last position of sStart used for km

  function calcKey(s: Coord): DKey {
    const sk = coordKey(s);
    const minGRhs = Math.min(getG(sk), getRhs(sk));
    return [minGRhs + manhattan(sStart, s) + km, minGRhs];
  }

  function* updateVertex(s: Coord): Generator<AlgorithmStep, void, void> {
    const sk = coordKey(s);
    if (!coordEquals(s, sGoal)) {
      // rhs(s) = min over successors {cost(s, s') + g(s')}
      let minVal = INF;
      for (const nbr of getNeighbors(dynGrid, s)) {
        const nk = coordKey(nbr);
        const c = moveCost(dynGrid, s, nbr);
        const val = c + getG(nk);
        if (val < minVal) minVal = val;
      }
      rhs.set(sk, minVal);
    }

    // Remove from queue if present.
    if (heap.contains(sk)) {
      heap.remove(sk);
    }

    // If inconsistent, re-insert.
    if (getG(sk) !== getRhs(sk)) {
      heap.insert(s, calcKey(s));
      yield { type: 'frontier', coord: s, cost: getRhs(sk) };
    }
  }

  // ── initialize ─────────────────────────────────────────────────────
  const goalKey = coordKey(sGoal);
  rhs.set(goalKey, 0);
  heap.insert(sGoal, calcKey(sGoal));

  let nodesVisited = 0;

  // ── computeShortestPath ────────────────────────────────────────────
  function* computeShortestPath(): Generator<AlgorithmStep, void, void> {
    const startKey = coordKey(sStart);
    while (
      !heap.isEmpty() &&
      (keyLess(heap.topKey(), calcKey(sStart)) || getRhs(startKey) !== getG(startKey))
    ) {
      const kOld = heap.topKey();
      const u = heap.pop();
      const uk = coordKey(u.coord);
      nodesVisited++;

      yield { type: 'visit', coord: u.coord, cost: getG(uk) };

      const kNew = calcKey(u.coord);

      if (keyLess(kOld, kNew)) {
        // Key has become larger — re-insert with updated key.
        heap.insert(u.coord, kNew);
        yield { type: 'frontier', coord: u.coord, cost: getRhs(uk) };
      } else if (getG(uk) > getRhs(uk)) {
        // Over-consistent — make consistent.
        g.set(uk, getRhs(uk));
        yield { type: 'relax', coord: u.coord, cost: getG(uk) };
        for (const nbr of getNeighbors(dynGrid, u.coord)) {
          yield* updateVertex(nbr);
        }
      } else {
        // Under-consistent — raise g to INF, then update self & neighbors.
        g.set(uk, INF);
        for (const nbr of getNeighbors(dynGrid, u.coord)) {
          yield* updateVertex(nbr);
        }
        yield* updateVertex(u.coord);
      }
    }
  }

  // ── initial search ────────────────────────────────────────────────
  yield* computeShortestPath();

  // ── extract current path (before any dynamic changes) ─────────────
  function extractPath(): Coord[] | null {
    if (getG(coordKey(sStart)) === INF) return null;
    const path: Coord[] = [sStart];
    let cur = sStart;
    const visited = new Set<string>();
    visited.add(coordKey(cur));
    while (!coordEquals(cur, sGoal)) {
      let bestNbr: Coord | null = null;
      let bestCost = INF;
      for (const nbr of getNeighbors(dynGrid, cur)) {
        const c = moveCost(dynGrid, cur, nbr) + getG(coordKey(nbr));
        if (c < bestCost) {
          bestCost = c;
          bestNbr = nbr;
        }
      }
      if (!bestNbr || visited.has(coordKey(bestNbr))) return null;
      visited.add(coordKey(bestNbr));
      path.push(bestNbr);
      cur = bestNbr;
    }
    return path;
  }

  let currentPath = extractPath();

  // ── simulate dynamic obstacle changes & replan ────────────────────
  // Pick up to 3 cells on the current path (excluding start/end) to
  // turn into walls, then replan each time.
  const maxObstacles = 3;
  let obstaclesPlaced = 0;

  if (currentPath && currentPath.length > 2) {
    for (let i = 1; i < currentPath.length - 1 && obstaclesPlaced < maxObstacles; i++) {
      // Only block cells roughly in the first half of the path so
      // the replan has meaningful work to do.
      if (i > currentPath.length / 2) break;

      const obstacle = currentPath[i];
      const oKey = coordKey(obstacle);

      // Place new wall.
      dynGrid.cells[obstacle[0]][obstacle[1]] = {
        ...dynGrid.cells[obstacle[0]][obstacle[1]],
        type: 'wall',
        weight: 1,
      };
      obstaclesPlaced++;

      // km correction: accumulate heuristic between last and current sStart.
      km += manhattan(sLast, sStart);
      sLast = sStart;

      // Update all neighbors of the changed cell (their costs changed).
      for (const nbr of getNeighbors(dynGrid, obstacle)) {
        yield* updateVertex(nbr);
      }
      // The obstacle cell itself is now a wall so its rhs becomes INF.
      rhs.set(oKey, INF);
      if (heap.contains(oKey)) {
        heap.remove(oKey);
      }
      if (getG(oKey) !== INF) {
        g.set(oKey, INF);
        heap.insert(obstacle, calcKey(obstacle));
      }

      // Replan.
      yield* computeShortestPath();

      // Re-extract path after replan.
      currentPath = extractPath();
      if (!currentPath) break;
    }
  }

  // ── yield final path ──────────────────────────────────────────────
  const finalPath = extractPath();

  if (finalPath) {
    for (const coord of finalPath) {
      yield { type: 'path', coord };
    }
    return { path: finalPath, nodesVisited, pathFound: true };
  }

  return { path: [], nodesVisited, pathFound: false };
}

// ── export ─────────────────────────────────────────────────────────────

export const dStarLiteEntry: AlgorithmEntry = {
  meta: {
    id: 'd-star-lite',
    name: 'D* Lite',
    category: 'incremental',
    description:
      'D* Lite is an incremental heuristic search algorithm that efficiently replans when the environment changes. It searches backwards from the goal and can handle dynamic obstacles by updating only the affected portion of the search graph instead of restarting from scratch.',
    timeComplexity: 'O(E log V)',
    spaceComplexity: 'O(V)',
    weighted: true,
    guaranteesShortestPath: true,
    directional: '4-dir',
  },
  run: dStarLite,
};
