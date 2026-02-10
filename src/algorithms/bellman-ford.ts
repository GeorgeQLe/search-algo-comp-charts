import type { AlgorithmStep, AlgorithmResult, AlgorithmEntry } from '../types/algorithm.ts';
import type { Coord, GridState } from '../types/grid.ts';
import { coordKey } from '../types/grid.ts';
import { getNeighbors } from './utils/neighbors.ts';

function* bellmanFord(
  grid: GridState,
  start: Coord,
  end: Coord,
): Generator<AlgorithmStep, AlgorithmResult, void> {
  const dist = new Map<string, number>();
  const parentMap = new Map<string, Coord>();
  let nodesVisited = 0;

  // Collect all non-wall vertices
  const vertices: Coord[] = [];
  for (let r = 0; r < grid.rows; r++) {
    for (let c = 0; c < grid.cols; c++) {
      if (grid.cells[r][c].type !== 'wall') {
        vertices.push([r, c]);
        dist.set(coordKey([r, c]), Infinity);
      }
    }
  }
  dist.set(coordKey(start), 0);

  const V = vertices.length;

  // Relax edges V-1 times
  for (let i = 0; i < V - 1; i++) {
    let changed = false;
    for (const vertex of vertices) {
      const vKey = coordKey(vertex);
      const vDist = dist.get(vKey)!;
      if (vDist === Infinity) continue;

      nodesVisited++;
      yield { type: 'visit', coord: vertex, cost: vDist };

      for (const neighbor of getNeighbors(grid, vertex)) {
        const nKey = coordKey(neighbor);
        const weight = grid.cells[neighbor[0]][neighbor[1]].weight;
        const newDist = vDist + weight;

        if (newDist < dist.get(nKey)!) {
          dist.set(nKey, newDist);
          parentMap.set(nKey, vertex);
          changed = true;
          yield { type: 'relax', coord: neighbor, parent: vertex, cost: newDist };
        }
      }
    }
    if (!changed) break;
  }

  // Reconstruct path
  const endKey = coordKey(end);
  if (dist.get(endKey) === Infinity) {
    return { path: [], nodesVisited, pathFound: false };
  }

  const path: Coord[] = [];
  let current: Coord | undefined = end;
  while (current && !(current[0] === start[0] && current[1] === start[1])) {
    path.unshift(current);
    current = parentMap.get(coordKey(current));
  }
  path.unshift(start);

  for (const coord of path) {
    yield { type: 'path', coord };
  }

  return { path, nodesVisited, pathFound: true };
}

export const bellmanFordEntry: AlgorithmEntry = {
  meta: {
    id: 'bellman-ford',
    name: 'Bellman-Ford',
    category: 'weighted',
    description: 'Bellman-Ford relaxes all edges V-1 times. Handles negative weights but slower than Dijkstra. Shows wave-like relaxation pattern.',
    timeComplexity: 'O(VE)',
    spaceComplexity: 'O(V)',
    weighted: true,
    guaranteesShortestPath: true,
    directional: '4-dir',
  },
  run: bellmanFord,
};
