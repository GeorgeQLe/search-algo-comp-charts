import type { AlgorithmStep, AlgorithmResult, AlgorithmEntry } from '../types/algorithm.ts';
import type { Coord, GridState } from '../types/grid.ts';
import { coordKey, coordEquals } from '../types/grid.ts';
import { MinHeap } from './utils/priority-queue.ts';
import { octile } from './utils/heuristics.ts';

/**
 * Jump Point Search (JPS) — an optimization of A* for uniform-cost grids
 * with 8-directional movement.  Instead of expanding every neighbor it
 * "jumps" along cardinal and diagonal directions, pruning symmetric paths
 * and only adding *jump points* (nodes with forced neighbors) to the open
 * list.  This drastically reduces the number of nodes stored while still
 * guaranteeing the optimal path.
 */

// ── direction helpers ──────────────────────────────────────────────────

type Dir = [dr: number, dc: number];

const CARDINAL_DIRS: Dir[] = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const DIAGONAL_DIRS: Dir[] = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const ALL_DIRS: Dir[] = [...CARDINAL_DIRS, ...DIAGONAL_DIRS];

function isWalkable(grid: GridState, r: number, c: number): boolean {
  return r >= 0 && r < grid.rows && c >= 0 && c < grid.cols && grid.cells[r][c].type !== 'wall';
}

// ── pruned neighbors ───────────────────────────────────────────────────
// Given a node and the direction we arrived from, return only the
// neighbors that are *not* pruned by the JPS symmetry rules, plus any
// forced neighbors.

function prunedNeighbors(grid: GridState, node: Coord, parent: Coord | undefined): Dir[] {
  if (!parent) {
    // Start node — return every walkable direction.
    return ALL_DIRS.filter(([dr, dc]) => isWalkable(grid, node[0] + dr, node[1] + dc));
  }

  const dr = clamp(node[0] - parent[0]);
  const dc = clamp(node[1] - parent[1]);
  const [r, c] = node;
  const dirs: Dir[] = [];

  if (dr !== 0 && dc !== 0) {
    // ── diagonal move ──
    // Natural neighbors: continue diag, and both component cardinal dirs.
    if (isWalkable(grid, r + dr, c + dc)) dirs.push([dr, dc]);
    if (isWalkable(grid, r + dr, c)) dirs.push([dr, 0]);
    if (isWalkable(grid, r, c + dc)) dirs.push([0, dc]);
    // Forced neighbors: if the cell beside us (perpendicular) is blocked
    // but the diagonal past it is open.
    if (!isWalkable(grid, r - dr, c) && isWalkable(grid, r - dr, c + dc)) dirs.push([-dr, dc]);
    if (!isWalkable(grid, r, c - dc) && isWalkable(grid, r + dr, c - dc)) dirs.push([dr, -dc]);
  } else if (dr !== 0) {
    // ── vertical cardinal move ──
    if (isWalkable(grid, r + dr, c)) dirs.push([dr, 0]);
    // Forced diagonals when lateral wall is present.
    if (!isWalkable(grid, r, c - 1) && isWalkable(grid, r + dr, c - 1)) dirs.push([dr, -1]);
    if (!isWalkable(grid, r, c + 1) && isWalkable(grid, r + dr, c + 1)) dirs.push([dr, 1]);
  } else {
    // ── horizontal cardinal move ──
    if (isWalkable(grid, r, c + dc)) dirs.push([0, dc]);
    if (!isWalkable(grid, r - 1, c) && isWalkable(grid, r - 1, c + dc)) dirs.push([-1, dc]);
    if (!isWalkable(grid, r + 1, c) && isWalkable(grid, r + 1, c + dc)) dirs.push([1, dc]);
  }

  return dirs;
}

function clamp(v: number): number {
  return v > 0 ? 1 : v < 0 ? -1 : 0;
}

// ── jump function ──────────────────────────────────────────────────────

interface JumpResult {
  point: Coord;
  /** Coordinates visited during this jump (for visualization). */
  visited: Coord[];
}

/**
 * Recursively jump in `dir` from `current` until we hit a wall, find a
 * forced neighbor, or reach the goal.  Returns the jump point or null.
 */
function jump(
  grid: GridState,
  current: Coord,
  dir: Dir,
  end: Coord,
): JumpResult | null {
  const [dr, dc] = dir;
  const nr = current[0] + dr;
  const nc = current[1] + dc;

  if (!isWalkable(grid, nr, nc)) return null;

  const next: Coord = [nr, nc];
  const visited: Coord[] = [next];

  // Reached the goal — always a jump point.
  if (coordEquals(next, end)) return { point: next, visited };

  // ── forced-neighbor tests ──

  if (dr !== 0 && dc !== 0) {
    // Diagonal: check for forced neighbors.
    if (
      (!isWalkable(grid, nr - dr, nc) && isWalkable(grid, nr - dr, nc + dc)) ||
      (!isWalkable(grid, nr, nc - dc) && isWalkable(grid, nr + dr, nc - dc))
    ) {
      return { point: next, visited };
    }
    // Diagonal: must also try cardinal sub-jumps.
    const hJump = jump(grid, next, [0, dc], end);
    if (hJump) {
      visited.push(...hJump.visited);
      return { point: next, visited };
    }
    const vJump = jump(grid, next, [dr, 0], end);
    if (vJump) {
      visited.push(...vJump.visited);
      return { point: next, visited };
    }
  } else {
    // Cardinal direction: check for forced neighbors.
    if (dr !== 0) {
      if (
        (!isWalkable(grid, nr, nc - 1) && isWalkable(grid, nr + dr, nc - 1)) ||
        (!isWalkable(grid, nr, nc + 1) && isWalkable(grid, nr + dr, nc + 1))
      ) {
        return { point: next, visited };
      }
    } else {
      if (
        (!isWalkable(grid, nr - 1, nc) && isWalkable(grid, nr - 1, nc + dc)) ||
        (!isWalkable(grid, nr + 1, nc) && isWalkable(grid, nr + 1, nc + dc))
      ) {
        return { point: next, visited };
      }
    }
  }

  // For diagonal jumps we also need the two adjacent cardinal cells to be
  // walkable (no corner-cutting through walls).
  if (dr !== 0 && dc !== 0) {
    if (!isWalkable(grid, nr + dr, nc) && !isWalkable(grid, nr, nc + dc)) {
      return null;
    }
  }

  // Keep jumping.
  const deeper = jump(grid, next, dir, end);
  if (deeper) {
    visited.push(...deeper.visited);
    return { point: deeper.point, visited };
  }
  return null;
}

