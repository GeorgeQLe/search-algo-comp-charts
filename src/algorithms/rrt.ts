import type { AlgorithmStep, AlgorithmResult, AlgorithmEntry } from '../types/algorithm.ts';
import type { Coord, GridState } from '../types/grid.ts';
import { coordKey } from '../types/grid.ts';
import { manhattan } from './utils/heuristics.ts';

const GOAL_BIAS = 0.05;

function* rrt(
  grid: GridState,
  start: Coord,
  end: Coord,
): Generator<AlgorithmStep, AlgorithmResult, void> {
  const parentMap = new Map<string, Coord>();
  const treeNodes: Coord[] = [start];
  const treeSet = new Set<string>([coordKey(start)]);
  let nodesVisited = 0;

  const maxIterations = grid.rows * grid.cols * 4;

  for (let iter = 0; iter < maxIterations; iter++) {
    // Sample random cell (with goal bias)
    let sample: Coord;
    if (Math.random() < GOAL_BIAS) {
      sample = end;
    } else {
      sample = [
        Math.floor(Math.random() * grid.rows),
        Math.floor(Math.random() * grid.cols),
      ];
    }

    yield { type: 'sample', coord: sample };

    // Skip if sample is a wall
    if (grid.cells[sample[0]][sample[1]].type === 'wall') continue;

    // Find nearest tree node
    let nearest: Coord = treeNodes[0];
    let nearestDist = manhattan(nearest, sample);
    for (let i = 1; i < treeNodes.length; i++) {
      const d = manhattan(treeNodes[i], sample);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = treeNodes[i];
      }
    }

    // Extend one step toward sample
    const dr = sample[0] - nearest[0];
    const dc = sample[1] - nearest[1];
    let stepR = 0;
    let stepC = 0;

    if (Math.abs(dr) >= Math.abs(dc)) {
      stepR = dr > 0 ? 1 : dr < 0 ? -1 : 0;
    } else {
      stepC = dc > 0 ? 1 : dc < 0 ? -1 : 0;
    }

    const newR = nearest[0] + stepR;
    const newC = nearest[1] + stepC;

    if (newR < 0 || newR >= grid.rows || newC < 0 || newC >= grid.cols) continue;
    if (grid.cells[newR][newC].type === 'wall') continue;

    const newNode: Coord = [newR, newC];
    const newKey = coordKey(newNode);

    if (treeSet.has(newKey)) continue;

    treeSet.add(newKey);
    treeNodes.push(newNode);
    parentMap.set(newKey, nearest);
    nodesVisited++;

    yield { type: 'visit', coord: newNode, parent: nearest };

    // Check if we reached the goal
    if (newNode[0] === end[0] && newNode[1] === end[1]) {
      const path: Coord[] = [];
      let cur: Coord | undefined = end;
      while (cur && !(cur[0] === start[0] && cur[1] === start[1])) {
        path.unshift(cur);
        cur = parentMap.get(coordKey(cur));
      }
      path.unshift(start);

      for (const coord of path) {
        yield { type: 'path', coord };
      }
      return { path, nodesVisited, pathFound: true };
    }
  }

  return { path: [], nodesVisited, pathFound: false };
}

export const rrtEntry: AlgorithmEntry = {
  meta: {
    id: 'rrt',
    name: 'RRT',
    category: 'probabilistic',
    description: 'Rapidly-exploring Random Trees grows a tree by sampling random points and extending the nearest tree node toward them. Uses 5% goal bias. Non-optimal but explores space efficiently.',
    timeComplexity: 'O(n × V)',
    spaceComplexity: 'O(n)',
    weighted: false,
    guaranteesShortestPath: false,
    directional: '4-dir',
  },
  run: rrt,
};
