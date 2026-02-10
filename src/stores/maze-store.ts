import { create } from 'zustand';
import type { Coord, CellType, GridState } from '../types/grid.ts';
import { createEmptyGrid } from '../types/grid.ts';

interface MazeStore {
  grid: GridState;
  setGrid: (grid: GridState) => void;
  resetGrid: (rows?: number, cols?: number) => void;
  setCell: (coord: Coord, type: CellType, weight?: number) => void;
  setCells: (updates: { coord: Coord; type: CellType; weight?: number }[]) => void;
  setStart: (coord: Coord) => void;
  setEnd: (coord: Coord) => void;
  toggleWall: (coord: Coord) => void;
  setWeight: (coord: Coord, weight: number) => void;
  clearPath: () => void;
}

const DEFAULT_ROWS = 25;
const DEFAULT_COLS = 45;

export const useMazeStore = create<MazeStore>((set) => ({
  grid: createEmptyGrid(DEFAULT_ROWS, DEFAULT_COLS),

  setGrid: (grid) => set({ grid }),

  resetGrid: (rows = DEFAULT_ROWS, cols = DEFAULT_COLS) =>
    set({ grid: createEmptyGrid(rows, cols) }),

  setCell: (coord, type, weight) =>
    set((state) => {
      const cells = state.grid.cells.map((row) => row.map((cell) => ({ ...cell })));
      cells[coord[0]][coord[1]].type = type;
      if (weight !== undefined) cells[coord[0]][coord[1]].weight = weight;
      return { grid: { ...state.grid, cells } };
    }),

  setCells: (updates) =>
    set((state) => {
      const cells = state.grid.cells.map((row) => row.map((cell) => ({ ...cell })));
      for (const { coord, type, weight } of updates) {
        cells[coord[0]][coord[1]].type = type;
        if (weight !== undefined) cells[coord[0]][coord[1]].weight = weight;
      }
      return { grid: { ...state.grid, cells } };
    }),

  setStart: (coord) =>
    set((state) => {
      const cells = state.grid.cells.map((row) => row.map((cell) => ({ ...cell })));
      const [or, oc] = state.grid.start;
      cells[or][oc].type = 'empty';
      cells[coord[0]][coord[1]].type = 'start';
      return { grid: { ...state.grid, cells, start: coord } };
    }),

  setEnd: (coord) =>
    set((state) => {
      const cells = state.grid.cells.map((row) => row.map((cell) => ({ ...cell })));
      const [or, oc] = state.grid.end;
      cells[or][oc].type = 'empty';
      cells[coord[0]][coord[1]].type = 'end';
      return { grid: { ...state.grid, cells, end: coord } };
    }),

  toggleWall: (coord) =>
    set((state) => {
      const cell = state.grid.cells[coord[0]][coord[1]];
      if (cell.type === 'start' || cell.type === 'end') return state;
      const cells = state.grid.cells.map((row) => row.map((c) => ({ ...c })));
      cells[coord[0]][coord[1]].type = cell.type === 'wall' ? 'empty' : 'wall';
      return { grid: { ...state.grid, cells } };
    }),

  setWeight: (coord, weight) =>
    set((state) => {
      const cell = state.grid.cells[coord[0]][coord[1]];
      if (cell.type === 'start' || cell.type === 'end' || cell.type === 'wall') return state;
      const cells = state.grid.cells.map((row) => row.map((c) => ({ ...c })));
      cells[coord[0]][coord[1]].weight = weight;
      cells[coord[0]][coord[1]].type = weight > 1 ? 'weight' : 'empty';
      return { grid: { ...state.grid, cells } };
    }),

  clearPath: () => set((state) => ({ grid: state.grid })),
}));
