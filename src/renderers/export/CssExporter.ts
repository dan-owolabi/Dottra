// Generates a self-contained HTML file with pure CSS animations.
// No JavaScript in the output — CSS @keyframes only.
// Limited to grids of CSS_MAX_CELLS or fewer.

import type { ExportConfig } from './ExportRenderer';

export const CSS_MAX_CELLS = 1600; // 40×40

// Mark types that map cleanly to CSS
const CSS_SUPPORTED_MARKS = new Set(['dot', 'pixel']);

// Animation types and their CSS @keyframes
type CssAnimName = 'gm-pulse' | 'gm-sweep' | 'gm-glow' | 'gm-none';

function getAnimName(animationType: string): CssAnimName {
  switch (animationType) {
    case 'pulse':
    case 'wave':
    case 'ripple':
    case 'spiral':
      return 'gm-pulse';
    case 'sweep':
      return 'gm-sweep';
    case 'glow':
      return 'gm-glow';
    default:
      return 'gm-none';
  }
}

function buildKeyframes(animName: CssAnimName, amplitude: number): string {
  const hi = (1 + amplitude * 0.5).toFixed(3);
  const lo = Math.max(0.05, 1 - amplitude * 0.4).toFixed(3);

  switch (animName) {
    case 'gm-pulse':
      return [
        `  @keyframes gm-pulse {`,
        `    0%, 100% { transform: scale(1); }`,
        `    50%       { transform: scale(${hi}); }`,
        `  }`,
      ].join('\n');
    case 'gm-sweep':
      return [
        `  @keyframes gm-sweep {`,
        `    0%,  49% { transform: scale(${hi}); }`,
        `    50%, 100% { transform: scale(${lo}); }`,
        `  }`,
      ].join('\n');
    case 'gm-glow':
      return [
        `  @keyframes gm-glow {`,
        `    0%, 100% { opacity: 0.15; }`,
        `    50%       { opacity: 1; }`,
        `  }`,
      ].join('\n');
    default:
      return '';
  }
}

function cssEasing(easing: string): string {
  switch (easing) {
    case 'ease-in':     return 'ease-in';
    case 'ease-out':    return 'ease-out';
    case 'ease-in-out': return 'ease-in-out';
    default:            return 'linear';
  }
}

/**
 * Generate a self-contained HTML file with pure CSS animations.
 *
 * Caller is responsible for checking CSS_MAX_CELLS and mark type support
 * before calling — this function always produces valid output (unsupported
 * mark types fall back to dot).
 *
 * displayWidth controls the pixel size of the rendered grid (default 600).
 */
export function generateCssLoader(
  cfg: ExportConfig,
  delayValues: Float32Array,
  animationType: string,
  animDuration: number,
  easing: string,
  amplitude: number,
  displayWidth = 600,
): string {
  const timestamp = new Date().toISOString();

  // ── Layout geometry (same fit+gap formula as ExportRenderer) ────────────────
  const displayHeight = Math.round(displayWidth * cfg.rows / cfg.cols);
  const sourceTotalW  = cfg.cols * cfg.cellSize + Math.max(0, cfg.cols - 1) * cfg.colGap;
  const sourceTotalH  = cfg.rows * cfg.cellSize + Math.max(0, cfg.rows - 1) * cfg.rowGap;
  const fitScale      = Math.min(displayWidth / sourceTotalW, displayHeight / sourceTotalH);
  const cellPx        = cfg.cellSize * fitScale;
  const colGapPx      = cfg.colGap   * fitScale;
  const rowGapPx      = cfg.rowGap   * fitScale;
  const strideX       = cellPx + colGapPx;
  const strideY       = cellPx + rowGapPx;
  const gridW         = cfg.cols * strideX - colGapPx;
  const gridH         = cfg.rows * strideY - rowGapPx;
  const offsetX       = (displayWidth  - gridW) / 2;
  const offsetY       = (displayHeight - gridH) / 2;
  const inset         = 1;
  const cellDrawPx    = Math.max(1, cellPx - inset * 2);

  // ── Mark type → CSS ──────────────────────────────────────────────────────────
  const markType     = CSS_SUPPORTED_MARKS.has(cfg.markType) ? cfg.markType : 'dot';
  const borderRadius = markType === 'dot' ? '50%' : '0';

  // ── Animation ────────────────────────────────────────────────────────────────
  const animName      = getAnimName(animationType);
  const keyframesCss  = buildKeyframes(animName, amplitude);
  const cssTimingFn   = cssEasing(easing);
  const hasAnimation  = animName !== 'gm-none' && animationType !== 'none';

  // ── Cell divs ────────────────────────────────────────────────────────────────
  const cellDivs: string[] = [];
  for (let i = 0; i < cfg.cells.length; i++) {
    const cell = cfg.cells[i];
    if (!cell) continue;
    if (cfg.activeCells[cell.id] !== true) continue;

    const left = offsetX + cell.col * strideX + inset;
    const top  = offsetY + cell.row * strideY + inset;
    const delay = delayValues[i] ?? 0;
    // CSS animation-delay: negative value starts the animation mid-cycle.
    // delay (phase units) → seconds: (1 - delay) * animDuration gives the
    // correct phase offset to match the canvas renderer's phase at t=0.
    const cssDelay = hasAnimation
      ? ` animation-delay: -${(((1 - delay) % 1 + 1) % 1 * animDuration).toFixed(3)}s;`
      : '';

    cellDivs.push(
      `    <div class="gm-cell" style="left: ${left.toFixed(1)}px; top: ${top.toFixed(1)}px; width: ${cellDrawPx.toFixed(1)}px; height: ${cellDrawPx.toFixed(1)}px;${cssDelay}"></div>`,
    );
  }

  // ── Assemble HTML ────────────────────────────────────────────────────────────
  const animationRule = hasAnimation
    ? `  .gm-cell {\n    animation: ${animName} ${animDuration}s ${cssTimingFn} infinite;\n  }\n`
    : '';

  return [
    `<!DOCTYPE html>`,
    `<html lang="en">`,
    `<head>`,
    `  <meta charset="UTF-8" />`,
    `  <meta name="viewport" content="width=device-width, initial-scale=1.0" />`,
    `  <title>GridMotion Loader</title>`,
    `  <!-- Generated by GridMotion — ${timestamp} -->`,
    `  <style>`,
    `    *, *::before, *::after { box-sizing: border-box; }`,
    ``,
    `    body {`,
    `      margin: 0;`,
    `      display: flex;`,
    `      align-items: center;`,
    `      justify-content: center;`,
    `      min-height: 100vh;`,
    `      background: ${cfg.backgroundColor};`,
    `    }`,
    ``,
    `    .gm-grid {`,
    `      position: relative;`,
    `      width: ${displayWidth}px;`,
    `      height: ${displayHeight}px;`,
    `    }`,
    ``,
    `    .gm-cell {`,
    `      position: absolute;`,
    `      background: ${cfg.primaryColor};`,
    `      border-radius: ${borderRadius};`,
    `    }`,
    ``,
    ...(keyframesCss ? [keyframesCss, ``] : []),
    animationRule,
    `  </style>`,
    `</head>`,
    `<body>`,
    `  <div class="gm-grid">`,
    ...cellDivs,
    `  </div>`,
    `</body>`,
    `</html>`,
  ].join('\n');
}
