import type { GridState, Cell, Coord } from '../../types/grid.ts';

export function generateRandomWalls(rows: number, cols: number, density = 0.3): GridState {
  const start: Coord = [Math.floor(rows / 4), Math.floor(cols / 4)];
  const end: Coord = [Math.floor((3 * rows) / 4), Math.floor((3 * cols) / 4)];

  const cells: Cell[][] = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => {
      const isStart = r === start[0] && c === start[1];
      const isEnd = r === end[0] && c === end[1];
      const isWall = !isStart && !isEnd && Math.random() < density;
      return {
        row: r,
        col: c,
        type: isStart ? 'start' as const : isEnd ? 'end' as const : isWall ? 'wall' as const : 'empty' as const,
        weight: 1,
      };
    })
  );

  return { rows, cols, cells, start, end };
}
