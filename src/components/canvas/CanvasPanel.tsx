import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useStore } from '../../store';
import { generateGrid, getCellAt, getCellsInRect, type Cell } from '../../core/grid';
import { computeField, computeNoise } from '../../core/field';
import { computeDelays, applyEasing } from '../../core/motion';
import { buildCanvasFilter } from '../../core/color';
import {
  computeGeometryArrays,
  evaluateFormulaIntoArray,
  benchmarkFormulaMs,
  isTimeDependentFormula,
  compileFormula,
  type FormulaFn,
} from '../../core/formula';
import { renderStandard, type SelectionRect, type EmptyCellStyle } from '../../renderers/standard/CanvasRenderer';
import { renderBlobLayer } from '../../renderers/standard/blob';
import { PixiRenderer, type PixiFrameState } from '../../renderers/performance/PixiRenderer';
import { computeLassoSelection, type Point } from './lasso';
import { parseEdge } from '../../store/slices/network';
import { RendererIndicator } from './RendererIndicator';
import { ViewportControls } from './ViewportControls';

const TWO_PI = Math.PI * 2;

type DragMode = 'add' | 'subtract' | 'toggle';

interface Viewport { scale: number; offsetX: number; offsetY: number; }

/** Viewport controls handed to a custom toolbar (v2) */
export interface CanvasViewportControls {
  scale: number;
  zoomTo: (scale: number) => void;
  fit: () => void;
  reset: () => void;
}

interface CanvasPanelProps {
  /**
   * v1: dark backdrop, renderer badge, zoom controls, outlined empty cells.
   * v2: bare canvas, empty cells shown as small dots.
   */
  variant?: 'v1' | 'v2';
  /** Rendered bottom-centre over the canvas (v2's floating toolbar) */
  toolbar?: (vp: CanvasViewportControls) => ReactNode;
  /** View only (v2's share preview): no cell editing, origin or connection clicks */
  readOnly?: boolean;
  /**
   * px at the bottom covered by something over the canvas (v2's sheet on phones). Fit centres the
   * grid in the part above it, and re-fits when it changes.
   */
  fitInsetBottom?: number;
}

// Shortcuts must not swallow keys typed into form fields (e.g. Space in a preset name)
function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  return !!el && (el.isContentEditable || el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT');
}

