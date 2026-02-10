import type { AlgorithmStep, AlgorithmResult, AlgorithmEntry } from '../types/algorithm.ts';
import type { Coord, GridState } from '../types/grid.ts';
import { coordKey } from '../types/grid.ts';
import { getNeighbors } from './utils/neighbors.ts';
import { MinHeap } from './utils/priority-queue.ts';
import { manhattan } from './utils/heuristics.ts';

function* swarm(
  grid: GridState,
  start: Coord,
  end: Coord,
): Generator<AlgorithmStep, AlgorithmResult, void> {
  // Swarm uses multiple "agents" exploring simultaneously
  // Weight combines distance-from-start and heuristic, but heavily
  // favors exploration breadth early, then converges later
  const gCost = new Map<string, number>();
  const parentMap = new Map<string, Coord>();
  const heap = new MinHeap<Coord>();
  let nodesVisited = 0;

  const startKey = coordKey(start);
  gCost.set(startKey, 0);
  heap.push(start, 0);

  while (!heap.isEmpty()) {
    const current = heap.pop()!;
    const currentKey = coordKey(current);
    const currentG = gCost.get(currentKey)!;
    nodesVisited++;

    yield { type: 'visit', coord: current, cost: currentG };

    if (current[0] === end[0] && current[1] === end[1]) {
      const path = reconstructPath(parentMap, start, end);
      for (const coord of path) {
        yield { type: 'path', coord };
      }
      return { path, nodesVisited, pathFound: true };
    }

    for (const neighbor of getNeighbors(grid, current)) {
      const nKey = coordKey(neighbor);
      const weight = grid.cells[neighbor[0]][neighbor[1]].weight;
      const tentativeG = currentG + weight;

      if (!gCost.has(nKey) || tentativeG < gCost.get(nKey)!) {
        gCost.set(nKey, tentativeG);
        parentMap.set(nKey, current);

        // Swarm priority: heavily weight the heuristic initially,
        // blending more g-cost as search progresses
        const h = manhattan(neighbor, end);
        const totalNodes = grid.rows * grid.cols;
        const progress = Math.min(nodesVisited / (totalNodes * 0.3), 1);
        // Early: explore wide (heuristic-heavy). Late: converge (cost-heavy like A*)
        const f = tentativeG * progress + h * (2 - progress);

        heap.push(neighbor, f);
        yield { type: 'frontier', coord: neighbor, parent: current, cost: tentativeG };
      }
    }
  }

  return { path: [], nodesVisited, pathFound: false };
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

export const swarmEntry: AlgorithmEntry = {
  meta: {
    id: 'swarm',
    name: 'Swarm',
    category: 'heuristic',
    description: 'Swarm algorithm explores broadly at first like BFS, then gradually converges toward the goal like A*. Shows wide multi-frontier exploration.',
    timeComplexity: 'O(E log V)',
    spaceComplexity: 'O(V)',
    weighted: true,
    guaranteesShortestPath: false,
    directional: '4-dir',
  },
  run: swarm,
};
