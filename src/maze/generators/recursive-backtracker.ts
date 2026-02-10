import type { GridState, Coord, Cell } from '../../types/grid.ts';

export function generateRecursiveBacktracker(rows: number, cols: number): GridState {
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

  const stack: Coord[] = [];
  const visited = new Set<string>();

  // Start at (1,1)
  const startR = 1;
  const startC = 1;
  cells[startR][startC].type = 'empty';
  visited.add(`${startR},${startC}`);
  stack.push([startR, startC]);

  const directions: Coord[] = [[-2, 0], [2, 0], [0, -2], [0, 2]];

  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const [cr, cc] = current;

    // Find unvisited neighbors
    const unvisited: { next: Coord; wall: Coord }[] = [];
    for (const [dr, dc] of directions) {
      const nr = cr + dr;
      const nc = cc + dc;
      if (nr > 0 && nr < mazeRows && nc > 0 && nc < mazeCols && !visited.has(`${nr},${nc}`)) {
        unvisited.push({
          next: [nr, nc],
          wall: [cr + dr / 2, cc + dc / 2],
        });
      }
    }

    if (unvisited.length > 0) {
      const chosen = unvisited[Math.floor(Math.random() * unvisited.length)];
      // Remove wall between current and next
      cells[chosen.wall[0]][chosen.wall[1]].type = 'empty';
      cells[chosen.next[0]][chosen.next[1]].type = 'empty';
      visited.add(`${chosen.next[0]},${chosen.next[1]}`);
      stack.push(chosen.next);
    } else {
      stack.pop();
    }
  }

  // Place start and end
  const start: Coord = [1, 1];
  const end: Coord = [mazeRows - 2 > 0 ? mazeRows - 2 : mazeRows - 1, mazeCols - 2 > 0 ? mazeCols - 2 : mazeCols - 1];

  // Ensure end is empty
  cells[end[0]][end[1]].type = 'empty';

  cells[start[0]][start[1]].type = 'start';
  cells[end[0]][end[1]].type = 'end';

  return { rows, cols, cells, start, end };
}
