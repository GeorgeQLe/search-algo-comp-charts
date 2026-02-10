import type { AlgorithmStep, AlgorithmResult, AlgorithmEntry } from '../types/algorithm.ts';
import type { Coord, GridState } from '../types/grid.ts';
import { coordKey } from '../types/grid.ts';
import { euclidean } from './utils/heuristics.ts';

const ETA = 100;   // repulsive gain
const D0 = 5;      // influence distance of walls

function* potentialField(
  grid: GridState,
  start: Coord,
  end: Coord,
): Generator<AlgorithmStep, AlgorithmResult, void> {
  let nodesVisited = 0;

  // Precompute potential field
  const potential = new Map<string, number>();

  // Find all wall cells for repulsive field
  const walls: Coord[] = [];
  for (let r = 0; r < grid.rows; r++) {
    for (let c = 0; c < grid.cols; c++) {
      if (grid.cells[r][c].type === 'wall') {
        walls.push([r, c]);
      }
    }
  }

  // Compute potential for each non-wall cell
  for (let r = 0; r < grid.rows; r++) {
    for (let c = 0; c < grid.cols; c++) {
      if (grid.cells[r][c].type === 'wall') continue;

      const coord: Coord = [r, c];
      const key = coordKey(coord);

      // Attractive potential
      const uAtt = 0.5 * euclidean(coord, end) ** 2;

      // Repulsive potential from nearby walls
      let uRep = 0;
      for (const wall of walls) {
        const dist = euclidean(coord, wall);
        if (dist < D0 && dist > 0) {
          uRep += 0.5 * ETA * (1 / dist - 1 / D0) ** 2;
        }
      }

      potential.set(key, uAtt + uRep);
      nodesVisited++;

      yield { type: 'visit', coord, cost: uAtt + uRep };
    }
  }

  // Gradient descent from start
  const path: Coord[] = [start];
  let current = start;
  const visited = new Set<string>();
  visited.add(coordKey(start));

  const maxSteps = grid.rows * grid.cols;

  for (let step = 0; step < maxSteps; step++) {
    if (current[0] === end[0] && current[1] === end[1]) break;

    let bestNeighbor: Coord | null = null;
    let bestPotential = Infinity;

    // Check 4-directional neighbors
    const dirs: Coord[] = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (const [dr, dc] of dirs) {
      const nr = current[0] + dr;
      const nc = current[1] + dc;
      if (nr < 0 || nr >= grid.rows || nc < 0 || nc >= grid.cols) continue;
      if (grid.cells[nr][nc].type === 'wall') continue;

      const neighbor: Coord = [nr, nc];
      const key = coordKey(neighbor);
      const p = potential.get(key) ?? Infinity;

      if (p < bestPotential && !visited.has(key)) {
        bestPotential = p;
        bestNeighbor = neighbor;
      }
    }

    if (!bestNeighbor) {
      // Local minimum — no unvisited neighbor has lower potential
      for (const coord of path) {
        yield { type: 'path', coord };
      }
      return { path: [], nodesVisited, pathFound: false };
    }

    visited.add(coordKey(bestNeighbor));
    path.push(bestNeighbor);
    current = bestNeighbor;
  }

  const found = current[0] === end[0] && current[1] === end[1];

  for (const coord of path) {
    yield { type: 'path', coord };
  }

  return { path: found ? path : [], nodesVisited, pathFound: found };
}

export const potentialFieldEntry: AlgorithmEntry = {
  meta: {
    id: 'potential-field',
    name: 'Potential Field',
    category: 'heuristic',
    description: 'Potential Field creates an attractive force from the goal and repulsive forces from walls. Gradient descent follows the combined potential. Can get stuck in local minima.',
    timeComplexity: 'O(V)',
    spaceComplexity: 'O(V)',
    weighted: false,
    guaranteesShortestPath: false,
    directional: '4-dir',
  },
  run: potentialField,
};
