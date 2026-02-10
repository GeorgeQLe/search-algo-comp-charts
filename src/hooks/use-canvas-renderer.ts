import { useCallback, useEffect, useRef } from 'react';
import type { GridState, Coord } from '../types/grid.ts';
import type { StepSnapshot } from '../types/playback.ts';
import type { StepType } from '../types/algorithm.ts';

const FALLBACK_COLORS: Record<string, string> = {
  empty: '#111827',
  wall: '#374151',
  start: '#22C55E',
  end: '#EF4444',
  weight: '#8B5CF6',
  visit: '#3B82F6',
  'visit-reverse': '#818CF8',
  frontier: '#06B6D4',
  path: '#F59E0B',
  jump: '#F59E0B',
  relax: '#3B82F6',
  sample: '#F472B6',
};

const FALLBACK_GRID_LINE_COLOR = '#1F2937';

// CSS variable name → COLORS key mapping
const CSS_VAR_MAP: Record<string, string> = {
  '--color-empty': 'empty',
  '--color-wall': 'wall',
  '--color-cell-start': 'start',
  '--color-cell-end': 'end',
  '--color-weighted': 'weight',
  '--color-visited': 'visit',
  '--color-frontier': 'frontier',
  '--color-path': 'path',
  '--color-surface': 'gridLine',
};

let resolvedColors: Record<string, string> | null = null;
let resolvedGridLineColor: string | null = null;

function getColors(): Record<string, string> {
  if (resolvedColors) return resolvedColors;
  try {
    const style = getComputedStyle(document.documentElement);
    const colors = { ...FALLBACK_COLORS };
    for (const [cssVar, colorKey] of Object.entries(CSS_VAR_MAP)) {
      const value = style.getPropertyValue(cssVar).trim();
      if (value && colorKey !== 'gridLine') {
        colors[colorKey] = value;
      }
    }
    // relax shares color with visit, jump shares with path
    colors.relax = colors.visit;
    colors.jump = colors.path;
    resolvedGridLineColor = style.getPropertyValue('--color-surface').trim() || FALLBACK_GRID_LINE_COLOR;
    resolvedColors = colors;
    return colors;
  } catch {
    resolvedColors = FALLBACK_COLORS;
    resolvedGridLineColor = FALLBACK_GRID_LINE_COLOR;
    return FALLBACK_COLORS;
  }
}

function getGridLineColor(): string {
  if (resolvedGridLineColor) return resolvedGridLineColor;
  getColors(); // populates resolvedGridLineColor
  return resolvedGridLineColor ?? FALLBACK_GRID_LINE_COLOR;
}

