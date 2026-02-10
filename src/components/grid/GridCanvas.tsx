import { useRef, useEffect, useCallback } from 'react';
import type { GridState } from '../../types/grid.ts';
import type { StepSnapshot } from '../../types/playback.ts';
import { useCanvasRenderer } from '../../hooks/use-canvas-renderer.ts';
import { useGridInteraction } from '../../hooks/use-grid-interaction.ts';

interface GridCanvasProps {
  grid: GridState;
  steps: StepSnapshot[];
  currentStep: number;
  interactive?: boolean;
}

export function GridCanvas({ grid, steps, currentStep, interactive = true }: GridCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const { coordFromPixel } = useCanvasRenderer(canvasRef, grid, steps, currentStep);
  const { handleMouseDown, handleMouseMove, handleMouseUp } = useGridInteraction(coordFromPixel);

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    // Calculate cell size based on container
    const cellW = Math.floor(rect.width / grid.cols);
    const cellH = Math.floor(rect.height / grid.rows);
    const cellSize = Math.min(cellW, cellH);

    canvas.width = cellSize * grid.cols * dpr;
    canvas.height = cellSize * grid.rows * dpr;
    canvas.style.width = `${cellSize * grid.cols}px`;
    canvas.style.height = `${cellSize * grid.rows}px`;

    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);

    // Reset internal dimensions for renderer calculations (unscaled)
    canvas.width = cellSize * grid.cols;
    canvas.height = cellSize * grid.rows;
  }, [grid.cols, grid.rows]);

  useEffect(() => {
    resizeCanvas();
    const observer = new ResizeObserver(resizeCanvas);
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [resizeCanvas]);

  return (
    <div
      ref={containerRef}
      className="relative flex items-center justify-center w-full h-full overflow-hidden bg-empty"
    >
      <canvas
        ref={canvasRef}
        className="block"
        onMouseDown={interactive ? handleMouseDown : undefined}
        onMouseMove={interactive ? handleMouseMove : undefined}
        onMouseUp={interactive ? handleMouseUp : undefined}
        onMouseLeave={interactive ? handleMouseUp : undefined}
        style={{ cursor: interactive ? 'crosshair' : 'default' }}
      />
    </div>
  );
}
