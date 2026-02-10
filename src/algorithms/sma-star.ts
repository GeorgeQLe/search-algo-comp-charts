import type { AlgorithmStep, AlgorithmResult, AlgorithmEntry } from '../types/algorithm.ts';
import type { Coord, GridState } from '../types/grid.ts';
import { coordKey } from '../types/grid.ts';
import { getNeighbors } from './utils/neighbors.ts';
import { manhattan } from './utils/heuristics.ts';
import { reconstructPath } from './utils/reconstruct-path.ts';

const MAX_NODES = 500;

interface SmaNode {
  coord: Coord;
  g: number;
  f: number;
  forgotten: number; // best f of forgotten children
  depth: number;
}

function* smaStar(
  grid: GridState,
  start: Coord,
  end: Coord,
): Generator<AlgorithmStep, AlgorithmResult, void> {
  const parentMap = new Map<string, Coord>();
  const nodeMap = new Map<string, SmaNode>();
  let nodesVisited = 0;

  // Open list sorted by f (use array + sort for simplicity within MAX_NODES)
  const open: SmaNode[] = [];

  const startNode: SmaNode = {
    coord: start,
    g: 0,
    f: manhattan(start, end),
    forgotten: 0,
    depth: 0,
  };
  open.push(startNode);
  nodeMap.set(coordKey(start), startNode);

  while (open.length > 0) {
    // Sort: lowest f first
    open.sort((a, b) => a.f - b.f);

    const best = open[0];
    const bestKey = coordKey(best.coord);
    nodesVisited++;

    yield { type: 'visit', coord: best.coord, cost: best.f };

    if (best.coord[0] === end[0] && best.coord[1] === end[1]) {
      const path = reconstructPath(parentMap, start, end);
      for (const coord of path) {
        yield { type: 'path', coord };
      }
      return { path, nodesVisited, pathFound: true };
    }

    // Generate successors
    const neighbors = getNeighbors(grid, best.coord);
    let expanded = false;

    for (const neighbor of neighbors) {
      const neighborKey = coordKey(neighbor);
      const moveCost = grid.cells[neighbor[0]][neighbor[1]].weight;
      const tentativeG = best.g + moveCost;
      const tentativeF = Math.max(tentativeG + manhattan(neighbor, end), best.f);

      // If already in open with better f, skip
      const existing = nodeMap.get(neighborKey);
      if (existing && existing.f <= tentativeF) continue;

      // Memory limit: evict worst node
      if (open.length >= MAX_NODES) {
        // Find worst (highest f) that is not the best or the neighbor
        let worstIdx = open.length - 1;
        while (worstIdx >= 0) {
          const wk = coordKey(open[worstIdx].coord);
          if (wk !== bestKey && wk !== neighborKey) break;
          worstIdx--;
        }
        if (worstIdx < 0) continue;

        const worst = open[worstIdx];
        const worstKey = coordKey(worst.coord);

        // Back up f to parent
        const worstParentKey = parentMap.get(worstKey);
        if (worstParentKey) {
          const parentNode = nodeMap.get(coordKey(worstParentKey));
          if (parentNode) {
            parentNode.forgotten = Math.max(parentNode.forgotten, worst.f);
          }
        }

        yield { type: 'relax', coord: worst.coord, cost: worst.f };

        open.splice(worstIdx, 1);
        nodeMap.delete(worstKey);
      }

      const childNode: SmaNode = {
        coord: neighbor,
        g: tentativeG,
        f: tentativeF,
        forgotten: 0,
        depth: best.depth + 1,
      };

      if (existing) {
        // Update existing
        const idx = open.indexOf(existing);
        if (idx >= 0) open.splice(idx, 1);
      }

      open.push(childNode);
      nodeMap.set(neighborKey, childNode);
      parentMap.set(neighborKey, best.coord);

      yield { type: 'frontier', coord: neighbor, parent: best.coord, cost: tentativeF };
      expanded = true;
    }

    // If node has forgotten children, re-insert a placeholder child with forgotten f
    if (best.forgotten > 0 && !expanded) {
      best.f = best.forgotten;
      best.forgotten = 0;
    } else if (!expanded) {
      // No successors, remove from open
      const idx = open.indexOf(best);
      if (idx >= 0) open.splice(idx, 1);
    }
  }

  return { path: [], nodesVisited, pathFound: false };
}

export const smaStarEntry: AlgorithmEntry = {
  meta: {
    id: 'sma-star',
    name: 'SMA*',
    category: 'informed',
    description: 'Simplified Memory-Bounded A* runs A* with a node limit of 500. When memory is full, the worst node is evicted and its f-value is backed up to its parent for potential re-expansion.',
    timeComplexity: 'O(E log V)',
    spaceComplexity: 'O(M)',
    weighted: true,
    guaranteesShortestPath: true,
    directional: '4-dir',
  },
  run: smaStar,
};