export function useCanvasRenderer(
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  grid: GridState,
  steps: StepSnapshot[],
  currentStep: number,
) {
  const cellSizeRef = useRef(0);
  const overlayRef = useRef(new Map<string, StepType>());
  const lastRenderedStepRef = useRef(-1);
  const lastStepsRef = useRef<StepSnapshot[]>(steps);

  const getCellSize = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return 0;
    const cellW = Math.floor(canvas.width / grid.cols);
    const cellH = Math.floor(canvas.height / grid.rows);
    return Math.min(cellW, cellH);
  }, [canvasRef, grid.cols, grid.rows]);

  const drawCell = useCallback(
    (ctx: CanvasRenderingContext2D, row: number, col: number, color: string, cellSize: number) => {
      const x = col * cellSize;
      const y = row * cellSize;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, cellSize, cellSize);

      // Grid lines
      ctx.strokeStyle = getGridLineColor();
      ctx.lineWidth = 0.5;
      ctx.strokeRect(x, y, cellSize, cellSize);
    },
    [],
  );

  const drawSpecialCell = useCallback(
    (ctx: CanvasRenderingContext2D, row: number, col: number, type: 'start' | 'end', cellSize: number) => {
      const x = col * cellSize;
      const y = row * cellSize;
      const cx = x + cellSize / 2;
      const cy = y + cellSize / 2;
      const r = cellSize * 0.35;

      ctx.fillStyle = getColors()[type];
      ctx.beginPath();
      if (type === 'start') {
        // Circle for start
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Flag/diamond for end
        ctx.moveTo(cx, cy - r);
        ctx.lineTo(cx + r, cy);
        ctx.lineTo(cx, cy + r);
        ctx.lineTo(cx - r, cy);
        ctx.closePath();
        ctx.fill();
      }
    },
    [],
  );

  const drawWeightNumber = useCallback(
    (ctx: CanvasRenderingContext2D, row: number, col: number, weight: number, cellSize: number) => {
      const x = col * cellSize + cellSize / 2;
      const y = row * cellSize + cellSize / 2;
      ctx.fillStyle = '#E5E7EB';
      ctx.font = `${Math.max(8, cellSize * 0.4)}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(weight), x, y);
    },
    [],
  );

  // Full redraw
  const drawFullGrid = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cellSize = getCellSize();
    cellSizeRef.current = cellSize;

    const COLORS = getColors();

    // Clear
    ctx.fillStyle = COLORS.empty;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Build overlay from steps up to currentStep
    // If steps array changed (new algorithm run), do a full rebuild
    if (lastStepsRef.current !== steps) {
      overlayRef.current.clear();
      lastRenderedStepRef.current = -1;
      lastStepsRef.current = steps;
    }

    const lastRendered = lastRenderedStepRef.current;
    if (currentStep > lastRendered) {
      // Forward playback: only process new steps (O(1) amortized)
      for (let i = Math.max(0, lastRendered); i < currentStep && i < steps.length; i++) {
        const s = steps[i].step;
        const key = `${s.coord[0]},${s.coord[1]}`;
        overlayRef.current.set(key, s.type);
      }
    } else if (currentStep < lastRendered) {
      // Backward step or reset: full rebuild
      overlayRef.current.clear();
      for (let i = 0; i < currentStep && i < steps.length; i++) {
        const s = steps[i].step;
        const key = `${s.coord[0]},${s.coord[1]}`;
        overlayRef.current.set(key, s.type);
      }
    }
    lastRenderedStepRef.current = currentStep;

    // Draw cells
    for (let r = 0; r < grid.rows; r++) {
      for (let c = 0; c < grid.cols; c++) {
        const cell = grid.cells[r][c];
        const key = `${r},${c}`;
        const overlayType = overlayRef.current.get(key);

        if (cell.type === 'wall') {
          drawCell(ctx, r, c, COLORS.wall, cellSize);
        } else if (overlayType) {
          drawCell(ctx, r, c, COLORS[overlayType], cellSize);
        } else if (cell.type === 'weight') {
          drawCell(ctx, r, c, COLORS.weight, cellSize);
          drawWeightNumber(ctx, r, c, cell.weight, cellSize);
        } else {
          drawCell(ctx, r, c, COLORS[cell.type] || COLORS.empty, cellSize);
        }
      }
    }

    // Draw start and end on top
    drawSpecialCell(ctx, grid.start[0], grid.start[1], 'start', cellSize);
    drawSpecialCell(ctx, grid.end[0], grid.end[1], 'end', cellSize);
  }, [canvasRef, getCellSize, grid, steps, currentStep, drawCell, drawSpecialCell, drawWeightNumber]);

  // Redraw on state changes
  useEffect(() => {
    drawFullGrid();
  }, [drawFullGrid]);

  const coordFromPixel = useCallback(
    (clientX: number, clientY: number): Coord | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      const x = (clientX - rect.left) * scaleX;
      const y = (clientY - rect.top) * scaleY;
      const cellSize = cellSizeRef.current;
      if (cellSize === 0) return null;
      const col = Math.floor(x / cellSize);
      const row = Math.floor(y / cellSize);
      if (row < 0 || row >= grid.rows || col < 0 || col >= grid.cols) return null;
      return [row, col];
    },
    [canvasRef, grid.rows, grid.cols],
  );

  return { drawFullGrid, coordFromPixel, getCellSize };
}
