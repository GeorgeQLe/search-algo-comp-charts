import type { AlgorithmStep, AlgorithmResult, AlgorithmEntry } from '../types/algorithm.ts';
import type { Coord, GridState } from '../types/grid.ts';
import { coordKey } from '../types/grid.ts';
import { getNeighbors } from './utils/neighbors.ts';
import { manhattan } from './utils/heuristics.ts';
import { reconstructPath } from './utils/reconstruct-path.ts';

interface FringeNode {
  coord: Coord;
  g: number;
}

function* fringeSearch(
  grid: GridState,
  start: Coord,
  end: Coord,
): Generator<AlgorithmStep, AlgorithmResult, void> {
  const parentMap = new Map<string, Coord>();
  const gCache = new Map<string, number>();
  let nodesVisited = 0;

  let fringe: FringeNode[] = [{ coord: start, g: 0 }];
  gCache.set(coordKey(start), 0);

  let threshold = manhattan(start, end);

  while (fringe.length > 0) {
    let minExceeding = Infinity;
    const now: FringeNode[] = [];
    const later: FringeNode[] = [];

    for (const node of fringe) {
      const key = coordKey(node.coord);
      const cachedG = gCache.get(key);
      if (cachedG !== undefined && cachedG < node.g) continue;

      const f = node.g + manhattan(node.coord, end);

      if (f > threshold) {
        if (f < minExceeding) minExceeding = f;
        later.push(node);
        continue;
      }

      nodesVisited++;
      yield { type: 'visit', coord: node.coord, cost: node.g };

      if (node.coord[0] === end[0] && node.coord[1] === end[1]) {
        const path = reconstructPath(parentMap, start, end);
        for (const coord of path) {
          yield { type: 'path', coord };
        }
        return { path, nodesVisited, pathFound: true };
      }

      for (const neighbor of getNeighbors(grid, node.coord)) {
        const neighborKey = coordKey(neighbor);
        const moveCost = grid.cells[neighbor[0]][neighbor[1]].weight;
        const tentativeG = node.g + moveCost;

        if (!gCache.has(neighborKey) || tentativeG < gCache.get(neighborKey)!) {
          gCache.set(neighborKey, tentativeG);
          parentMap.set(neighborKey, node.coord);
          now.push({ coord: neighbor, g: tentativeG });
          yield { type: 'frontier', coord: neighbor, parent: node.coord, cost: tentativeG };
        }
      }
    }

    if (now.length === 0 && later.length === 0) break;

    if (now.length > 0) {
      fringe = [...now, ...later];
    } else {
      threshold = minExceeding;
      fringe = later;
    }
  }

  return { path: [], nodesVisited, pathFound: false };
}

export const fringeSearchEntry: AlgorithmEntry = {
  meta: {
    id: 'fringe-search',
    name: 'Fringe Search',
    category: 'informed',
    description: 'Fringe Search uses iterative threshold deepening like IDA* but caches frontier nodes between iterations. Avoids re-expanding cached nodes, making it more efficient than IDA* on graphs.',
    timeComplexity: 'O(b^d)',
    spaceComplexity: 'O(V)',
    weighted: true,
    guaranteesShortestPath: true,
    directional: '4-dir',
  },
  run: fringeSearch,
};
