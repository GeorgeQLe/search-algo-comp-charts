import type { GridState, Coord, Cell } from '../../types/grid.ts';

export function generatePrims(rows: number, cols: number): GridState {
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

  const visited = new Set<string>();
  const wallList: { cell: Coord; wall: Coord; neighbor: Coord }[] = [];

  const directions: Coord[] = [[-2, 0], [2, 0], [0, -2], [0, 2]];

  function addWalls(r: number, c: number) {
    for (const [dr, dc] of directions) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr > 0 && nr < mazeRows && nc > 0 && nc < mazeCols && !visited.has(`${nr},${nc}`)) {
        wallList.push({
          cell: [r, c],
          wall: [r + dr / 2, c + dc / 2],
          neighbor: [nr, nc],
        });
      }
    }
  }

  // Pick a random starting cell (odd coordinates)
  const startR = 1;
  const startC = 1;
  cells[startR][startC].type = 'empty';
  visited.add(`${startR},${startC}`);
  addWalls(startR, startC);

  while (wallList.length > 0) {
    // Pick a random wall from the list
    const idx = Math.floor(Math.random() * wallList.length);
    const { wall, neighbor } = wallList[idx];

    // Remove this wall entry from the list
    wallList[idx] = wallList[wallList.length - 1];
    wallList.pop();

    const [nr, nc] = neighbor;

    // If the neighbor has not been visited, carve the passage
    if (!visited.has(`${nr},${nc}`)) {
      cells[wall[0]][wall[1]].type = 'empty';
      cells[nr][nc].type = 'empty';
      visited.add(`${nr},${nc}`);
      addWalls(nr, nc);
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
