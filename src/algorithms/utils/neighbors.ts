import type { Coord, GridState } from '../../types/grid.ts';

const DIRS_4: Coord[] = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const DIRS_8: Coord[] = [
  [-1, 0], [1, 0], [0, -1], [0, 1],
  [-1, -1], [-1, 1], [1, -1], [1, 1],
];

export function getNeighbors(
  grid: GridState,
  coord: Coord,
  directions: '4-dir' | '8-dir' = '4-dir',
): Coord[] {
  const dirs = directions === '8-dir' ? DIRS_8 : DIRS_4;
  const result: Coord[] = [];
  for (const [dr, dc] of dirs) {
    const nr = coord[0] + dr;
    const nc = coord[1] + dc;
    if (nr >= 0 && nr < grid.rows && nc >= 0 && nc < grid.cols && grid.cells[nr][nc].type !== 'wall') {
      // For 8-dir, check diagonal movement isn't cutting through walls
      if (directions === '8-dir' && dr !== 0 && dc !== 0) {
        if (grid.cells[coord[0] + dr][coord[1]].type === 'wall' &&
            grid.cells[coord[0]][coord[1] + dc].type === 'wall') {
          continue;
        }
      }
      result.push([nr, nc]);
    }
  }
  return result;
}
