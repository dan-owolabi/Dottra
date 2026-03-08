import { useEffect, useRef } from 'react';
import { useStore } from '../../store';
import { generateGrid, getCellAt, getCellsInRect, type Cell } from '../../core/grid';
import { renderStandard, type SelectionRect } from '../../renderers/standard/CanvasRenderer';
import { RendererIndicator } from './RendererIndicator';

type DragMode = 'add' | 'subtract' | 'toggle';

export function CanvasPanel() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Cell array — never React state
  const cellsRef = useRef<Cell[]>([]);

  // Grid geometry — kept in sync with store
  const offsetXRef = useRef(0);
  const offsetYRef = useRef(0);

  // rAF handle
  const rafRef = useRef(0);

  // Interaction state — all refs, never React state
  const isDraggingRef = useRef(false);
  const hasDraggedRef = useRef(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const dragModeRef = useRef<DragMode>('toggle');
  const pendingCellsRef = useRef<Record<string, boolean>>({});
  const selectionRectRef = useRef<SelectionRect | null>(null);

  // ── Resize canvas to fill container ──────────────────────────────────────
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const resize = () => {
      const { width, height } = container.getBoundingClientRect();
      canvas.width = Math.floor(width);
      canvas.height = Math.floor(height);
      const { rows, cols, cellSize } = useStore.getState();
      offsetXRef.current = Math.floor((canvas.width - cols * cellSize) / 2);
      offsetYRef.current = Math.floor((canvas.height - rows * cellSize) / 2);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();
    return () => observer.disconnect();
  }, []);

  // ── Regenerate cells when grid dimensions change ──────────────────────────
  useEffect(() => {
    function regenerate(rows: number, cols: number, cellSize: number) {
      cellsRef.current = generateGrid(rows, cols, cellSize);
      const canvas = canvasRef.current;
      if (canvas) {
        offsetXRef.current = Math.floor((canvas.width - cols * cellSize) / 2);
        offsetYRef.current = Math.floor((canvas.height - rows * cellSize) / 2);
      }
    }

    // Run immediately on mount
    const init = useStore.getState();
    regenerate(init.rows, init.cols, init.cellSize);

    let prevKey = `${init.rows}x${init.cols}x${init.cellSize}`;

    return useStore.subscribe((state) => {
      const key = `${state.rows}x${state.cols}x${state.cellSize}`;
      if (key !== prevKey) {
        prevKey = key;
        regenerate(state.rows, state.cols, state.cellSize);
      }
    });
  }, []);

  // ── rAF render loop ───────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loop = () => {
      const { activeCells, cellSize } = useStore.getState();
      renderStandard(
        ctx,
        cellsRef.current,
        activeCells,
        pendingCellsRef.current,
        cellSize,
        offsetXRef.current,
        offsetYRef.current,
        selectionRectRef.current,
      );
      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  // ── Pointer helpers ───────────────────────────────────────────────────────
  function getCanvasPos(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function updatePending(x2: number, y2: number) {
    const { rows, cols, cellSize } = useStore.getState();
    const ids = getCellsInRect(
      dragStartRef.current.x, dragStartRef.current.y,
      x2, y2,
      offsetXRef.current, offsetYRef.current,
      cellSize, rows, cols,
    );
    const map: Record<string, boolean> = {};
    for (const id of ids) map[id] = true;
    pendingCellsRef.current = map;
  }

  // ── Pointer events ────────────────────────────────────────────────────────
  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    canvasRef.current?.setPointerCapture(e.pointerId);
    const pos = getCanvasPos(e);
    isDraggingRef.current = true;
    hasDraggedRef.current = false;
    dragStartRef.current = pos;
    pendingCellsRef.current = {};
    selectionRectRef.current = null;

    if (e.shiftKey) dragModeRef.current = 'add';
    else if (e.altKey) dragModeRef.current = 'subtract';
    else dragModeRef.current = 'toggle';
  }

  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!isDraggingRef.current) return;
    const pos = getCanvasPos(e);
    const dx = pos.x - dragStartRef.current.x;
    const dy = pos.y - dragStartRef.current.y;

    if (!hasDraggedRef.current && (Math.abs(dx) > 3 || Math.abs(dy) > 3)) {
      hasDraggedRef.current = true;
    }

    if (hasDraggedRef.current) {
      selectionRectRef.current = {
        x1: dragStartRef.current.x, y1: dragStartRef.current.y,
        x2: pos.x, y2: pos.y,
      };
      updatePending(pos.x, pos.y);
    }
  }

  function onPointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    selectionRectRef.current = null;

    const store = useStore.getState();
    const mode = dragModeRef.current;

    if (!hasDraggedRef.current) {
      // Click — toggle single cell
      const pos = getCanvasPos(e);
      const { rows, cols, cellSize } = store;
      const id = getCellAt(pos.x, pos.y, offsetXRef.current, offsetYRef.current, cellSize, rows, cols);
      if (id !== null) store.toggleCell(id);
    } else {
      // Drag — commit pending selection
      const ids = Object.keys(pendingCellsRef.current);
      if (mode === 'add') store.activateCells(ids);
      else if (mode === 'subtract') store.deactivateCells(ids);
      else store.activateCells(ids);
    }

    pendingCellsRef.current = {};
    hasDraggedRef.current = false;
  }

  function onPointerCancel() {
    isDraggingRef.current = false;
    hasDraggedRef.current = false;
    pendingCellsRef.current = {};
    selectionRectRef.current = null;
  }

  return (
    <div ref={containerRef} className="relative flex-[65] overflow-hidden bg-[#0a0a0a]">
      <RendererIndicator />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 touch-none cursor-crosshair"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
      />
    </div>
  );
}
