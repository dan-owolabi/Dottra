// Generates a self-contained React component (.tsx) from the current grid state.
// The output has zero external dependencies — just React useRef/useEffect.
// All config values, cell data, field values, and delay values are baked in.

import type { ExportConfig } from './ExportRenderer';
import type { AnimationType, EasingType } from '../../core/motion';

// ── Helpers ───────────────────────────────────────────────────────────────────

function q(s: string): string {
  // Quote a string value for the generated source
  return `'${s}'`;
}

function n4(v: number): string {
  // Format a number to 4 decimal places (trimming trailing zeros)
  return parseFloat(v.toFixed(4)).toString();
}

// ── Inlined utility function source strings ───────────────────────────────────
// These are emitted verbatim into the generated .tsx file.

const SRC_UTILS = `
function hexToRgb(hex: string): [number, number, number] {
  const h = hex.charAt(0) === '#' ? hex.slice(1) : hex;
  const n = parseInt(h.length === 3
    ? h[0]! + h[0]! + h[1]! + h[1]! + h[2]! + h[2]!
    : h, 16);
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

function lerpColor(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return '#' + [
    Math.round(ar + (br - ar) * t),
    Math.round(ag + (bg - ag) * t),
    Math.round(ab + (bb - ab) * t),
  ].map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');
}

function resolveColor(fieldVal: number): string {
  switch (CFG.colorMode) {
    case 'field-gradient':
      return lerpColor(CFG.gradientStart, CFG.gradientEnd, Math.max(0, Math.min(1, fieldVal)));
    case 'palette-steps': {
      if (CFG.paletteStops.length === 0) return CFG.primaryColor;
      const idx = Math.max(0, Math.min(
        CFG.paletteStops.length - 1,
        Math.floor(fieldVal * CFG.paletteStops.length),
      ));
      return CFG.paletteStops[idx] ?? CFG.primaryColor;
    }
    default:
      return CFG.primaryColor;
  }
}

function applyCurve(t: number, curve: string, gamma: number): number {
  if (curve === 'ease')  return t * t * (3 - 2 * t);
  if (curve === 'power') return Math.pow(t, gamma);
  return t; // linear
}

function resolveSize(fieldVal: number): number {
  if (CFG.sizeMode === 'field') {
    const t = applyCurve(Math.max(0, Math.min(1, fieldVal)), CFG.sizeCurve, CFG.sizePowerGamma);
    return CFG.sizeMin + (CFG.sizeMax - CFG.sizeMin) * t;
  }
  if (CFG.sizeMode === 'coverage') {
    if (CFG.coverageThreshold !== null && 1.0 < CFG.coverageThreshold) return 0;
    return CFG.coverageBase * Math.pow(Math.max(0, 1.0), CFG.coverageGamma);
  }
  return CFG.sizeFixed;
}

function resolveMapping(
  mode: string, base: number,
  minV: number, maxV: number,
  curve: string, gamma: number,
  fieldVal: number,
): number {
  if (mode === 'fixed') return base;
  const t = applyCurve(Math.max(0, Math.min(1, fieldVal)), curve, gamma);
  return minV + (maxV - minV) * t;
}

function applyEasing(t: number): number {
  switch (CFG.easing) {
    case 'ease-in':     return t * t;
    case 'ease-out':    return 1 - (1 - t) * (1 - t);
    case 'ease-in-out': return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    default:            return t;
  }
}

function drawMark(
  ctx: CanvasRenderingContext2D,
  x: number, y: number,
  bs: number,
  geomWidth: number,
  geomHeight: number,
  geomLength: number,
  geomThick: number,
  headSize: number,
  tailSize: number,
  rotation: number,
  opacity: number,
  dashCap: string,
  color: string,
): void {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, opacity));
  ctx.translate(x, y);
  ctx.rotate((rotation * Math.PI) / 180);
  switch (CFG.markType) {
    case 'dot': {
      ctx.beginPath();
      ctx.arc(0, 0, bs / 2, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      break;
    }
    case 'ellipse': {
      const rx = Math.max(0.5, (geomWidth  * bs) / 2);
      const ry = Math.max(0.5, (geomHeight * bs) / 2);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      break;
    }
    case 'pixel': {
      const hw = (geomWidth  * bs) / 2;
      const hh = (geomHeight * bs) / 2;
      ctx.fillStyle = color;
      ctx.fillRect(-hw, -hh, geomWidth * bs, geomHeight * bs);
      break;
    }
    case 'dash':
    case 'long-dash': {
      const len = geomLength * bs;
      ctx.strokeStyle = color;
      ctx.lineWidth = geomThick;
      ctx.lineCap = dashCap as CanvasLineCap;
      ctx.beginPath();
      ctx.moveTo(-len / 2, 0);
      ctx.lineTo( len / 2, 0);
      ctx.stroke();
      break;
    }
    case 'bar': {
      const w = geomLength * bs;
      const h = geomThick;
      ctx.fillStyle = color;
      ctx.fillRect(-w / 2, -h / 2, w, h);
      break;
    }
    case 'tapered-bar': {
      const len = geomLength * bs;
      const hw  = (headSize * bs) / 2;
      const tw  = (tailSize * bs) / 2;
      ctx.beginPath();
      ctx.moveTo(-len / 2, -hw);
      ctx.lineTo( len / 2, -tw);
      ctx.lineTo( len / 2,  tw);
      ctx.lineTo(-len / 2,  hw);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      break;
    }
    case 'triangle': {
      const r = bs / 2;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.866, r * 0.5);
      ctx.lineTo(-r * 0.866, r * 0.5);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'diamond': {
      const h = bs / 2;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -h);
      ctx.lineTo(h, 0);
      ctx.lineTo(0, h);
      ctx.lineTo(-h, 0);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'hexagon': {
      const r = bs / 2;
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3;
        const vx = r * Math.sin(angle);
        const vy = -r * Math.cos(angle);
        if (i === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'corner-pair': {
      const leg = geomLength * bs;
      ctx.strokeStyle = color;
      ctx.lineWidth = geomThick;
      ctx.lineCap = dashCap as CanvasLineCap;
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(leg, 0);
      ctx.moveTo(0, 0); ctx.lineTo(0, -leg);
      ctx.stroke();
      break;
    }
    case 'cross': {
      const arm = (geomLength * bs) / 2;
      ctx.strokeStyle = color;
      ctx.lineWidth = geomThick;
      ctx.lineCap = dashCap as CanvasLineCap;
      ctx.beginPath();
      ctx.moveTo(-arm, 0); ctx.lineTo(arm, 0);
      ctx.moveTo(0, -arm); ctx.lineTo(0,  arm);
      ctx.stroke();
      break;
    }
    case 'stem': {
      const sl = bs;
      const sw = geomThick;
      const cw = headSize;
      const ch = tailSize;
      const cm = CFG.geomCapMode;
      ctx.fillStyle = color;
      ctx.fillRect(-sw / 2, -sl / 2, sw, sl);
      if (cm === 'both' || cm === 'top') {
        ctx.fillRect(-cw / 2, -sl / 2 - ch, cw, ch);
      }
      if (cm === 'both' || cm === 'bottom') {
        ctx.fillRect(-cw / 2, sl / 2, cw, ch);
      }
      break;
    }
  }
  ctx.restore();
}
`.trimStart();

