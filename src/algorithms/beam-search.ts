import type { AlgorithmStep, AlgorithmResult, AlgorithmEntry } from '../types/algorithm.ts';
import type { Coord, GridState } from '../types/grid.ts';
import { coordKey } from '../types/grid.ts';
import { getNeighbors } from './utils/neighbors.ts';
import { manhattan } from './utils/heuristics.ts';
import { reconstructPath } from './utils/reconstruct-path.ts';

const BEAM_WIDTH = 50;

function* beamSearch(
  grid: GridState,
  start: Coord,
  end: Coord,
): Generator<AlgorithmStep, AlgorithmResult, void> {
  const parentMap = new Map<string, Coord>();
  const visited = new Set<string>();
  let nodesVisited = 0;

  let beam: Coord[] = [start];
  visited.add(coordKey(start));

  while (beam.length > 0) {
    const children: { coord: Coord; h: number; parent: Coord }[] = [];

    for (const current of beam) {
      nodesVisited++;
      yield { type: 'visit', coord: current };

      if (current[0] === end[0] && current[1] === end[1]) {
        const path = reconstructPath(parentMap, start, end);
        for (const coord of path) {
          yield { type: 'path', coord };
        }
        return { path, nodesVisited, pathFound: true };
      }

      for (const neighbor of getNeighbors(grid, current)) {
        const key = coordKey(neighbor);
        if (!visited.has(key)) {
          visited.add(key);
          children.push({ coord: neighbor, h: manhattan(neighbor, end), parent: current });
        }
      }
    }

    if (children.length === 0) break;

    // Sort by heuristic and keep only top BEAM_WIDTH
    children.sort((a, b) => a.h - b.h);
    const kept = children.slice(0, BEAM_WIDTH);

    beam = [];
    for (const child of kept) {
      parentMap.set(coordKey(child.coord), child.parent);
      beam.push(child.coord);
      yield { type: 'frontier', coord: child.coord, parent: child.parent, cost: child.h };
    }
  }

  return { path: [], nodesVisited, pathFound: false };
}

export const beamSearchEntry: AlgorithmEntry = {
  meta: {
    id: 'beam-search',
    name: 'Beam Search',
    category: 'heuristic',
    description: 'Beam Search is a breadth-first search that keeps only the top W=50 most promising nodes at each level. Fast but incomplete — may fail to find a path even when one exists.',
    timeComplexity: 'O(W × d)',
    spaceComplexity: 'O(W × d)',
    weighted: false,
    guaranteesShortestPath: false,
    directional: '4-dir',
  },
  run: beamSearch,
};