// ── path reconstruction ────────────────────────────────────────────────

/**
 * Because JPS skips intermediate cells, the parent map contains jump
 * points only.  We interpolate the straight-line segments between
 * successive jump points so the final path contains every cell.
 */
function reconstructPath(parentMap: Map<string, Coord>, start: Coord, end: Coord): Coord[] {
  // Collect jump points from end to start.
  const jumpPoints: Coord[] = [];
  let cur: Coord | undefined = end;
  while (cur && !coordEquals(cur, start)) {
    jumpPoints.unshift(cur);
    cur = parentMap.get(coordKey(cur));
  }
  jumpPoints.unshift(start);

  // Interpolate between consecutive jump points.
  const path: Coord[] = [jumpPoints[0]];
  for (let i = 1; i < jumpPoints.length; i++) {
    const from = jumpPoints[i - 1];
    const to = jumpPoints[i];
    let [r, c] = from;
    while (r !== to[0] || c !== to[1]) {
      r += clamp(to[0] - r);
      c += clamp(to[1] - c);
      path.push([r, c]);
    }
  }
  return path;
}

// ── main generator ─────────────────────────────────────────────────────

function* jps(
  grid: GridState,
  start: Coord,
  end: Coord,
): Generator<AlgorithmStep, AlgorithmResult, void> {
  const gCost = new Map<string, number>();
  const parentMap = new Map<string, Coord>();
  const closed = new Set<string>();
  const openHeap = new MinHeap<Coord>();
  let nodesVisited = 0;

  const startKey = coordKey(start);
  gCost.set(startKey, 0);
  openHeap.push(start, octile(start, end));

  while (!openHeap.isEmpty()) {
    const current = openHeap.pop()!;
    const currentKey = coordKey(current);

    if (closed.has(currentKey)) continue;
    closed.add(currentKey);
    nodesVisited++;

    const currentG = gCost.get(currentKey)!;
    yield { type: 'visit', coord: current, cost: currentG };

    if (coordEquals(current, end)) {
      const path = reconstructPath(parentMap, start, end);
      for (const coord of path) {
        yield { type: 'path', coord };
      }
      return { path, nodesVisited, pathFound: true };
    }

    const parent = parentMap.get(currentKey);
    const parentCoord: Coord | undefined = parent;

    const dirs = prunedNeighbors(grid, current, parentCoord);

    for (const dir of dirs) {
      const result = jump(grid, current, dir, end);
      if (!result) continue;

      const jp = result.point;
      const jpKey = coordKey(jp);

      // Yield intermediate visited cells for visualization.
      for (const v of result.visited) {
        if (!coordEquals(v, jp)) {
          yield { type: 'visit', coord: v };
        }
      }

      // Yield the jump point itself.
      yield { type: 'jump', coord: jp, parent: current };

      // Compute the exact g-cost along the straight line to the jump point.
      const dr = Math.abs(jp[0] - current[0]);
      const dc = Math.abs(jp[1] - current[1]);
      const diag = Math.min(dr, dc);
      const straight = Math.abs(dr - dc);
      const dist = diag * Math.SQRT2 + straight;
      const tentativeG = currentG + dist;

      if (!gCost.has(jpKey) || tentativeG < gCost.get(jpKey)!) {
        gCost.set(jpKey, tentativeG);
        parentMap.set(jpKey, current);
        const f = tentativeG + octile(jp, end);
        openHeap.push(jp, f);
        yield { type: 'frontier', coord: jp, parent: current, cost: tentativeG };
      }
    }
  }

  return { path: [], nodesVisited, pathFound: false };
}

// ── export ─────────────────────────────────────────────────────────────

export const jpsEntry: AlgorithmEntry = {
  meta: {
    id: 'jps',
    name: 'Jump Point Search',
    category: 'informed',
    description:
      'Jump Point Search is an optimization of A* for uniform-cost grids with 8-directional movement. It prunes symmetric paths by "jumping" in each direction until a wall, forced neighbor, or the goal is found, dramatically reducing the open list size while still guaranteeing the optimal path.',
    timeComplexity: 'O(E log V)',
    spaceComplexity: 'O(V)',
    weighted: false,
    guaranteesShortestPath: true,
    directional: '8-dir',
  },
  run: jps,
};
