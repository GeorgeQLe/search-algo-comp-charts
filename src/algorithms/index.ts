import type { AlgorithmEntry } from '../types/algorithm.ts';
import { bfsEntry } from './bfs.ts';
import { dfsEntry } from './dfs.ts';
import { dijkstraEntry } from './dijkstra.ts';
import { aStarEntry } from './a-star.ts';
import { greedyBestFirstEntry } from './greedy-best-first.ts';
import { bidirectionalBfsEntry } from './bidirectional-bfs.ts';
import { idaStarEntry } from './ida-star.ts';
import { jpsEntry } from './jump-point-search.ts';
import { dStarLiteEntry } from './d-star-lite.ts';
import { bellmanFordEntry } from './bellman-ford.ts';
import { floydWarshallEntry } from './floyd-warshall.ts';
import { swarmEntry } from './swarm.ts';
import { convergentSwarmEntry } from './convergent-swarm.ts';
import { weightedAStarEntry } from './weighted-a-star.ts';
import { iddfsEntry } from './iddfs.ts';
import { wavefrontEntry } from './wavefront.ts';
import { beamSearchEntry } from './beam-search.ts';
import { bidirectionalDijkstraEntry } from './bidirectional-dijkstra.ts';
import { thetaStarEntry } from './theta-star.ts';
import { fringeSearchEntry } from './fringe-search.ts';
import { smaStarEntry } from './sma-star.ts';
import { lpaStarEntry } from './lpa-star.ts';
import { potentialFieldEntry } from './potential-field.ts';
import { rrtEntry } from './rrt.ts';
import { antColonyEntry } from './ant-colony.ts';
import { nbaStarEntry } from './nba-star.ts';

const registry = new Map<string, AlgorithmEntry>();

function register(entry: AlgorithmEntry): void {
  registry.set(entry.meta.id, entry);
}

register(bfsEntry);
register(dfsEntry);
register(dijkstraEntry);
register(aStarEntry);
register(greedyBestFirstEntry);
register(bidirectionalBfsEntry);
register(idaStarEntry);
register(jpsEntry);
register(dStarLiteEntry);
register(bellmanFordEntry);
register(floydWarshallEntry);
register(swarmEntry);
register(convergentSwarmEntry);
register(weightedAStarEntry);
register(iddfsEntry);
register(wavefrontEntry);
register(beamSearchEntry);
register(bidirectionalDijkstraEntry);
register(thetaStarEntry);
register(fringeSearchEntry);
register(smaStarEntry);
register(lpaStarEntry);
register(potentialFieldEntry);
register(rrtEntry);
register(antColonyEntry);
register(nbaStarEntry);

export function getAlgorithm(id: string): AlgorithmEntry | undefined {
  return registry.get(id);
}

export function getAllAlgorithms(): AlgorithmEntry[] {
  return Array.from(registry.values());
}

export function getAlgorithmIds(): string[] {
  return Array.from(registry.keys());
}

export { registry };