const SRC_COMPONENT = `
interface Props {
  width?: number;
  height?: number;
  className?: string;
}

export default function GridMotionCanvas({
  width = CFG.defaultWidth,
  height = CFG.defaultHeight,
  className,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Fit grid to canvas preserving gap proportions (same as editor)
    const sourceTotalW = CFG.cols * CFG.cellSize + Math.max(0, CFG.cols - 1) * CFG.colGap;
    const sourceTotalH = CFG.rows * CFG.cellSize + Math.max(0, CFG.rows - 1) * CFG.rowGap;
    const fitScale  = Math.min(width / sourceTotalW, height / sourceTotalH);
    const cellPx    = CFG.cellSize * fitScale;
    const colGapPx  = CFG.colGap  * fitScale;
    const rowGapPx  = CFG.rowGap  * fitScale;
    const strideX   = cellPx + colGapPx;
    const strideY   = cellPx + rowGapPx;
    const gridW     = CFG.cols * strideX - colGapPx;
    const gridH     = CFG.rows * strideY - rowGapPx;
    const offsetX   = (width  - gridW) / 2;
    const offsetY   = (height - gridH) / 2;
    const inset     = 1;
    const s         = Math.max(1, cellPx - inset * 2);

    const TWO_PI       = Math.PI * 2;
    const safeDuration = CFG.animDuration > 0 ? CFG.animDuration : 1;

    let rafId     = 0;
    let startTime = 0;

    function render(now: number) {
      if (startTime === 0) startTime = now;
      const elapsed = (now - startTime) / 1000;

      ctx.fillStyle = CFG.backgroundColor;
      ctx.fillRect(0, 0, width, height);

      for (const [row, col, fieldVal, delay] of CELLS) {
        const cx = offsetX + col * strideX + inset;
        const cy = offsetY + row * strideY + inset;

        const resolvedSize   = Math.max(1, resolveSize(fieldVal) * cellPx);
        const resolvedLength = resolveMapping(CFG.dashLengthMode, CFG.geomLength, CFG.dashLengthMin, CFG.dashLengthMax, CFG.dashLengthCurve, CFG.dashLengthGamma, fieldVal);
        const resolvedThick  = resolveMapping(CFG.dashThicknessMode, CFG.geomThickness, CFG.dashThicknessMin, CFG.dashThicknessMax, CFG.dashThicknessCurve, CFG.dashThicknessGamma, fieldVal);
        const color          = resolveColor(fieldVal);
        const rotation       = CFG.isFlowNoise ? fieldVal * 360 : CFG.rotation;

        let drawSize    = resolvedSize;
        let drawOpacity = CFG.opacity;

        if (CFG.includeAnimation && CFG.animationType !== 'none') {
          const rawPhase = (elapsed / safeDuration) - delay;
          const phase    = ((rawPhase % 1) + 1) % 1;
          const t        = applyEasing(phase);

          let scaleMult   = 1;
          let opacityMult = 1;

          switch (CFG.animationType) {
            case 'pulse':
              scaleMult = 1 + CFG.amplitude * Math.sin(t * TWO_PI) * 0.5;
              break;
            case 'wave':
              scaleMult = 1 + CFG.amplitude * (t < 0.5 ? t * 2 - 0.5 : 1.5 - t * 2) * 0.5;
              break;
            case 'ripple':
              scaleMult = 1 + CFG.amplitude * Math.sin(t * TWO_PI * 2) * Math.exp(-3 * t) * 0.5;
              break;
            case 'sweep':
              scaleMult = t < 0.5 ? 1 + CFG.amplitude * 0.5 : 1 - CFG.amplitude * 0.4;
              break;
            case 'glow':
              scaleMult   = 1;
              opacityMult = 0.15 + 0.85 * Math.sin(t * Math.PI);
              break;
            case 'spiral':
              scaleMult = 1 + CFG.amplitude * Math.sin(t * TWO_PI) * 0.5;
              break;
          }

          scaleMult   = Math.max(0.05, Math.min(2.0, scaleMult));
          drawSize    = Math.max(1, resolvedSize * scaleMult);
          drawOpacity = Math.max(0, Math.min(1, CFG.opacity * opacityMult));
        }

        drawMark(ctx, cx + s / 2, cy + s / 2, drawSize, CFG.geomWidth, CFG.geomHeight, resolvedLength, resolvedThick, CFG.geomHeadSize, CFG.geomTailSize, rotation, drawOpacity, CFG.dashCap, color);
      }

      if (CFG.includeAnimation && CFG.animationType !== 'none') {
        rafId = requestAnimationFrame(render);
      }
    }

    rafId = requestAnimationFrame(render);
    return () => { if (rafId) cancelAnimationFrame(rafId); };
  }, [width, height]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className={className}
    />
  );
}
`.trimStart();

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Generate a self-contained GridMotionCanvas.tsx React component.
 * The file has no external dependencies — only React useRef/useEffect.
 * All config, cell data, field values, and delay values are baked in.
 */
