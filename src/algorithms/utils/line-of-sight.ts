import type { Coord, GridState } from '../../types/grid.ts';

/**
 * Bresenham line-of-sight check.
 * Returns true if no wall lies on the line from a to b.
 */
export function lineOfSight(grid: GridState, a: Coord, b: Coord): boolean {
  let [r0, c0] = a;
  const [r1, c1] = b;

  let dr = Math.abs(r1 - r0);
  let dc = Math.abs(c1 - c0);
  const sr = r0 < r1 ? 1 : -1;
  const sc = c0 < c1 ? 1 : -1;
  let err = dr - dc;

  while (true) {
    if (r0 < 0 || r0 >= grid.rows || c0 < 0 || c0 >= grid.cols) return false;
    if (grid.cells[r0][c0].type === 'wall') return false;
    if (r0 === r1 && c0 === c1) return true;

    const e2 = 2 * err;
    if (e2 > -dc) {
      err -= dc;
      r0 += sr;
    }
    if (e2 < dr) {
      err += dr;
      c0 += sc;
    }
  }
}
