import type { AlgorithmStep, AlgorithmResult, AlgorithmEntry } from '../types/algorithm.ts';
import type { Coord, GridState } from '../types/grid.ts';
import { coordKey } from '../types/grid.ts';
import { getNeighbors } from './utils/neighbors.ts';

function* floydWarshall(
  grid: GridState,
  start: Coord,
  end: Coord,
): Generator<AlgorithmStep, AlgorithmResult, void> {
  let nodesVisited = 0;

  // Collect vertices
  const vertices: Coord[] = [];
  const indexMap = new Map<string, number>();
  for (let r = 0; r < grid.rows; r++) {
    for (let c = 0; c < grid.cols; c++) {
      if (grid.cells[r][c].type !== 'wall') {
        indexMap.set(coordKey([r, c]), vertices.length);
        vertices.push([r, c]);
      }
    }
  }

  const n = vertices.length;
  // For very large grids, bail early with a warning
  if (n > 200) {
    return {
      path: [],
      nodesVisited: 0,
      pathFound: false,
      warning: `Floyd-Warshall skipped: grid has ${n} non-wall cells (max 200). Use a smaller grid or a different algorithm.`,
    };
  }

  // Initialize distance matrix
  const dist: number[][] = Array.from({ length: n }, () => Array(n).fill(Infinity));
  const next: (number | -1)[][] = Array.from({ length: n }, () => Array(n).fill(-1));

  for (let i = 0; i < n; i++) {
    dist[i][i] = 0;
    next[i][i] = i;
  }

  // Set direct edges
  for (let i = 0; i < n; i++) {
    const vertex = vertices[i];
    for (const neighbor of getNeighbors(grid, vertex)) {
      const j = indexMap.get(coordKey(neighbor));
      if (j !== undefined) {
        const weight = grid.cells[neighbor[0]][neighbor[1]].weight;
        dist[i][j] = weight;
        next[i][j] = j;
      }
    }
  }

  // Floyd-Warshall main loop
  for (let k = 0; k < n; k++) {
    nodesVisited++;
    yield { type: 'visit', coord: vertices[k], cost: k };

    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (dist[i][k] + dist[k][j] < dist[i][j]) {
          dist[i][j] = dist[i][k] + dist[k][j];
          next[i][j] = next[i][k];
          // Yield relaxation for nodes related to start-end path
          if (i === indexMap.get(coordKey(start)) || j === indexMap.get(coordKey(end))) {
            yield { type: 'relax', coord: vertices[k], cost: dist[i][j] };
          }
        }
      }
    }
  }

  // Reconstruct path
  const si = indexMap.get(coordKey(start));
  const ei = indexMap.get(coordKey(end));
  if (si === undefined || ei === undefined || dist[si][ei] === Infinity) {
    return { path: [], nodesVisited, pathFound: false };
  }

  const path: Coord[] = [];
  let current = si;
  while (current !== ei) {
    path.push(vertices[current]);
    current = next[current][ei];
    if (current === -1) return { path: [], nodesVisited, pathFound: false };
  }
  path.push(vertices[ei]);

  for (const coord of path) {
    yield { type: 'path', coord };
  }

  return { path, nodesVisited, pathFound: true };
}

export const floydWarshallEntry: AlgorithmEntry = {
  meta: {
    id: 'floyd-warshall',
    name: 'Floyd-Warshall',
    category: 'all-pairs',
    description: 'Floyd-Warshall computes shortest paths between ALL pairs of nodes. O(V^3) so only practical on small grids. Shows matrix update visualization.',
    timeComplexity: 'O(V^3)',
    spaceComplexity: 'O(V^2)',
    weighted: true,
    guaranteesShortestPath: true,
    directional: '4-dir',
  },
  run: floydWarshall,
};
