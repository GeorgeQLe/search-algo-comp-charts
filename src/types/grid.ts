export type Coord = [row: number, col: number];

export type CellType = 'empty' | 'wall' | 'start' | 'end' | 'weight';

export interface Cell {
  row: number;
  col: number;
  type: CellType;
  weight: number;
}

export interface GridState {
  rows: number;
  cols: number;
  cells: Cell[][];
  start: Coord;
  end: Coord;
}

export function createEmptyGrid(rows: number, cols: number, start?: Coord, end?: Coord): GridState {
  const s: Coord = start ?? [Math.floor(rows / 4), Math.floor(cols / 4)];
  const e: Coord = end ?? [Math.floor((3 * rows) / 4), Math.floor((3 * cols) / 4)];

  const cells: Cell[][] = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => ({
      row: r,
      col: c,
      type: (r === s[0] && c === s[1]) ? 'start' as const
        : (r === e[0] && c === e[1]) ? 'end' as const
        : 'empty' as const,
      weight: 1,
    }))
  );

  return { rows, cols, cells, start: s, end: e };
}

export function coordKey(coord: Coord): string {
  return `${coord[0]},${coord[1]}`;
}

export function coordFromKey(key: string): Coord {
  const [r, c] = key.split(',').map(Number);
  return [r, c];
}

export function coordEquals(a: Coord, b: Coord): boolean {
  return a[0] === b[0] && a[1] === b[1];
}
