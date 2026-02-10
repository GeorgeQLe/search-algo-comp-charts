import { useCallback, useRef, useState } from 'react';
import type { Coord } from '../types/grid.ts';
import { useMazeStore } from '../stores/maze-store.ts';
import { useComparisonStore } from '../stores/comparison-store.ts';

type DragMode = 'none' | 'wall-add' | 'wall-remove' | 'start' | 'end';

export function useGridInteraction(
  coordFromPixel: (clientX: number, clientY: number) => Coord | null,
) {
  const { grid, setCell, setStart, setEnd } = useMazeStore();
  const isRunning = useComparisonStore((s) => s.isRunning);
  const [dragMode, setDragMode] = useState<DragMode>('none');
  const lastCoordRef = useRef<string | null>(null);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (isRunning) return;
      const coord = coordFromPixel(e.clientX, e.clientY);
      if (!coord) return;

      const cell = grid.cells[coord[0]][coord[1]];
      if (cell.type === 'start') {
        setDragMode('start');
      } else if (cell.type === 'end') {
        setDragMode('end');
      } else if (cell.type === 'wall') {
        setDragMode('wall-remove');
        setCell(coord, 'empty');
      } else {
        setDragMode('wall-add');
        setCell(coord, 'wall');
      }
      lastCoordRef.current = `${coord[0]},${coord[1]}`;
    },
    [coordFromPixel, grid, isRunning, setCell],
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (dragMode === 'none' || isRunning) return;
      const coord = coordFromPixel(e.clientX, e.clientY);
      if (!coord) return;

      const key = `${coord[0]},${coord[1]}`;
      if (key === lastCoordRef.current) return;
      lastCoordRef.current = key;

      const cell = grid.cells[coord[0]][coord[1]];

      switch (dragMode) {
        case 'wall-add':
          if (cell.type === 'start' || cell.type === 'end') return;
          setCell(coord, 'wall');
          break;
        case 'wall-remove':
          if (cell.type === 'wall') setCell(coord, 'empty');
          break;
        case 'start':
          if (cell.type !== 'end' && cell.type !== 'wall') setStart(coord);
          break;
        case 'end':
          if (cell.type !== 'start' && cell.type !== 'wall') setEnd(coord);
          break;
      }
    },
    [dragMode, coordFromPixel, grid, isRunning, setCell, setStart, setEnd],
  );

  const handleMouseUp = useCallback(() => {
    setDragMode('none');
    lastCoordRef.current = null;
  }, []);

  return { handleMouseDown, handleMouseMove, handleMouseUp };
}