export function generateReactComponent(
  cfg: ExportConfig,
  delayValues: Float32Array,
  exportWidth: number,
  exportHeight: number,
  includeAnimation: boolean,
  animationType: AnimationType,
  animDuration: number,
  easing: EasingType,
  amplitude: number,
): string {
  const timestamp = new Date().toISOString();

  // ── CELLS array: one tuple per active cell ──────────────────────────────────
  const cellLines: string[] = [];
  for (let i = 0; i < cfg.cells.length; i++) {
    const cell = cfg.cells[i];
    if (!cell) continue;
    if (cfg.activeCells[cell.id] !== true) continue;
    const fv = n4(cfg.fieldValues[i] ?? 0);
    const dv = n4(delayValues[i] ?? 0);
    cellLines.push(`  [${cell.row}, ${cell.col}, ${fv}, ${dv}]`);
  }

  // ── Color helpers ───────────────────────────────────────────────────────────
  const gradStart = cfg.gradient.length > 0
    ? (cfg.gradient[0]?.color ?? cfg.primaryColor)
    : cfg.primaryColor;
  const gradEnd = cfg.gradient.length > 0
    ? (cfg.gradient[cfg.gradient.length - 1]?.color ?? cfg.primaryColor)
    : cfg.primaryColor;
  const paletteStr = JSON.stringify(cfg.paletteStops);

  const coverageThresholdStr = cfg.sizeConfig.coverageThreshold === null
    ? 'null'
    : String(cfg.sizeConfig.coverageThreshold);

  const g = cfg.markGeometryConfig;

  // ── Build CFG object ────────────────────────────────────────────────────────
  const cfgLines = [
    `  // Grid`,
    `  rows: ${cfg.rows},`,
    `  cols: ${cfg.cols},`,
    `  cellSize: ${cfg.cellSize},`,
    `  rowGap: ${cfg.rowGap},`,
    `  colGap: ${cfg.colGap},`,
    `  // Mark`,
    `  markType: ${q(cfg.markType)} as 'dot' | 'ellipse' | 'pixel' | 'dash' | 'long-dash' | 'bar' | 'tapered-bar' | 'triangle' | 'diamond' | 'hexagon' | 'corner-pair' | 'cross' | 'stem',`,
    `  rotation: ${cfg.rotation},`,
    `  opacity: ${cfg.opacity},`,
    `  dashCap: ${q(cfg.markOptions.cap)},`,
    `  // Geometry`,
    `  geomWidth: ${g.width},`,
    `  geomHeight: ${g.height},`,
    `  geomLength: ${g.length},`,
    `  geomThickness: ${g.thickness},`,
    `  geomHeadSize: ${g.head_size},`,
    `  geomTailSize: ${g.tail_size},`,
    `  geomCapMode: ${q(g.cap_mode ?? 'both')} as 'both' | 'top' | 'bottom' | 'none',`,
    `  // Size`,
    `  sizeMode: ${q(cfg.sizeMode)} as 'fixed' | 'field' | 'coverage',`,
    `  sizeFixed: ${cfg.sizeConfig.fixedSize},`,
    `  sizeMin: ${cfg.sizeConfig.minSize},`,
    `  sizeMax: ${cfg.sizeConfig.maxSize},`,
    `  sizeCurve: ${q(cfg.sizeConfig.sizeCurve)} as 'linear' | 'ease' | 'power',`,
    `  sizePowerGamma: ${cfg.sizeConfig.sizePowerGamma},`,
    `  coverageBase: ${cfg.sizeConfig.coverageBaseSize},`,
    `  coverageGamma: ${cfg.sizeConfig.coverageGamma},`,
    `  coverageThreshold: ${coverageThresholdStr} as number | null,`,
    `  // Dash mapping`,
    `  dashLengthMode: ${q(cfg.dashLengthMode)} as 'fixed' | 'field',`,
    `  dashLengthMin: ${cfg.dashLengthConfig.minVal},`,
    `  dashLengthMax: ${cfg.dashLengthConfig.maxVal},`,
    `  dashLengthCurve: ${q(cfg.dashLengthConfig.curve)} as 'linear' | 'ease' | 'power',`,
    `  dashLengthGamma: ${cfg.dashLengthConfig.gamma},`,
    `  dashThicknessMode: ${q(cfg.dashThicknessMode)} as 'fixed' | 'field',`,
    `  dashThicknessMin: ${cfg.dashThicknessConfig.minVal},`,
    `  dashThicknessMax: ${cfg.dashThicknessConfig.maxVal},`,
    `  dashThicknessCurve: ${q(cfg.dashThicknessConfig.curve)} as 'linear' | 'ease' | 'power',`,
    `  dashThicknessGamma: ${cfg.dashThicknessConfig.gamma},`,
    `  // Color`,
    `  backgroundColor: ${q(cfg.backgroundColor)},`,
    `  colorMode: ${q(cfg.colorMode)} as 'solid' | 'field-gradient' | 'palette-steps',`,
    `  primaryColor: ${q(cfg.primaryColor)},`,
    `  gradientStart: ${q(gradStart)},`,
    `  gradientEnd: ${q(gradEnd)},`,
    `  paletteStops: ${paletteStr} as string[],`,
    `  // Field`,
    `  isFlowNoise: ${cfg.fieldType === 'flow-noise'},`,
    `  // Animation`,
    `  includeAnimation: ${includeAnimation},`,
    `  animationType: ${q(animationType)} as 'none' | 'pulse' | 'wave' | 'ripple' | 'sweep' | 'glow' | 'spiral',`,
    `  animDuration: ${animDuration},`,
    `  easing: ${q(easing)} as 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out',`,
    `  amplitude: ${amplitude},`,
    `  // Export dimensions`,
    `  defaultWidth: ${exportWidth},`,
    `  defaultHeight: ${exportHeight},`,
  ];

  // ── Assemble file ───────────────────────────────────────────────────────────
  const lines: string[] = [
    `// GridMotionCanvas.tsx — generated by GridMotion`,
    `// Generated: ${timestamp}`,
    `// Drop into any React project. Zero external dependencies required.`,
    ``,
    `import { useRef, useEffect } from 'react';`,
    ``,
    `// ── Configuration (baked in at export time) ───────────────────────────────`,
    `const CFG = {`,
    ...cfgLines,
    `};`,
    ``,
    `// ── Cell data (baked in at export time) ──────────────────────────────────`,
    `// Each entry: [row, col, fieldValue, delaySeconds]`,
    `const CELLS: [number, number, number, number][] = [`,
    ...cellLines.map((l, i) => l + (i < cellLines.length - 1 ? ',' : '')),
    `];`,
    ``,
    `// ── Rendering utilities (inlined, no external dependencies) ──────────────`,
    SRC_UTILS,
    `// ── Component ─────────────────────────────────────────────────────────────`,
    SRC_COMPONENT,
  ];

  return lines.join('\n');
}
