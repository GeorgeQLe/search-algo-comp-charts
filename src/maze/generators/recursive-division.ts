import type { GridState, Coord, Cell } from '../../types/grid.ts';

export function generateRecursiveDivision(rows: number, cols: number): GridState {
  // Start with an empty grid
  const cells: Cell[][] = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => ({
      row: r,
      col: c,
      type: 'empty' as const,
      weight: 1,
    }))
  );

  // Add border walls
  for (let r = 0; r < rows; r++) {
    cells[r][0].type = 'wall';
    cells[r][cols - 1].type = 'wall';
  }
  for (let c = 0; c < cols; c++) {
    cells[0][c].type = 'wall';
    cells[rows - 1][c].type = 'wall';
  }

  /**
   * Recursively divide the chamber defined by the region
   * [minR..maxR] x [minC..maxC] (inclusive, these are the passage bounds).
   */
  function divide(minR: number, maxR: number, minC: number, maxC: number) {
    const height = maxR - minR + 1;
    const width = maxC - minC + 1;

    // Need at least 3 cells in some dimension to place a wall
    if (height < 3 || width < 3) return;

    // Choose orientation: wider chambers get vertical walls, taller get horizontal
    const horizontal = width < height
      ? true
      : height < width
        ? false
        : Math.random() < 0.5;

    if (horizontal) {
      // Pick a wall row on an even coordinate (so passages stay on odd coords)
      const possibleRows: number[] = [];
      for (let r = minR + 1; r < maxR; r += 2) {
        possibleRows.push(r);
      }
      if (possibleRows.length === 0) return;
      const wallRow = possibleRows[Math.floor(Math.random() * possibleRows.length)];

      // Pick a passage gap on an odd coordinate
      const possibleGaps: number[] = [];
      for (let c = minC; c <= maxC; c += 2) {
        possibleGaps.push(c);
      }
      if (possibleGaps.length === 0) return;
      const gapCol = possibleGaps[Math.floor(Math.random() * possibleGaps.length)];

      // Draw horizontal wall
      for (let c = minC; c <= maxC; c++) {
        if (c !== gapCol) {
          cells[wallRow][c].type = 'wall';
        }
      }

      // Recurse on top and bottom chambers
      divide(minR, wallRow - 1, minC, maxC);
      divide(wallRow + 1, maxR, minC, maxC);
    } else {
      // Vertical wall
      const possibleCols: number[] = [];
      for (let c = minC + 1; c < maxC; c += 2) {
        possibleCols.push(c);
      }
      if (possibleCols.length === 0) return;
      const wallCol = possibleCols[Math.floor(Math.random() * possibleCols.length)];

      // Pick a passage gap on an odd coordinate
      const possibleGaps: number[] = [];
      for (let r = minR; r <= maxR; r += 2) {
        possibleGaps.push(r);
      }
      if (possibleGaps.length === 0) return;
      const gapRow = possibleGaps[Math.floor(Math.random() * possibleGaps.length)];

      // Draw vertical wall
      for (let r = minR; r <= maxR; r++) {
        if (r !== gapRow) {
          cells[r][wallCol].type = 'wall';
        }
      }

      // Recurse on left and right chambers
      divide(minR, maxR, minC, wallCol - 1);
      divide(minR, maxR, wallCol + 1, maxC);
    }
  }

  // Start recursion on the inner area (excluding border walls)
  divide(1, rows - 2, 1, cols - 2);

  // Place start and end
  const start: Coord = [1, 1];
  const endR = rows - 2 > 0 ? rows - 2 : rows - 1;
  const endC = cols - 2 > 0 ? cols - 2 : cols - 1;
  const end: Coord = [endR, endC];

  // Ensure start and end are empty
  cells[start[0]][start[1]].type = 'empty';
  cells[end[0]][end[1]].type = 'empty';

  cells[start[0]][start[1]].type = 'start';
  cells[end[0]][end[1]].type = 'end';

  return { rows, cols, cells, start, end };
}