export function CanvasPanel({ variant = 'v1', toolbar, readOnly = false, fitInsetBottom = 0 }: CanvasPanelProps = {}) {
  const chrome = variant === 'v1';
  // Constant per mount; read inside the rAF loop
  const emptyCellStyleRef = useRef<EmptyCellStyle>(chrome ? 'outline' : 'dot');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Cell array — never React state
  const cellsRef = useRef<Cell[]>([]);

  // Precomputed field values — updated on field/grid config change, read in rAF
  const fieldValuesRef = useRef<Float32Array>(new Float32Array(0));

  // Frozen random values per cell — regenerated only on grid change
  const randomValuesRef = useRef<Float32Array>(new Float32Array(0));

  // Precomputed per-cell delays — updated on field/jitter/delayStep change
  const delayValuesRef = useRef<Float32Array>(new Float32Array(0));

  // Precomputed per-cell noise values — regenerated on grid change
  const noiseValuesRef = useRef<Float32Array>(new Float32Array(0));

  // Blob rendering — offscreen canvas (screen-space) + per-cell opacity buffer
  const blobCanvasRef     = useRef<HTMLCanvasElement | null>(null);
  const blobCtxRef        = useRef<CanvasRenderingContext2D | null>(null);
  const blobOpacitiesRef  = useRef<Float32Array>(new Float32Array(0));

  // Text overlay drag
  const isDraggingOverlayRef = useRef(false);

  // Lasso path (grid-space) and drawing flag
  const lassoPathRef = useRef<Point[]>([]);
  const isLassoDrawingRef = useRef(false);

  // Connection rendering data — rebuilt when connections change
  const connectionPairsRef       = useRef<Array<[Cell, Cell]>>([]);
  const cellConnectionAnglesRef  = useRef<Record<string, number>>({});
  const cellsByIdRef             = useRef<Record<string, Cell>>({});

  // Merge-mode data — rebuilt when connections change
  const mergeGroupsRef     = useRef<string[][]>([]);           // per-component cell ID arrays
  const mergedCellIdsRef   = useRef<ReadonlySet<string>>(new Set<string>());
  const cellIdToIndexRef   = useRef<Record<string, number>>({}); // cell ID → cells[] index

  // Current mouse screen position — for connect-mode rubber-band line
  const mouseScreenRef = useRef({ x: 0, y: 0 });

  // Animation clock
  const elapsedRef  = useRef(0);
  const lastTimeRef = useRef(0);

  // Viewport — ref only (read in rAF every frame), never React state or Zustand
  const viewportRef  = useRef<Viewport>({ scale: 1, offsetX: 0, offsetY: 0 });
  // Smoothed viewport — rAF lerps this toward viewportRef (zoom deceleration)
  const smoothVpRef  = useRef<Viewport>({ scale: 1, offsetX: 0, offsetY: 0 });

  // Canvas backing store is sized in device pixels so it stays sharp on HiDPI screens.
  // Layout, viewport and hit-testing all stay in CSS pixels; drawing scales by dprRef.
  const dprRef     = useRef(1);
  const cssSizeRef = useRef({ width: 0, height: 0 });

  // Grid centering offsets — kept in sync with store
  const offsetXRef = useRef(0);
  const offsetYRef = useRef(0);

  // rAF handle
  const rafRef = useRef(0);

  // Performance stats — updated outside rAF, read by perf overlay
  const fieldComputeMsRef = useRef(0);
  const perfStatsRef = useRef({ fps: 0, frameCount: 0, lastFpsTime: 0, visibleCells: 0 });

  // Drag-select state — all refs
  const isDraggingRef    = useRef(false);
  const hasDraggedRef    = useRef(false);
  const dragStartRef     = useRef({ x: 0, y: 0 });
  const dragModeRef      = useRef<DragMode>('toggle');
  const pendingCellsRef  = useRef<Record<string, boolean>>({});
  const selectionRectRef = useRef<SelectionRect | null>(null);

  // Pan state — refs for pan logic, React state for cursor only
  const isSpaceHeldRef    = useRef(false);
  const isPanningRef      = useRef(false);
  const panStartScreenRef = useRef({ x: 0, y: 0 });
  const panStartVpRef     = useRef({ offsetX: 0, offsetY: 0 });

  // React state — UI display only (cursor + zoom label + perf overlay)
  const [spaceHeld, setSpaceHeld] = useState(false);
  const [isPanning, setIsPanning] = useState(false); // for grabbing cursor
  const [displayScale, setDisplayScale] = useState(1);
  const [isHoveringOverlay, setIsHoveringOverlay] = useState(false);
  const [showPerfOverlay, setShowPerfOverlay] = useState(false);
  const [perfDisplay, setPerfDisplay] = useState({ fps: 0, cells: 0, renderer: 'standard', fieldMs: 0, visible: 0, groups: 0 });

  // PixiJS renderer — only created when Performance mode is active
  const pixiHostRef     = useRef<HTMLDivElement>(null);
  const pixiRendererRef = useRef<PixiRenderer | null>(null);

  // Formula geometry — precomputed d/a arrays, keyed to grid + origin
  const geometryRef = useRef<{ dValues: Float32Array; aValues: Float32Array }>({
    dValues: new Float32Array(0),
    aValues: new Float32Array(0),
  });

  // Pre-allocated formula output arrays (filled per formula change or per rAF for t-dep)
  const formulaScaleRef    = useRef<Float32Array | null>(null);
  const formulaOpacityRef  = useRef<Float32Array | null>(null);
  const formulaRotationRef = useRef<Float32Array | null>(null);
  const formulaDelayRef    = useRef<Float32Array | null>(null);

  // Compiled formula functions — null means disabled/invalid/empty
  const compiledScaleRef    = useRef<FormulaFn | null>(null);
  const compiledOpacityRef  = useRef<FormulaFn | null>(null);
  const compiledRotationRef = useRef<FormulaFn | null>(null);
  const compiledDelayRef    = useRef<FormulaFn | null>(null);

  // Time-dependency flags — avoid string parsing every rAF frame
  const scaleTDepRef    = useRef(false);
  const opacityTDepRef  = useRef(false);
  const rotationTDepRef = useRef(false);
  const delayTDepRef    = useRef(false);

  // React selectors — for cursor / mode UI
  const rendererMode        = useStore((s) => s.rendererMode);
  const isSettingOrigin     = useStore((s) => s.setOriginMode);
  const movingAttractorId   = useStore((s) => s.movingAttractorId);
  const toolMode            = useStore((s) => s.toolMode);
  const connectMode         = useStore((s) => s.connectMode);
  const pendingConnectCell  = useStore((s) => s.pendingConnectCell);

  // ── Coord mapping ─────────────────────────────────────────────────────────
  function toGrid(sx: number, sy: number): { x: number; y: number } {
    const vp = viewportRef.current;
    return { x: (sx - vp.offsetX) / vp.scale, y: (sy - vp.offsetY) / vp.scale };
  }

  // ── Grid centering offsets ─────────────────────────────────────────────────
  // Must be called on resize, grid dimension/size change, and gap change.
  function recomputeOffsets() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { rows, cols, cellSize, colGap, rowGap } = useStore.getState();
    const gridW = cols * cellSize + Math.max(0, cols - 1) * colGap;
    const gridH = rows * cellSize + Math.max(0, rows - 1) * rowGap;
    offsetXRef.current = Math.floor((cssSizeRef.current.width - gridW) / 2);
    offsetYRef.current = Math.floor((cssSizeRef.current.height - gridH) / 2);
  }

  // ── Zoom helper (pivot in screen space) ───────────────────────────────────
  function applyZoom(newScale: number, pivotX: number, pivotY: number) {
    const vp = viewportRef.current;
    const clamped = Math.max(0.1, Math.min(10, newScale));
    vp.offsetX = pivotX - (pivotX - vp.offsetX) * (clamped / vp.scale);
    vp.offsetY = pivotY - (pivotY - vp.offsetY) * (clamped / vp.scale);
    vp.scale = clamped;
    setDisplayScale(clamped);
  }

  // ── Reset and Fit ─────────────────────────────────────────────────────────
  function handleReset() {
    const vp = viewportRef.current;
    vp.scale = 1; vp.offsetX = 0; vp.offsetY = 0;
    setDisplayScale(1);
  }

  function handleFit() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { rows, cols, cellSize, colGap, rowGap } = useStore.getState();
    const padding = 40;
    const gridW = cols * cellSize + Math.max(0, cols - 1) * colGap;
    const gridH = rows * cellSize + Math.max(0, rows - 1) * rowGap;
    const { width: viewW, height: cssH } = cssSizeRef.current;
    // Fit into what's visible: above anything covering the bottom (never less than a fifth)
    const viewH = Math.max(cssH * 0.2, cssH - fitInsetRef.current);
    const fitScale = Math.max(0.1, Math.min(10, Math.min(
      (viewW - padding * 2) / gridW,
      (viewH - padding * 2) / gridH,
    )));
    const vp = viewportRef.current;
    vp.scale   = fitScale;
    vp.offsetX = viewW / 2 - (offsetXRef.current + gridW / 2) * fitScale;
    vp.offsetY = viewH / 2 - (offsetYRef.current + gridH / 2) * fitScale;
    setDisplayScale(fitScale);
  }

  // The covered strip changed (the phone sheet opened or closed): fit into what's left
  const fitInsetRef = useRef(fitInsetBottom);
  useEffect(() => {
    if (fitInsetRef.current === fitInsetBottom) return;
    fitInsetRef.current = fitInsetBottom;
    handleFit();
  }, [fitInsetBottom]);

  // ── Field helpers ─────────────────────────────────────────────────────────
  function recomputeField() {
    const s = useStore.getState();
    const t0 = performance.now();
    fieldValuesRef.current = computeField(cellsRef.current, {
      fieldType: s.fieldType,
      origin: s.origin,
      modifiers: s.modifiers,
      flowNoise: s.flowNoiseConfig,
      noiseConfig: s.noiseConfig,
      attractors: s.attractors,
    });
    fieldComputeMsRef.current = performance.now() - t0;
    s.setFieldComputeSlow(fieldComputeMsRef.current > 50);
  }

  function recomputeDelays() {
    const s = useStore.getState();
    delayValuesRef.current = computeDelays(
      fieldValuesRef.current,
      randomValuesRef.current,
      s.delayStep,
      s.jitter,
    );
  }

  function recomputeNoise() {
    noiseValuesRef.current = computeNoise(cellsRef.current);
  }

  // ── Connection data rebuild ─────────────────────────────────────────────────
  function rebuildConnectionData() {
    const { connections } = useStore.getState();
    const byId = cellsByIdRef.current;
    const pairs: Array<[Cell, Cell]> = [];
    const neighborAngles: Record<string, number[]> = {};

    for (let i = 0; i < connections.length; i++) {
      const edge = connections[i]!;
      const [idA, idB] = parseEdge(edge);
      const cellA = byId[idA];
      const cellB = byId[idB];
      if (!cellA || !cellB) continue;
      pairs.push([cellA, cellB]);
      const dx = cellB.col - cellA.col;
      const dy = cellB.row - cellA.row;
      const angle = Math.atan2(dy, dx) * (180 / Math.PI);
      if (!neighborAngles[idA]) neighborAngles[idA] = [];
      if (!neighborAngles[idB]) neighborAngles[idB] = [];
      neighborAngles[idA]!.push(angle);
      neighborAngles[idB]!.push(angle + 180);
    }

    connectionPairsRef.current = pairs;
    const angles: Record<string, number> = {};
    for (const [id, angs] of Object.entries(neighborAngles)) {
      if (angs.length === 1) angles[id] = angs[0]!;
    }
    cellConnectionAnglesRef.current = angles;
  }

  // ── Merge-mode group rebuild (union-find) ─────────────────────────────────
  function rebuildMergeGroups() {
    const { connections } = useStore.getState();
    const parent = new Map<string, string>();
    const find = (id: string): string => {
      if (!parent.has(id)) parent.set(id, id);
      if (parent.get(id) !== id) parent.set(id, find(parent.get(id)!));
      return parent.get(id)!;
    };
    const union = (a: string, b: string) => { parent.set(find(a), find(b)); };
    for (let i = 0; i < connections.length; i++) {
      const [a, b] = parseEdge(connections[i]!);
      union(a, b);
    }
    const groupMap = new Map<string, Set<string>>();
    for (let i = 0; i < connections.length; i++) {
      const [a, b] = parseEdge(connections[i]!);
      for (const id of [a, b]) {
        const root = find(id);
        if (!groupMap.has(root)) groupMap.set(root, new Set());
        groupMap.get(root)!.add(id);
      }
    }
    mergeGroupsRef.current   = [...groupMap.values()].map((s) => [...s]);
    mergedCellIdsRef.current = new Set<string>(mergeGroupsRef.current.flat());
  }

  // ── Formula helpers ───────────────────────────────────────────────────────

  function recomputeGeometry() {
    const s = useStore.getState();
    geometryRef.current = computeGeometryArrays(cellsRef.current, s.origin, s.rows, s.cols);
  }

  // Re-evaluate static (non-t-dependent) formulas with current geometry.
  // Called after origin/field changes — avoids re-benchmarking.
  function reevaluateStaticFormulas() {
    const s = useStore.getState();
    if (!s.formulaMode) return;
    const n = cellsRef.current.length;
    const { dValues, aValues } = geometryRef.current;

    function evalOne(
      compiledRef: { current: FormulaFn | null },
      arrayRef: { current: Float32Array | null },
      tDepRef: { current: boolean },
      isRotation: boolean,
    ) {
      if (!compiledRef.current || tDepRef.current) return;
      if (!arrayRef.current || arrayRef.current.length !== n) {
        arrayRef.current = new Float32Array(n);
      }
      evaluateFormulaIntoArray(
        compiledRef.current, cellsRef.current, dValues, aValues, s.rows, s.cols, 0, arrayRef.current, isRotation,
      );
    }

    evalOne(compiledScaleRef,    formulaScaleRef,    scaleTDepRef,    false);
    evalOne(compiledOpacityRef,  formulaOpacityRef,  opacityTDepRef,  false);
    evalOne(compiledRotationRef, formulaRotationRef, rotationTDepRef, true);
    evalOne(compiledDelayRef,    formulaDelayRef,    delayTDepRef,    false);
  }

  // Compile all formula strings, benchmark, evaluate static ones.
  // Called on formula string changes and grid regeneration.
  function recompileFormulas() {
    const s = useStore.getState();
    if (!s.formulaMode) {
      compiledScaleRef.current    = null;
      compiledOpacityRef.current  = null;
      compiledRotationRef.current = null;
      compiledDelayRef.current    = null;
      s.setSlowFormulaWarning(null);
      return;
    }

    const n = cellsRef.current.length;
    const { dValues, aValues } = geometryRef.current;
    let hasWarning = false;

    function processOne(
      formula: string,
      compiledRef: { current: FormulaFn | null },
      arrayRef: { current: Float32Array | null },
      tDepRef: { current: boolean },
      isRotation: boolean,
      label: string,
    ) {
      if (!formula.trim()) {
        compiledRef.current = null;
        arrayRef.current = null;
        tDepRef.current = false;
        return;
      }
      const compiled = compileFormula(formula);
      if (!compiled) {
        compiledRef.current = null;
        arrayRef.current = null;
        tDepRef.current = false;
        return;
      }
      // Benchmark before committing — disable if too slow
      const ms = benchmarkFormulaMs(compiled, cellsRef.current, dValues, aValues, s.rows, s.cols);
      if (ms > 16) {
        compiledRef.current = null;
        arrayRef.current = null;
        tDepRef.current = false;
        hasWarning = true;
        s.setSlowFormulaWarning(`${label} formula too slow — simplified or disabled`);
        return;
      }
      compiledRef.current = compiled;
      tDepRef.current = isTimeDependentFormula(formula);
      if (!arrayRef.current || arrayRef.current.length !== n) {
        arrayRef.current = new Float32Array(n);
      }
      if (!tDepRef.current && arrayRef.current) {
        evaluateFormulaIntoArray(
          compiled, cellsRef.current, dValues, aValues, s.rows, s.cols, 0, arrayRef.current, isRotation,
        );
      }
    }

    processOne(s.scaleFormula,    compiledScaleRef,    formulaScaleRef,    scaleTDepRef,    false, 'Scale');
    processOne(s.opacityFormula,  compiledOpacityRef,  formulaOpacityRef,  opacityTDepRef,  false, 'Opacity');
    processOne(s.rotationFormula, compiledRotationRef, formulaRotationRef, rotationTDepRef, true,  'Rotation');
    processOne(s.delayFormula,    compiledDelayRef,    formulaDelayRef,    delayTDepRef,    false, 'Delay');

    if (!hasWarning) s.setSlowFormulaWarning(null);
  }

  // ── Resize ────────────────────────────────────────────────────────────────
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    // Create the blob offscreen canvas once on mount
    if (!blobCanvasRef.current) {
      const bc = document.createElement('canvas');
      blobCanvasRef.current = bc;
      blobCtxRef.current    = bc.getContext('2d');
    }

    const resize = () => {
      const { width, height } = container.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      dprRef.current = dpr;
      cssSizeRef.current.width  = Math.floor(width);
      cssSizeRef.current.height = Math.floor(height);
      canvas.width  = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      // Keep blob canvas in sync with main canvas pixel dimensions
      if (blobCanvasRef.current) {
        blobCanvasRef.current.width  = canvas.width;
        blobCanvasRef.current.height = canvas.height;
      }
      recomputeOffsets();
      // PixiJS applies devicePixelRatio itself, so it takes CSS size
      pixiRendererRef.current?.resize(cssSizeRef.current.width, cssSizeRef.current.height);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();
    return () => observer.disconnect();
  }, []);

  // ── Spacebar listeners ────────────────────────────────────────────────────
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        isSpaceHeldRef.current = true;
        setSpaceHeld(true);
      }
      if (e.code === 'KeyP' && e.shiftKey) {
        e.preventDefault();
        setShowPerfOverlay((v) => !v);
      }
      if (e.code === 'Escape') {
        if (isLassoDrawingRef.current) {
          isLassoDrawingRef.current = false;
          lassoPathRef.current = [];
        }
        const s = useStore.getState();
        if (s.pendingConnectCell !== null) s.setPendingConnectCell(null);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        isSpaceHeldRef.current = false;
        setSpaceHeld(false);
        if (isPanningRef.current) {
          isPanningRef.current = false;
          setIsPanning(false);
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // ── Wheel: zoom (ctrlKey) or pan (no ctrlKey) — passive:false ─────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      const vp = viewportRef.current;

      if (e.ctrlKey) {
        // Zoom — trackpad pinch (ctrlKey=true, pixel deltas) or mouse ctrl+wheel
        const factor = e.deltaMode === 0
          ? Math.exp(-e.deltaY * 0.003)    // trackpad pinch: smooth exponential
          : e.deltaY < 0 ? 1.1 : 1 / 1.1; // mouse ctrl+scroll: fixed step
        applyZoom(vp.scale * factor, mouseX, mouseY);
      } else {
        // Pan — trackpad two-finger scroll or plain mouse scroll
        vp.offsetX -= e.deltaX;
        vp.offsetY -= e.deltaY;
        smoothVpRef.current.offsetX = vp.offsetX;
        smoothVpRef.current.offsetY = vp.offsetY;
      }
    };

    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, []);

  // ── Gap change → recompute centering offsets ──────────────────────────────
  useEffect(() => {
    const init = useStore.getState();
    let prevKey = `${init.colGap}|${init.rowGap}`;
    return useStore.subscribe((state) => {
      const key = `${state.colGap}|${state.rowGap}`;
      if (key !== prevKey) { prevKey = key; recomputeOffsets(); }
    });
  }, []);

  // ── Template load → reset viewport to fit ─────────────────────────────────
  useEffect(() => {
    let prevCount = useStore.getState().viewportResetCount;
    return useStore.subscribe((state) => {
      if (state.viewportResetCount !== prevCount) {
        prevCount = state.viewportResetCount;
        // Defer until regenerate() has run for the new grid dimensions
        setTimeout(() => handleFit(), 50);
      }
    });
  }, []);

  // ── Grid regeneration ─────────────────────────────────────────────────────
  useEffect(() => {
    function regenerate(rows: number, cols: number, cellSize: number) {
      cellsRef.current = generateGrid(rows, cols, cellSize);
      recomputeOffsets();
      const n = cellsRef.current.length;
      const rand = new Float32Array(n);
      for (let i = 0; i < n; i++) rand[i] = Math.random();
      randomValuesRef.current = rand;
      recomputeField();
      recomputeDelays();
      recomputeNoise();
      recomputeGeometry();
      recompileFormulas();
      blobOpacitiesRef.current = new Float32Array(n);
      const byId: Record<string, Cell> = {};
      const idxMap: Record<string, number> = {};
      for (let i = 0; i < cellsRef.current.length; i++) {
        const c = cellsRef.current[i]!;
        byId[c.id] = c;
        idxMap[c.id] = i;
      }
      cellsByIdRef.current   = byId;
      cellIdToIndexRef.current = idxMap;
      rebuildConnectionData();
      rebuildMergeGroups();
    }

    const init = useStore.getState();
    regenerate(init.rows, init.cols, init.cellSize);
    let prevKey = `${init.rows}x${init.cols}x${init.cellSize}`;

    return useStore.subscribe((state) => {
      const key = `${state.rows}x${state.cols}x${state.cellSize}`;
      if (key !== prevKey) { prevKey = key; regenerate(state.rows, state.cols, state.cellSize); }
    });
  }, []);

  // ── Field config subscribe ────────────────────────────────────────────────
  useEffect(() => {
    const init = useStore.getState();
    const m = init.modifiers;
    const fn = init.flowNoiseConfig;
    let prevKey = [
      init.fieldType, init.origin.x, init.origin.y,
      m.invert, m.clampEnabled, m.clampMin, m.clampMax, m.quantize,
      fn.scale, fn.octaves, fn.persistence, fn.lacunarity, fn.seed,
      JSON.stringify(init.attractors),
      JSON.stringify(init.noiseConfig),
    ].join('|');

    return useStore.subscribe((state) => {
      const mod = state.modifiers;
      const fnc = state.flowNoiseConfig;
      const key = [
        state.fieldType, state.origin.x, state.origin.y,
        mod.invert, mod.clampEnabled, mod.clampMin, mod.clampMax, mod.quantize,
        fnc.scale, fnc.octaves, fnc.persistence, fnc.lacunarity, fnc.seed,
        JSON.stringify(state.attractors),
        JSON.stringify(state.noiseConfig),
      ].join('|');
      if (key !== prevKey) {
        prevKey = key;
        recomputeField();
        recomputeDelays();
        recomputeGeometry();
        reevaluateStaticFormulas();
      }
    });
  }, []);

  // ── Motion delay config subscribe ─────────────────────────────────────────
  useEffect(() => {
    const init = useStore.getState();
    let prevKey = `${init.delayStep}|${init.jitter}`;

    return useStore.subscribe((state) => {
      const key = `${state.delayStep}|${state.jitter}`;
      if (key !== prevKey) { prevKey = key; recomputeDelays(); }
    });
  }, []);

  // ── Formula subscribe ─────────────────────────────────────────────────────
  useEffect(() => {
    const init = useStore.getState();
    let prevKey = [init.formulaMode, init.scaleFormula, init.opacityFormula, init.rotationFormula, init.delayFormula].join('|');

    recompileFormulas();

    return useStore.subscribe((state) => {
      const key = [state.formulaMode, state.scaleFormula, state.opacityFormula, state.rotationFormula, state.delayFormula].join('|');
      if (key !== prevKey) { prevKey = key; recompileFormulas(); }
    });
  }, []);

  // ── Connections subscribe — rebuild pair arrays when connections change ─────
  useEffect(() => {
    const init = useStore.getState();
    let prevKey = init.connections.join(',');
    rebuildConnectionData();
    rebuildMergeGroups();
    return useStore.subscribe((state) => {
      const key = state.connections.join(',');
      if (key !== prevKey) { prevKey = key; rebuildConnectionData(); rebuildMergeGroups(); }
    });
  }, []);

  // ── PixiJS renderer switching ─────────────────────────────────────────────
  useEffect(() => {
    async function startPixi() {
      if (pixiRendererRef.current) return; // already initialised
      const host = pixiHostRef.current;
      const container = containerRef.current;
      if (!host || !container) return;
      const { width, height } = container.getBoundingClientRect();
      const renderer = new PixiRenderer();
      await renderer.init(host, Math.floor(width), Math.floor(height));
      pixiRendererRef.current = renderer;
      useStore.getState().setEffectsDisabledForPerf(true);
    }

    function stopPixi() {
      pixiRendererRef.current?.destroy();
      pixiRendererRef.current = null;
      useStore.getState().setEffectsDisabledForPerf(false);
    }

    const init = useStore.getState();
    if (init.rendererMode === 'performance') void startPixi();

    let prevMode = init.rendererMode;
    return useStore.subscribe((state) => {
      if (state.rendererMode === prevMode) return;
      prevMode = state.rendererMode;
      if (state.rendererMode === 'performance') void startPixi();
      else stopPixi();
    });
  }, []);

  // ── Canvas filter: glow + blur (CSS filter — never inside rAF) ───────────
  useEffect(() => {
    function applyFilter() {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const s = useStore.getState();
      if (s.rendererMode === 'performance') {
        canvas.style.filter = 'none';
      } else {
        // v2 has no glow, so ignore glow carried in by presets or share links
        canvas.style.filter = buildCanvasFilter(variant === 'v1' && s.glowEnabled, s.glowStrength, s.blurAmount, s.primaryColor);
      }
    }

    applyFilter();

    const init = useStore.getState();
    let prevKey = `${init.glowEnabled}|${init.glowStrength}|${init.blurAmount}|${init.primaryColor}|${init.rendererMode}`;

    return useStore.subscribe((state) => {
      const key = `${state.glowEnabled}|${state.glowStrength}|${state.blurAmount}|${state.primaryColor}|${state.rendererMode}`;
      if (key !== prevKey) { prevKey = key; applyFilter(); }
    });
  }, [variant]);

  // ── rAF render loop ───────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    lastTimeRef.current = performance.now() / 1000;

    const loop = () => {
      const {
        rendererMode,
        activeCells, cellSize,
        markType, rotation, opacity, markOptions,
        sizeMode, sizeConfig,
        dashLengthMode, dashLengthConfig,
        dashThicknessMode, dashThicknessConfig,
        isPlaying, animationType, duration, amplitude, easing,
        backgroundColor, mappingMode, primaryColor, gradient, paletteStops,
        rowGap, colGap, fieldType,
        attractors, rows, cols,
        formulaMode,
        geometryByType,
        repeatConfig, transformConfig, origin,
        cellColors, lassoSelectedCells,
        connectionStyle, connectMode: storeConnectMode,
        pendingConnectCell: storePendingCell,
        connectionAwareRotation,
        blobConfig, mergeConfig,
        overlayConfig, textMode,
      } = useStore.getState();

      const markGeometryConfig = geometryByType[markType];

      // Evaluate t-dependent formulas into pre-allocated arrays (zero allocation)
      if (formulaMode) {
        const t = elapsedRef.current;
        const { dValues, aValues } = geometryRef.current;
        if (compiledScaleRef.current && scaleTDepRef.current && formulaScaleRef.current)
          evaluateFormulaIntoArray(compiledScaleRef.current, cellsRef.current, dValues, aValues, rows, cols, t, formulaScaleRef.current, false);
        if (compiledOpacityRef.current && opacityTDepRef.current && formulaOpacityRef.current)
          evaluateFormulaIntoArray(compiledOpacityRef.current, cellsRef.current, dValues, aValues, rows, cols, t, formulaOpacityRef.current, false);
        if (compiledRotationRef.current && rotationTDepRef.current && formulaRotationRef.current)
          evaluateFormulaIntoArray(compiledRotationRef.current, cellsRef.current, dValues, aValues, rows, cols, t, formulaRotationRef.current, true);
        if (compiledDelayRef.current && delayTDepRef.current && formulaDelayRef.current)
          evaluateFormulaIntoArray(compiledDelayRef.current, cellsRef.current, dValues, aValues, rows, cols, t, formulaDelayRef.current, false);
      }

      const now = performance.now() / 1000;
      if (isPlaying) elapsedRef.current += now - lastTimeRef.current;
      lastTimeRef.current = now;

      // Smooth zoom deceleration
      const SMOOTH = 0.2;
      const sv = smoothVpRef.current;
      const tv = viewportRef.current;
      const dpr = dprRef.current;
      sv.scale   += (tv.scale   - sv.scale)   * SMOOTH;
      sv.offsetX += (tv.offsetX - sv.offsetX) * SMOOTH;
      sv.offsetY += (tv.offsetY - sv.offsetY) * SMOOTH;
      if (Math.abs(tv.scale - sv.scale) < 0.0005 &&
          Math.abs(tv.offsetX - sv.offsetX) < 0.05 &&
          Math.abs(tv.offsetY - sv.offsetY) < 0.05) {
        sv.scale = tv.scale; sv.offsetX = tv.offsetX; sv.offsetY = tv.offsetY;
      }

      if (rendererMode === 'performance' && pixiRendererRef.current) {
        // ── Performance renderer (PixiJS) ────────────────────────────────────
        const pixiState: PixiFrameState = {
          activeCells, cellSize, rowGap, colGap,
          markType, rotation, opacity, markOptions,
          sizeMode, sizeConfig,
          dashLengthMode, dashLengthConfig,
          dashThicknessMode, dashThicknessConfig,
          isPlaying, duration, animationType, amplitude, easing,
          backgroundColor, colorMode: mappingMode, primaryColor, gradient, paletteStops,
          fieldType,
          markGeometryConfig,
          repeatConfig, transformConfig,
          noiseValues: noiseValuesRef.current,
          originX: origin.x, originY: origin.y,
          cellColors,
          connectionPairs: connectionPairsRef.current,
          connectionStyle,
          connectionAwareRotation,
          cellConnectionAngles: cellConnectionAnglesRef.current,
          blobConfig,
          mergeConfig,
          mergeGroups: mergeGroupsRef.current,
          mergedCellIds: mergedCellIdsRef.current,
          cellsById: cellsByIdRef.current,
          rows, cols,
          textOverlayConfig: (textMode === 'overlay' && overlayConfig.visible) ? overlayConfig : undefined,
        };
        pixiRendererRef.current.updateFrame(
          cellsRef.current,
          fieldValuesRef.current,
          delayValuesRef.current,
          elapsedRef.current,
          pixiState,
          offsetXRef.current,
          offsetYRef.current,
          sv.scale,
          sv.offsetX,
          sv.offsetY,
        );
      } else {
        // ── Standard renderer (Canvas 2D) ────────────────────────────────────
        // Compute viewport-space cull bounds — only draw cells in the visible range
        const strideXCull = cellSize + colGap;
        const strideYCull = cellSize + rowGap;
        const vpMinXCull = (-sv.offsetX) / sv.scale;
        const vpMaxXCull = (cssSizeRef.current.width  - sv.offsetX) / sv.scale;
        const vpMinYCull = (-sv.offsetY) / sv.scale;
        const vpMaxYCull = (cssSizeRef.current.height - sv.offsetY) / sv.scale;
        const cullBounds = {
          minRow: Math.max(0,       Math.floor((vpMinYCull - offsetYRef.current) / strideYCull)),
          maxRow: Math.min(rows - 1, Math.ceil((vpMaxYCull - offsetYRef.current) / strideYCull)),
          minCol: Math.max(0,       Math.floor((vpMinXCull - offsetXRef.current) / strideXCull)),
          maxCol: Math.min(cols - 1, Math.ceil((vpMaxXCull - offsetXRef.current) / strideXCull)),
        };
        // Track visible cell count for perf overlay
        perfStatsRef.current.visibleCells =
          (cullBounds.maxRow - cullBounds.minRow + 1) * (cullBounds.maxCol - cullBounds.minCol + 1);

        renderStandard(
          ctx,
          cellsRef.current,
          activeCells,
          pendingCellsRef.current,
          cellSize,
          offsetXRef.current,
          offsetYRef.current,
          selectionRectRef.current,
          fieldValuesRef.current,
          markType,
          rotation,
          opacity,
          markOptions,
          sizeMode,
          sizeConfig,
          dashLengthMode,
          dashLengthConfig,
          dashThicknessMode,
          dashThicknessConfig,
          isPlaying,
          elapsedRef.current,
          duration,
          animationType,
          amplitude,
          easing,
          delayValuesRef.current,
          backgroundColor,
          mappingMode,
          primaryColor,
          gradient,
          paletteStops,
          rowGap,
          colGap,
          fieldType,
          sv.scale,
          sv.offsetX,
          sv.offsetY,
          formulaMode && compiledScaleRef.current    ? formulaScaleRef.current    : null,
          formulaMode && compiledOpacityRef.current  ? formulaOpacityRef.current  : null,
          formulaMode && compiledRotationRef.current ? formulaRotationRef.current : null,
          formulaMode && compiledDelayRef.current    ? formulaDelayRef.current    : null,
          markGeometryConfig,
          repeatConfig,
          transformConfig,
          noiseValuesRef.current,
          origin.x,
          origin.y,
          cellColors,
          lassoSelectedCells,
          connectionPairsRef.current,
          connectionStyle,
          connectionAwareRotation,
          cellConnectionAnglesRef.current,
          blobConfig.enabled,
          mergeConfig.enabled ? mergedCellIdsRef.current : undefined,
          cullBounds,
          emptyCellStyleRef.current,
          dpr,
        );

        // ── Merge layer (Standard only) — per-group metaball compositing ────
        if (mergeConfig.enabled && mergeGroupsRef.current.length > 0 && blobCtxRef.current) {
          const bc = blobCtxRef.current;
          const mainCanvas = canvasRef.current!;
          if (bc.canvas.width  !== mainCanvas.width)  bc.canvas.width  = mainCanvas.width;
          if (bc.canvas.height !== mainCanvas.height) bc.canvas.height = mainCanvas.height;

          const safeDur = duration > 0 ? duration : 1;
          let effectiveBlur = cellSize * sv.scale * mergeConfig.blurAmount * 0.5;
          if (isPlaying && animationType === 'pulse') {
            effectiveBlur *= 1 + amplitude * Math.sin(((elapsedRef.current / safeDur) % 1) * TWO_PI) * 0.5;
          }
          const screenRadius = Math.max(1, cellSize * sv.scale * mergeConfig.blobRadius);
          const strideX = cellSize + colGap;
          const strideY = cellSize + rowGap;
          bc.fillStyle = mergeConfig.color;

          // Cap at 50 groups and skip groups entirely outside the viewport
          const MAX_MERGE_GROUPS = 50;
          const vpScreenW = cssSizeRef.current.width;
          const vpScreenH = cssSizeRef.current.height;
          let groupsDrawn = 0;

          for (let mgi = 0; mgi < mergeGroupsRef.current.length && groupsDrawn < MAX_MERGE_GROUPS; mgi++) {
            const group = mergeGroupsRef.current[mgi]!;
            // Compute group screen bounding box — skip if entirely outside viewport
            let gMinX = Infinity, gMaxX = -Infinity, gMinY = Infinity, gMaxY = -Infinity;
            for (let gi = 0; gi < group.length; gi++) {
              const c2 = cellsByIdRef.current[group[gi]!];
              if (!c2) continue;
              const sx = sv.offsetX + (offsetXRef.current + c2.col * strideX + cellSize / 2) * sv.scale;
              const sy = sv.offsetY + (offsetYRef.current + c2.row * strideY + cellSize / 2) * sv.scale;
              if (sx < gMinX) gMinX = sx;
              if (sx > gMaxX) gMaxX = sx;
              if (sy < gMinY) gMinY = sy;
              if (sy > gMaxY) gMaxY = sy;
            }
            // Expand by blob radius in screen space
            gMinX -= screenRadius; gMaxX += screenRadius;
            gMinY -= screenRadius; gMaxY += screenRadius;
            if (gMaxX < 0 || gMinX > vpScreenW || gMaxY < 0 || gMinY > vpScreenH) continue;
            groupsDrawn++;
            bc.clearRect(0, 0, bc.canvas.width, bc.canvas.height);
            for (let gi = 0; gi < group.length; gi++) {
              const cellId = group[gi]!;
              const cell = cellsByIdRef.current[cellId];
              if (!cell || activeCells[cellId] !== true) continue;
              const worldX = offsetXRef.current + cell.col * strideX + cellSize / 2;
              const worldY = offsetYRef.current + cell.row * strideY + cellSize / 2;
              const screenX = sv.offsetX + worldX * sv.scale;
              const screenY = sv.offsetY + worldY * sv.scale;
              let cellOpacity = 1;
              if (isPlaying && animationType === 'sweep') {
                const idx = cellIdToIndexRef.current[cellId] ?? -1;
                if (idx >= 0) {
                  const delay = (idx < delayValuesRef.current.length ? delayValuesRef.current[idx] : 0) ?? 0;
                  const rawPhase = (elapsedRef.current / safeDur) - delay;
                  cellOpacity = applyEasing(((rawPhase % 1) + 1) % 1, easing);
                }
              }
              bc.globalAlpha = cellOpacity;
              bc.beginPath();
              // Blob canvas is in device pixels
              bc.arc(screenX * dpr, screenY * dpr, screenRadius * dpr, 0, TWO_PI);
              bc.fill();
            }
            bc.globalAlpha = 1;
            ctx.save();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.filter = `blur(${Math.max(0.5, effectiveBlur * dpr).toFixed(2)}px) contrast(20)`;
            ctx.drawImage(bc.canvas, 0, 0);
            ctx.restore();
          }
          ctx.filter = 'none';
        }

        // ── Blob layer (Standard only) — composited after marks ─────────────
        if (blobConfig.enabled && blobCtxRef.current) {
          const bc = blobCtxRef.current;

          // Compute effective radius (Pulse modulates it)
          let effectiveRadius = blobConfig.blobRadius;
          const safeDur = duration > 0 ? duration : 1;
          if (isPlaying && animationType === 'pulse') {
            effectiveRadius *= 1 + amplitude * Math.sin(((elapsedRef.current / safeDur) % 1) * TWO_PI) * 0.5;
          }

          // Per-cell opacity for Sweep animation
          let cellOpacities: Float32Array | null = null;
          if (isPlaying && animationType === 'sweep') {
            const bop = blobOpacitiesRef.current;
            const cells = cellsRef.current;
            const delays = delayValuesRef.current;
            for (let i = 0; i < cells.length; i++) {
              const delay = (i < delays.length ? delays[i] : 0) ?? 0;
              const rawPhase = (elapsedRef.current / safeDur) - delay;
              const phase = ((rawPhase % 1) + 1) % 1;
              bop[i] = phase; // simple linear sweep; easing applied at render
            }
            cellOpacities = bop;
          }

          const blurPx = cellSize * sv.scale * blobConfig.blurAmount * 0.5;
          const glowPx = (isPlaying && animationType === 'glow')
            ? cellSize * sv.scale * 0.3 * amplitude : 0;

          // Ensure blob canvas matches main canvas (resize on zoom changes canvas px)
          const mainCanvas = canvasRef.current!;
          if (bc.canvas.width !== mainCanvas.width)  bc.canvas.width  = mainCanvas.width;
          if (bc.canvas.height !== mainCanvas.height) bc.canvas.height = mainCanvas.height;

          // Blob layer works in device pixels: identity transform, viewport and blur scaled by dpr
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          renderBlobLayer(
            ctx, bc,
            cellsRef.current, activeCells,
            sv.scale * dpr, sv.offsetX * dpr, sv.offsetY * dpr,
            offsetXRef.current, offsetYRef.current,
            cellSize, colGap, rowGap,
            effectiveRadius, blurPx * dpr, blobConfig.color,
            cellOpacities, glowPx ? glowPx * dpr : undefined,
          );
        }

        // ── Text overlay (Standard only) ────────────────────────────────────
        if (textMode === 'overlay' && overlayConfig.visible && overlayConfig.content.trim()) {
          const gridW = cols * cellSize + Math.max(0, cols - 1) * colGap;
          const gridH = rows * cellSize + Math.max(0, rows - 1) * rowGap;
          const tx = offsetXRef.current + overlayConfig.positionX * gridW;
          const ty = offsetYRef.current + overlayConfig.positionY * gridH;
          ctx.setTransform(sv.scale * dpr, 0, 0, sv.scale * dpr, sv.offsetX * dpr, sv.offsetY * dpr);
          ctx.font = `${overlayConfig.weight} ${overlayConfig.fontSize}px ${overlayConfig.font}`;
          ctx.textBaseline = 'top';
          ctx.textAlign = overlayConfig.alignment === 'center' ? 'center'
            : overlayConfig.alignment === 'right' ? 'right' : 'left';
          ctx.fillStyle = overlayConfig.color;
          ctx.globalAlpha = overlayConfig.opacity;
          ctx.fillText(overlayConfig.content, tx, ty);
          ctx.globalAlpha = 1;
          ctx.setTransform(1, 0, 0, 1, 0, 0);
        }

        // ── Attractor overlay (Standard only) ─────────────────────────────
        if (attractors.length > 0) {
          ctx.setTransform(sv.scale * dpr, 0, 0, sv.scale * dpr, sv.offsetX * dpr, sv.offsetY * dpr);
          const gridW = cols * cellSize + Math.max(0, cols - 1) * colGap;
          const gridH = rows * cellSize + Math.max(0, rows - 1) * rowGap;

          for (const att of attractors) {
            const ax = offsetXRef.current + att.x * gridW;
            const ay = offsetYRef.current + att.y * gridH;
            const r  = Math.max(6, att.radius * gridW * 0.5);

            ctx.beginPath();
            ctx.arc(ax, ay, r, 0, Math.PI * 2);
            ctx.strokeStyle = att.strength >= 0
              ? 'rgba(251,191,36,0.7)'
              : 'rgba(239,68,68,0.7)';
            ctx.lineWidth = 1.5 / sv.scale;
            ctx.setLineDash([4 / sv.scale, 3 / sv.scale]);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.beginPath();
            ctx.arc(ax, ay, 4 / sv.scale, 0, Math.PI * 2);
            ctx.fillStyle = att.strength >= 0
              ? 'rgba(251,191,36,0.9)'
              : 'rgba(239,68,68,0.9)';
            ctx.fill();
          }

          ctx.setTransform(1, 0, 0, 1, 0, 0);
        }

        // ── Lasso path overlay (Standard only) ──────────────────────────────
        if (isLassoDrawingRef.current && lassoPathRef.current.length > 1) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.beginPath();
          const p0 = lassoPathRef.current[0]!;
          ctx.moveTo(sv.offsetX + p0.x * sv.scale, sv.offsetY + p0.y * sv.scale);
          for (let pi = 1; pi < lassoPathRef.current.length; pi++) {
            const pt = lassoPathRef.current[pi]!;
            ctx.lineTo(sv.offsetX + pt.x * sv.scale, sv.offsetY + pt.y * sv.scale);
          }
          ctx.closePath();
          ctx.fillStyle = 'rgba(99,102,241,0.1)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(99,102,241,0.9)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 3]);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // ── Connect mode rubber-band line (Standard only) ─────────────────
        if (storeConnectMode === 'connect' && storePendingCell !== null) {
          const pendCell = cellsByIdRef.current[storePendingCell];
          if (pendCell) {
            const strideX = cellSize + colGap;
            const strideY = cellSize + rowGap;
            const cx = offsetXRef.current + pendCell.col * strideX + cellSize / 2;
            const cy = offsetYRef.current + pendCell.row * strideY + cellSize / 2;
            const screenX = sv.offsetX + cx * sv.scale;
            const screenY = sv.offsetY + cy * sv.scale;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.beginPath();
            ctx.moveTo(screenX, screenY);
            ctx.lineTo(mouseScreenRef.current.x, mouseScreenRef.current.y);
            ctx.strokeStyle = 'rgba(251,191,36,0.8)';
            ctx.lineWidth = 1.5;
            ctx.setLineDash([4, 3]);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.beginPath();
            ctx.arc(screenX, screenY, 5, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(251,191,36,0.8)';
            ctx.fill();
          }
        }
      }

      // ── Perf overlay stats (only updated when overlay visible) ─────────────
      const ps = perfStatsRef.current;
      ps.frameCount++;
      const nowSec = performance.now() / 1000;
      if (nowSec - ps.lastFpsTime >= 1) {
        ps.fps = ps.frameCount;
        ps.frameCount = 0;
        ps.lastFpsTime = nowSec;
        // Trigger React re-render for overlay — only once per second
        const { rendererMode: rm, rows: r2, cols: c2 } = useStore.getState();
        setPerfDisplay({
          fps: ps.fps,
          cells: r2 * c2,
          renderer: rm,
          fieldMs: Math.round(fieldComputeMsRef.current * 10) / 10,
          visible: ps.visibleCells,
          groups: mergeGroupsRef.current.length,
        });
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  // ── Pointer helpers ───────────────────────────────────────────────────────
  function getCanvasPos(e: { clientX: number; clientY: number }) {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function startPan(pos: { x: number; y: number }, pointerId: number) {
    canvasRef.current?.setPointerCapture(pointerId);
    isPanningRef.current = true;
    setIsPanning(true);
    panStartScreenRef.current = pos;
    panStartVpRef.current = { offsetX: viewportRef.current.offsetX, offsetY: viewportRef.current.offsetY };
  }

  function updatePending(x2: number, y2: number) {
    const { rows, cols, cellSize, colGap, rowGap } = useStore.getState();
    const g1 = toGrid(dragStartRef.current.x, dragStartRef.current.y);
    const g2 = toGrid(x2, y2);
    const ids = getCellsInRect(g1.x, g1.y, g2.x, g2.y,
      offsetXRef.current, offsetYRef.current, cellSize, rows, cols, colGap, rowGap);
    const map: Record<string, boolean> = {};
    for (const id of ids) map[id] = true;
    pendingCellsRef.current = map;
  }

  // ── Pointer events ────────────────────────────────────────────────────────
  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const pos = getCanvasPos(e);

    // Middle mouse button → pan
    if (e.button === 1) {
      startPan(pos, e.pointerId);
      return;
    }

    // Spacebar held → pan
    if (isSpaceHeldRef.current) {
      startPan(pos, e.pointerId);
      return;
    }

    const store = useStore.getState();

    // Attractor move mode — reposition the attractor on click
    if (store.movingAttractorId !== null) {
      const g = toGrid(pos.x, pos.y);
      const { rows, cols, cellSize, colGap, rowGap } = store;
      const totalGridW = cols * cellSize + Math.max(0, cols - 1) * colGap;
      const totalGridH = rows * cellSize + Math.max(0, rows - 1) * rowGap;
      const nx = Math.max(0, Math.min(1, (g.x - offsetXRef.current) / totalGridW));
      const ny = Math.max(0, Math.min(1, (g.y - offsetYRef.current) / totalGridH));
      store.updateAttractor(store.movingAttractorId, { x: nx, y: ny });
      store.setMovingAttractorId(null);
      return;
    }

    // Origin-set mode → one-shot origin click
    if (store.setOriginMode) {
      const g = toGrid(pos.x, pos.y);
      const { rows, cols, cellSize, colGap, rowGap } = store;
      const totalGridW = cols * cellSize + Math.max(0, cols - 1) * colGap;
      const totalGridH = rows * cellSize + Math.max(0, rows - 1) * rowGap;
      const nx = Math.max(0, Math.min(1, (g.x - offsetXRef.current) / totalGridW));
      const ny = Math.max(0, Math.min(1, (g.y - offsetYRef.current) / totalGridH));
      store.setOrigin({ x: nx, y: ny });
      store.setSetOriginMode(false);
      return;
    }

    // Text overlay drag — grab the overlay handle
    if (store.textMode === 'overlay' && store.overlayConfig.visible && store.overlayConfig.content.trim()) {
      const ov = store.overlayConfig;
      const { rows: ovR, cols: ovC, cellSize: ovCS, colGap: ovCG, rowGap: ovRG } = store;
      const gridW = ovC * ovCS + Math.max(0, ovC - 1) * ovCG;
      const gridH = ovR * ovCS + Math.max(0, ovR - 1) * ovRG;
      const tx = offsetXRef.current + ov.positionX * gridW;
      const ty = offsetYRef.current + ov.positionY * gridH;
      const svv = smoothVpRef.current;
      const screenX = svv.offsetX + tx * svv.scale;
      const screenY = svv.offsetY + ty * svv.scale;
      if (Math.hypot(pos.x - screenX, pos.y - screenY) < 48) {
        canvasRef.current?.setPointerCapture(e.pointerId);
        isDraggingOverlayRef.current = true;
        return;
      }
    }

    // Connect / disconnect mode — cell click to add/remove connections
    if (store.connectMode === 'connect' || store.connectMode === 'disconnect') {
      const { rows, cols, cellSize, colGap, rowGap } = store;
      const g = toGrid(pos.x, pos.y);
      const id = getCellAt(g.x, g.y, offsetXRef.current, offsetYRef.current, cellSize, rows, cols, colGap, rowGap);
      if (id !== null) {
        if (store.connectMode === 'disconnect') {
          store.removeAllConnectionsForCell(id);
        } else {
          if (store.pendingConnectCell === null) {
            store.setPendingConnectCell(id);
          } else if (store.pendingConnectCell !== id) {
            store.addConnection(store.pendingConnectCell, id);
            store.setPendingConnectCell(null);
          } else {
            store.setPendingConnectCell(null);
          }
        }
      }
      return;
    }

    // Lasso tool → start freeform drawing
    if (store.toolMode === 'lasso') {
      canvasRef.current?.setPointerCapture(e.pointerId);
      isLassoDrawingRef.current = true;
      lassoPathRef.current = [toGrid(pos.x, pos.y)];
      store.clearLassoSelection();
      return;
    }

    // Normal drag-select / click-toggle
    canvasRef.current?.setPointerCapture(e.pointerId);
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
    const pos = getCanvasPos(e);
    mouseScreenRef.current.x = pos.x;
    mouseScreenRef.current.y = pos.y;

    // Text overlay drag — reposition via pointer
    if (isDraggingOverlayRef.current) {
      const svv = smoothVpRef.current;
      const ms = useStore.getState();
      const { rows: omR, cols: omC, cellSize: omCS, colGap: omCG, rowGap: omRG } = ms;
      const gridW = omC * omCS + Math.max(0, omC - 1) * omCG;
      const gridH = omR * omCS + Math.max(0, omR - 1) * omRG;
      const worldX = (pos.x - svv.offsetX) / svv.scale;
      const worldY = (pos.y - svv.offsetY) / svv.scale;
      const posX = Math.max(0, Math.min(1, (worldX - offsetXRef.current) / gridW));
      const posY = Math.max(0, Math.min(1, (worldY - offsetYRef.current) / gridH));
      ms.setOverlayConfig({ positionX: posX, positionY: posY });
      return;
    }

    // Update hover state for cursor (fires only when entering/leaving zone)
    {
      const hs = useStore.getState();
      if (hs.textMode === 'overlay' && hs.overlayConfig.visible && hs.overlayConfig.content.trim()) {
        const ov = hs.overlayConfig;
        const { rows: hR, cols: hC, cellSize: hCS, colGap: hCG, rowGap: hRG } = hs;
        const gridW = hC * hCS + Math.max(0, hC - 1) * hCG;
        const gridH = hR * hCS + Math.max(0, hR - 1) * hRG;
        const tx = offsetXRef.current + ov.positionX * gridW;
        const ty = offsetYRef.current + ov.positionY * gridH;
        const svv = smoothVpRef.current;
        const screenX = svv.offsetX + tx * svv.scale;
        const screenY = svv.offsetY + ty * svv.scale;
        const newHover = Math.hypot(pos.x - screenX, pos.y - screenY) < 48;
        if (newHover !== isHoveringOverlay) setIsHoveringOverlay(newHover);
      } else if (isHoveringOverlay) {
        setIsHoveringOverlay(false);
      }
    }

    if (isPanningRef.current) {
      const dx = pos.x - panStartScreenRef.current.x;
      const dy = pos.y - panStartScreenRef.current.y;
      viewportRef.current.offsetX = panStartVpRef.current.offsetX + dx;
      viewportRef.current.offsetY = panStartVpRef.current.offsetY + dy;
      smoothVpRef.current.offsetX = viewportRef.current.offsetX;
      smoothVpRef.current.offsetY = viewportRef.current.offsetY;
      return;
    }

    // Lasso extend
    if (isLassoDrawingRef.current) {
      lassoPathRef.current.push(toGrid(pos.x, pos.y));
      return;
    }

    if (!isDraggingRef.current) return;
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
    const pos = getCanvasPos(e);

    if (isDraggingOverlayRef.current) {
      isDraggingOverlayRef.current = false;
      return;
    }

    if (isPanningRef.current) {
      isPanningRef.current = false;
      setIsPanning(false);
      return;
    }

    // Lasso close + compute selection
    if (isLassoDrawingRef.current) {
      isLassoDrawingRef.current = false;
      if (lassoPathRef.current.length >= 3) {
        const { cellSize, colGap, rowGap } = useStore.getState();
        const selected = computeLassoSelection(
          cellsRef.current, lassoPathRef.current,
          offsetXRef.current, offsetYRef.current, cellSize, colGap, rowGap,
        );
        useStore.getState().setLassoSelectedCells(selected);
      }
      lassoPathRef.current = [];
      return;
    }

    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    selectionRectRef.current = null;

    const store = useStore.getState();
    const mode = dragModeRef.current;

    if (!hasDraggedRef.current) {
      const g = toGrid(pos.x, pos.y);
      const { rows, cols, cellSize, colGap, rowGap } = store;
      const id = getCellAt(g.x, g.y, offsetXRef.current, offsetYRef.current, cellSize, rows, cols, colGap, rowGap);
      if (id !== null) store.toggleCell(id);
    } else {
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
    isPanningRef.current = false;
    setIsPanning(false);
    pendingCellsRef.current = {};
    selectionRectRef.current = null;
    isLassoDrawingRef.current = false;
    lassoPathRef.current = [];
    isDraggingOverlayRef.current = false;
  }

  // ── Touch: two fingers pinch-zoom and pan; one finger keeps the tools ─────
  // Fingers by pointer id (positions mutated in place; a Map entry per finger, not per move).
  // On the read-only share page one finger pans as well.
  const touchesRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchRef = useRef({ active: false, dist: 0, midX: 0, midY: 0 });

  function readPinch() {
    let i = 0, ax = 0, ay = 0, bx = 0, by = 0;
    for (const p of touchesRef.current.values()) {
      if (i === 0) { ax = p.x; ay = p.y; } else if (i === 1) { bx = p.x; by = p.y; } else break;
      i++;
    }
    const pr = pinchRef.current;
    pr.dist = Math.hypot(ax - bx, ay - by);
    pr.midX = (ax + bx) / 2;
    pr.midY = (ay + by) / 2;
  }

  function onCanvasPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (e.pointerType === 'touch') {
      touchesRef.current.set(e.pointerId, getCanvasPos(e));
      if (touchesRef.current.size === 2) {
        // The second finger: drop whatever the first one started, and pinch instead
        onPointerCancel();
        canvasRef.current?.setPointerCapture(e.pointerId);
        pinchRef.current.active = true;
        readPinch();
        return;
      }
      if (pinchRef.current.active) return;
      if (readOnly) { startPan(getCanvasPos(e), e.pointerId); return; }
    }
    if (!readOnly) onPointerDown(e);
  }

  function onCanvasPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const finger = e.pointerType === 'touch' ? touchesRef.current.get(e.pointerId) : undefined;
    if (finger) {
      const pos = getCanvasPos(e);
      finger.x = pos.x;
      finger.y = pos.y;
      const pr = pinchRef.current;
      if (pr.active) {
        const { dist: prevDist, midX: prevX, midY: prevY } = pr;
        readPinch();
        const vp = viewportRef.current;
        vp.offsetX += pr.midX - prevX;
        vp.offsetY += pr.midY - prevY;
        if (prevDist > 0) applyZoom(vp.scale * (pr.dist / prevDist), pr.midX, pr.midY);
        // Follow the fingers directly, without the eased catch-up
        const sv = smoothVpRef.current;
        sv.scale = vp.scale; sv.offsetX = vp.offsetX; sv.offsetY = vp.offsetY;
        return;
      }
    }
    if (!readOnly || isPanningRef.current) onPointerMove(e);
  }

  function onCanvasPointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
    if (e.pointerType === 'touch') {
      touchesRef.current.delete(e.pointerId);
      // Lifting out of a pinch never toggles a cell
      if (pinchRef.current.active) {
        if (touchesRef.current.size < 2) pinchRef.current.active = false;
        return;
      }
    }
    if (!readOnly || isPanningRef.current) onPointerUp(e);
  }

  function onCanvasPointerCancel(e: React.PointerEvent<HTMLCanvasElement>) {
    if (e.pointerType === 'touch') {
      touchesRef.current.delete(e.pointerId);
      if (touchesRef.current.size < 2) pinchRef.current.active = false;
    }
    onPointerCancel();
  }

  // ── Zoom slider handler ───────────────────────────────────────────────────
  function handleZoomChange(newScale: number) {
    const cx = cssSizeRef.current.width / 2;
    const cy = cssSizeRef.current.height / 2;
    applyZoom(newScale, cx, cy);
    const vp = viewportRef.current;
    const sv = smoothVpRef.current;
    sv.scale = vp.scale; sv.offsetX = vp.offsetX; sv.offsetY = vp.offsetY;
  }

  // ── Cursor class ──────────────────────────────────────────────────────────
  let cursorClass = 'cursor-crosshair';
  if (movingAttractorId !== null)  cursorClass = 'cursor-cell ring-1 ring-inset ring-amber-500/40';
  else if (isSettingOrigin)        cursorClass = 'cursor-cell ring-1 ring-inset ring-amber-500/40';
  else if (isPanning)              cursorClass = 'cursor-grabbing';
  else if (spaceHeld)              cursorClass = 'cursor-grab';
  else if (toolMode === 'lasso')   cursorClass = 'cursor-crosshair';
  else if (connectMode !== 'off')  cursorClass = 'cursor-pointer';
  else if (isHoveringOverlay)      cursorClass = 'cursor-grab';

  return (
    <div ref={containerRef} className={`relative flex-[65] overflow-hidden${chrome ? ' bg-[#0a0a0a]' : ''}`}>
      {chrome && <RendererIndicator />}
      {chrome && (
        <ViewportControls
          displayScale={displayScale}
          onZoomChange={handleZoomChange}
          onReset={handleReset}
          onFit={handleFit}
        />
      )}
      {toolbar && (
        <div className="absolute bottom-[16px] left-1/2 -translate-x-1/2 z-20">
          {toolbar({ scale: displayScale, zoomTo: handleZoomChange, fit: handleFit, reset: handleReset })}
        </div>
      )}
      {/* PixiJS canvas host — below the standard canvas in DOM order */}
      <div ref={pixiHostRef} className="absolute inset-0 pointer-events-none" />
      {/* Standard canvas — always on top for pointer events;
          visibility:hidden in Performance mode keeps events alive */}
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 w-full h-full touch-none ${readOnly ? 'cursor-default' : cursorClass}${rendererMode === 'performance' ? ' invisible' : ''}`}
        onPointerDown={onCanvasPointerDown}
        onPointerMove={onCanvasPointerMove}
        onPointerUp={onCanvasPointerUp}
        onPointerCancel={onCanvasPointerCancel}
      />
      {isSettingOrigin && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2 px-3 py-1 rounded bg-amber-500/20 border border-amber-500/40 text-amber-400 text-[11px] uppercase tracking-widest pointer-events-none">
          Click canvas to set origin
        </div>
      )}
      {movingAttractorId !== null && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2 px-3 py-1 rounded bg-amber-500/20 border border-amber-500/40 text-amber-400 text-[11px] uppercase tracking-widest pointer-events-none">
          Click canvas to move attractor
        </div>
      )}
      {connectMode === 'connect' && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2 px-3 py-1 rounded bg-amber-500/20 border border-amber-500/40 text-amber-400 text-[11px] uppercase tracking-widest pointer-events-none">
          {pendingConnectCell ? 'Click second cell to connect · Esc to cancel' : 'Click a cell to start connection'}
        </div>
      )}
      {connectMode === 'disconnect' && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2 px-3 py-1 rounded bg-red-500/20 border border-red-500/40 text-red-400 text-[11px] uppercase tracking-widest pointer-events-none">
          Click a cell to remove its connections
        </div>
      )}
      {showPerfOverlay && (
        <div className="absolute bottom-8 left-2 px-2.5 py-2 rounded bg-black/80 border border-white/10 text-[10px] font-mono text-white/70 pointer-events-none leading-5 space-y-0.5">
          <div className={perfDisplay.fps < 30 ? 'text-red-400' : perfDisplay.fps < 50 ? 'text-amber-400' : 'text-green-400'}>
            FPS {perfDisplay.fps}
          </div>
          <div>Cells {perfDisplay.cells.toLocaleString()}</div>
          <div>Renderer {perfDisplay.renderer}</div>
          <div className={perfDisplay.fieldMs > 16 ? 'text-amber-400' : ''}>
            Field {perfDisplay.fieldMs}ms
          </div>
          <div>Visible {perfDisplay.visible.toLocaleString()}</div>
          <div>Groups {perfDisplay.groups}</div>
          <div className="text-white/30 mt-1">Shift+P to hide</div>
        </div>
      )}
    </div>
  );
}
