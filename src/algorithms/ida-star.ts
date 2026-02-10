import type { AlgorithmStep, AlgorithmResult, AlgorithmEntry } from '../types/algorithm.ts';
import type { Coord, GridState } from '../types/grid.ts';
import { coordKey } from '../types/grid.ts';
import { getNeighbors } from './utils/neighbors.ts';
import { manhattan } from './utils/heuristics.ts';

/**
 * IDA* (Iterative Deepening A*)
 *
 * Combines depth-first search with the f-cost heuristic of A*.
 * Each iteration performs a DFS bounded by an f-cost threshold (g + h).
 * When a branch exceeds the threshold it is pruned; the minimum f-cost
 * that exceeded the current threshold becomes the next threshold.
 * This repeats until the goal is found or no path exists.
 *
 * Space complexity is O(d) because only the current DFS path is stored.
 * Nodes are re-explored across iterations, which is the hallmark visual
 * feature of IDA*.
 */

const FOUND = -1;
const NOT_FOUND = Infinity;

function* idaStar(
  grid: GridState,
  start: Coord,
  end: Coord,
): Generator<AlgorithmStep, AlgorithmResult, void> {
  let nodesVisited = 0;

  // The path maintained during DFS (stack of coords along current branch)
  const path: Coord[] = [start];
  const pathSet = new Set<string>([coordKey(start)]);

  // parentMap records the best parent for path reconstruction when goal is found
  const parentMap = new Map<string, Coord>();

  let threshold = manhattan(start, end);

  while (true) {
    const result = yield* search(
      grid,
      path,
      pathSet,
      parentMap,
      0, // g = 0 at start
      threshold,
      end,
    );

    // Update nodesVisited from the nested generator's accounting
    nodesVisited = result.nodesVisited;

    if (result.status === FOUND) {
      // Reconstruct path from parentMap
      const finalPath = reconstructPath(parentMap, start, end);
      for (const coord of finalPath) {
        yield { type: 'path', coord };
      }
      return { path: finalPath, nodesVisited, pathFound: true };
    }

    if (result.nextThreshold === NOT_FOUND) {
      // No path exists
      return { path: [], nodesVisited, pathFound: false };
    }

    // Next iteration uses the minimum f-cost that exceeded the current threshold
    threshold = result.nextThreshold;
  }
}

interface SearchResult {
  status: number; // FOUND (-1) or the minimum f that exceeded threshold
  nextThreshold: number;
  nodesVisited: number;
}

/**
 * Recursive DFS bounded by the f-cost threshold.
 * Implemented as a generator so it can yield visualization steps.
 */
function* search(
  grid: GridState,
  path: Coord[],
  pathSet: Set<string>,
  parentMap: Map<string, Coord>,
  g: number,
  threshold: number,
  end: Coord,
): Generator<AlgorithmStep, SearchResult, void> {
  const current = path[path.length - 1];
  const h = manhattan(current, end);
  const f = g + h;
  let nodesVisited = 0;

  // Yield a visit step for the current node being expanded
  nodesVisited++;
  yield { type: 'visit', coord: current, cost: f };

  // Check if we've reached the goal
  if (current[0] === end[0] && current[1] === end[1]) {
    return { status: FOUND, nextThreshold: FOUND, nodesVisited };
  }

  // Prune: f exceeds current threshold
  if (f > threshold) {
    return { status: f, nextThreshold: f, nodesVisited };
  }

  let minExceeding = NOT_FOUND;

  for (const neighbor of getNeighbors(grid, current)) {
    const key = coordKey(neighbor);

    // Avoid revisiting nodes on the current DFS path (cycle detection)
    if (pathSet.has(key)) {
      continue;
    }

    const edgeCost = grid.cells[neighbor[0]][neighbor[1]].weight;
    const neighborG = g + edgeCost;

    // Yield frontier step for the neighbor being considered
    yield { type: 'frontier', coord: neighbor, parent: current, cost: neighborG + manhattan(neighbor, end) };

    // Record parent for path reconstruction
    parentMap.set(key, current);

    // Push neighbor onto DFS path
    path.push(neighbor);
    pathSet.add(key);

    const result = yield* search(grid, path, pathSet, parentMap, neighborG, threshold, end);
    nodesVisited += result.nodesVisited;

    if (result.status === FOUND) {
      return { status: FOUND, nextThreshold: FOUND, nodesVisited };
    }

    if (result.nextThreshold < minExceeding) {
      minExceeding = result.nextThreshold;
    }

    // Backtrack
    path.pop();
    pathSet.delete(key);
  }

  return { status: minExceeding, nextThreshold: minExceeding, nodesVisited };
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

export const idaStarEntry: AlgorithmEntry = {
  meta: {
    id: 'ida-star',
    name: 'IDA*',
    category: 'informed',
    description:
      'Iterative Deepening A* combines depth-first search with A*\'s f-cost bound. Each iteration deepens the f-cost threshold, re-exploring nodes until the optimal path is found. Uses O(d) memory instead of O(b^d).',
    timeComplexity: 'O(b^d)',
    spaceComplexity: 'O(d)',
    weighted: true,
    guaranteesShortestPath: true,
    directional: '4-dir',
  },
  run: idaStar,
};
