import type { GridState, Coord, Cell } from '../../types/grid.ts';

/**
 * Union-Find (Disjoint Set Union) data structure for Kruskal's algorithm.
 */
class UnionFind {
  private parent: number[];
  private rank: number[];

  constructor(size: number) {
    this.parent = Array.from({ length: size }, (_, i) => i);
    this.rank = new Array(size).fill(0);
  }

  find(x: number): number {
    if (this.parent[x] !== x) {
      this.parent[x] = this.find(this.parent[x]); // path compression
    }
    return this.parent[x];
  }

  union(a: number, b: number): boolean {
    const rootA = this.find(a);
    const rootB = this.find(b);
    if (rootA === rootB) return false;

    // Union by rank
    if (this.rank[rootA] < this.rank[rootB]) {
      this.parent[rootA] = rootB;
    } else if (this.rank[rootA] > this.rank[rootB]) {
      this.parent[rootB] = rootA;
    } else {
      this.parent[rootB] = rootA;
      this.rank[rootA]++;
    }
    return true;
  }
}

export function generateKruskals(rows: number, cols: number): GridState {
  // Start with all walls
  const cells: Cell[][] = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => ({
      row: r,
      col: c,
      type: 'wall' as const,
      weight: 1,
    }))
  );

  // Ensure odd dimensions for clean corridors
  const mazeRows = rows % 2 === 0 ? rows - 1 : rows;
  const mazeCols = cols % 2 === 0 ? cols - 1 : cols;

  // Collect all passage cells (odd row, odd col)
  const passageCells: Coord[] = [];
  for (let r = 1; r < mazeRows; r += 2) {
    for (let c = 1; c < mazeCols; c += 2) {
      passageCells.push([r, c]);
      cells[r][c].type = 'empty';
    }
  }

  // Map each passage cell to an index for union-find
  const cellIndex = new Map<string, number>();
  passageCells.forEach((coord, i) => {
    cellIndex.set(`${coord[0]},${coord[1]}`, i);
  });

  const uf = new UnionFind(passageCells.length);

  // Collect all edges (walls between adjacent passage cells)
  const edges: { cellA: Coord; cellB: Coord; wall: Coord }[] = [];
  for (const [r, c] of passageCells) {
    // Right neighbor
    if (c + 2 < mazeCols) {
      edges.push({
        cellA: [r, c],
        cellB: [r, c + 2],
        wall: [r, c + 1],
      });
    }
    // Down neighbor
    if (r + 2 < mazeRows) {
      edges.push({
        cellA: [r, c],
        cellB: [r + 2, c],
        wall: [r + 1, c],
      });
    }
  }

  // Shuffle edges randomly (Fisher-Yates)
  for (let i = edges.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [edges[i], edges[j]] = [edges[j], edges[i]];
  }

  // Process each edge
  for (const { cellA, cellB, wall } of edges) {
    const idxA = cellIndex.get(`${cellA[0]},${cellA[1]}`)!;
    const idxB = cellIndex.get(`${cellB[0]},${cellB[1]}`)!;

    if (uf.union(idxA, idxB)) {
      // Cells are in different sets -- remove the wall
      cells[wall[0]][wall[1]].type = 'empty';
    }
  }

  // Place start and end
  const start: Coord = [1, 1];
  const end: Coord = [
    mazeRows - 2 > 0 ? mazeRows - 2 : mazeRows - 1,
    mazeCols - 2 > 0 ? mazeCols - 2 : mazeCols - 1,
  ];

  // Ensure end is empty
  cells[end[0]][end[1]].type = 'empty';

  cells[start[0]][start[1]].type = 'start';
  cells[end[0]][end[1]].type = 'end';

  return { rows, cols, cells, start, end };
}
