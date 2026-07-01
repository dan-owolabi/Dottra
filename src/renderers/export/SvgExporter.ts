// SVG string generator for static export.
// Pure function — no DOM APIs used.
// All marks use transform="translate(cx,cy) rotate(deg)" with shape coords at origin.
// Coordinates are never baked into shape attributes.

import type { ExportConfig } from './ExportRenderer';
import { resolveSize, resolveMapping } from '../../core/size';
import { resolveColor } from '../../core/color';
import type { DashOptions, MarkGeometry } from '../../core/marks';
import { computeRepeat, type RepeatConfig, type RepeatInstance } from '../../core/repeat';
import { computeTransform, type TransformConfig } from '../../core/transform';

/** Format a number to at most 3 decimal places, stripping trailing zeros. */
function f(n: number): string {
  return parseFloat(n.toFixed(3)).toString();
}

// Module-level scratch — zero allocation per cell
const _scratchDash: DashOptions = { length: 0.6, thickness: 2, cap: 'round' };
const _scratchGeom: MarkGeometry = {
  base_scale: 1, width: 1, height: 1, length: 0.6,
  thickness: 2, aspect_ratio: 1, head_size: 1, tail_size: 0,
};
const MAX_REPEAT = 24;
const _instancePool: RepeatInstance[] = Array.from({ length: MAX_REPEAT }, () => ({
  x: 0, y: 0, rotation: 0, scale: 1, opacity: 1,
  color: '#ffffff', length: 0.6, thickness: 2, colorOffset: 0,
}));
const _noRepeat: RepeatConfig = { mode: 'none', count: 1, spacing: 0, offset: 0 };
const _noTransform: TransformConfig = {
  scale:     { source: 'constant', min: 1, max: 1 },
  rotation:  { source: 'constant', min: 0, max: 0 },
  length:    { source: 'constant', min: 1, max: 1 },
  thickness: { source: 'constant', min: 1, max: 1 },
  opacity:   { source: 'constant', min: 1, max: 1 },
  color:     { source: 'constant', min: 0, max: 0 },
  offsetX:   { source: 'constant', min: 0, max: 0 },
  offsetY:   { source: 'constant', min: 0, max: 0 },
};

/**
 * Build a valid, self-contained SVG string for the given export config.
 *
 * One SVG element per active cell. All transforms are attributes — shape
 * coordinates are always relative to the mark's own origin (0, 0).
 *
 * Mark → SVG primitive mapping:
 *   dot         → <circle>
 *   ellipse     → <ellipse>
 *   pixel       → <rect>
 *   dash        → <line>
 *   long-dash   → <line>
 *   bar         → <rect>
 *   tapered-bar → <polygon>
 *   triangle    → <polygon>
 *   diamond     → <polygon>
 *   hexagon     → <polygon>
 *   corner-pair → <path>
 *   cross       → <path>
 */
export function exportToSvg(
  cfg: ExportConfig,
  widthPx: number,
  heightPx: number,
): string {
  const srcCols = cfg.cols;
  const srcRows = cfg.rows;
  const sourceTotalW = srcCols * cfg.cellSize + Math.max(0, srcCols - 1) * cfg.colGap;
  const sourceTotalH = srcRows * cfg.cellSize + Math.max(0, srcRows - 1) * cfg.rowGap;
  const fitScale = Math.min(widthPx / sourceTotalW, heightPx / sourceTotalH);

  const exportCellSize = cfg.cellSize * fitScale;
  const exportColGap   = cfg.colGap   * fitScale;
  const exportRowGap   = cfg.rowGap   * fitScale;
  const strideX = exportCellSize + exportColGap;
  const strideY = exportCellSize + exportRowGap;
  const gridW = srcCols * strideX - exportColGap;
  const gridH = srcRows * strideY - exportRowGap;
  const offsetX = (widthPx - gridW) / 2;
  const offsetY = (heightPx - gridH) / 2;

  const inset = 1;
  // Gap is between cells; mark fills the cell's own drawable area
  const s = Math.max(1, exportCellSize - inset * 2);

  const isFlowNoise = cfg.fieldType === 'flow-noise';

  const lines: string[] = [];

  lines.push(
    `<svg xmlns="http://www.w3.org/2000/svg"` +
    ` width="${widthPx}" height="${heightPx}"` +
    ` viewBox="0 0 ${widthPx} ${heightPx}">`,
  );

  if (cfg.backgroundMode === 'solid') {
    lines.push(
      `  <rect width="${widthPx}" height="${heightPx}" fill="${cfg.backgroundColor}"/>`,
    );
  }

  // Blob filter definition
  if (cfg.blobConfig?.enabled) {
    const stdDev = exportCellSize * cfg.blobConfig.blurAmount * 0.3;
    lines.push(
      `  <defs>`,
      `    <filter id="blob-filter" x="-20%" y="-20%" width="140%" height="140%">`,
      `      <feGaussianBlur stdDeviation="${f(stdDev)}" result="blur"/>`,
      `      <feComponentTransfer in="blur">`,
      `        <feFuncA type="discrete" tableValues="0 1"/>`,
      `      </feComponentTransfer>`,
      `    </filter>`,
      `  </defs>`,
    );
  }

  // Merge filter definitions (one filter per connected component group)
  if (cfg.mergeConfig?.enabled && cfg.mergeGroups && cfg.mergeGroups.length > 0) {
    const stdDev = exportCellSize * cfg.mergeConfig.blurAmount * 0.3;
    lines.push(`  <defs>`);
    for (let gi = 0; gi < cfg.mergeGroups.length; gi++) {
      lines.push(
        `    <filter id="merge-filter-${gi}" x="-30%" y="-30%" width="160%" height="160%">`,
        `      <feGaussianBlur stdDeviation="${f(stdDev)}" result="blur"/>`,
        `      <feComponentTransfer in="blur">`,
        `        <feFuncA type="discrete" tableValues="0 1"/>`,
        `      </feComponentTransfer>`,
        `    </filter>`,
      );
    }
    lines.push(`  </defs>`);
  }

  // Connection lines — drawn before marks so they appear behind
  if (cfg.connections && cfg.connections.length > 0 && cfg.connectionStyle && cfg.cellsById) {
    const cs = cfg.connectionStyle;
    const dashAttr = cs.lineStyle === 'dashed' ? ` stroke-dasharray="4 4"` : '';
    lines.push(`  <g id="connections" stroke="${cs.color}" stroke-opacity="${f(cs.opacity)}" stroke-width="${f(cs.thickness)}" stroke-linecap="round"${dashAttr}>`);
    for (let ei = 0; ei < cfg.connections.length; ei++) {
      const edge = cfg.connections[ei];
      if (!edge) continue;
      const colon = edge.indexOf(':');
      const cellA = cfg.cellsById[edge.slice(0, colon)];
      const cellB = cfg.cellsById[edge.slice(colon + 1)];
      if (!cellA || !cellB) continue;
      const ax = offsetX + cellA.col * strideX + exportCellSize / 2;
      const ay = offsetY + cellA.row * strideY + exportCellSize / 2;
      const bx = offsetX + cellB.col * strideX + exportCellSize / 2;
      const by = offsetY + cellB.row * strideY + exportCellSize / 2;
      if (cs.arrow) {
        const dx = bx - ax; const dy = by - ay;
        const len = Math.sqrt(dx * dx + dy * dy);
        if (len < 2) continue;
        const ux = dx / len; const uy = dy / len;
        const headLen = Math.min(10, len * 0.25);
        const sx = ax + ux * (len - headLen); const sy = ay + uy * (len - headLen);
        const px = -uy * headLen * 0.4;       const py =  ux * headLen * 0.4;
        lines.push(
          `    <line x1="${f(ax)}" y1="${f(ay)}" x2="${f(sx)}" y2="${f(sy)}"/>`,
          `    <polygon fill="${cs.color}" stroke="none" points="${f(bx)},${f(by)} ${f(sx + px)},${f(sy + py)} ${f(sx - px)},${f(sy - py)}"/>`,
        );
      } else {
        lines.push(`    <line x1="${f(ax)}" y1="${f(ay)}" x2="${f(bx)}" y2="${f(by)}"/>`);
      }
    }
    lines.push(`  </g>`);
  }

  // Blob mode — render circles with SVG filter instead of marks
  if (cfg.blobConfig?.enabled) {
    const blobR = exportCellSize * cfg.blobConfig.blobRadius;
    lines.push(`  <g filter="url(#blob-filter)">`);
    for (let i = 0; i < cfg.cells.length; i++) {
      const cell = cfg.cells[i];
      if (!cell || cfg.activeCells[cell.id] !== true) continue;
      const cx = offsetX + cell.col * strideX + exportCellSize / 2;
      const cy = offsetY + cell.row * strideY + exportCellSize / 2;
      lines.push(`    <circle cx="${f(cx)}" cy="${f(cy)}" r="${f(blobR)}" fill="${cfg.blobConfig.color}"/>`);
    }
    lines.push(`  </g>`);
  }

  // Merge mode — per-group circle elements with feGaussianBlur filter
  if (cfg.mergeConfig?.enabled && cfg.mergeGroups && cfg.mergeGroups.length > 0 && cfg.cellsById) {
    const merge = cfg.mergeConfig;
    const mergeR = exportCellSize * merge.blobRadius;
    for (let gi = 0; gi < cfg.mergeGroups.length; gi++) {
      const group: string[] = cfg.mergeGroups[gi]!;
      lines.push(`  <g filter="url(#merge-filter-${gi})">`);
      for (let ci = 0; ci < group.length; ci++) {
        const cellId = group[ci]!;
        const cell = cfg.cellsById[cellId];
        if (!cell || cfg.activeCells[cellId] !== true) continue;
        const cx = offsetX + cell.col * strideX + exportCellSize / 2;
        const cy = offsetY + cell.row * strideY + exportCellSize / 2;
        lines.push(`    <circle cx="${f(cx)}" cy="${f(cy)}" r="${f(mergeR)}" fill="${merge.color}"/>`);
      }
      lines.push(`  </g>`);
    }
  }

  if (!cfg.blobConfig?.enabled) for (let i = 0; i < cfg.cells.length; i++) {
    const cell = cfg.cells[i];
    if (!cell) continue;
    if (cfg.activeCells[cell.id] !== true) continue;
    // Skip cells rendered by merge mode
    if (cfg.mergeConfig?.enabled && cfg.mergedCellIds?.has(cell.id)) continue;

    const cellX = offsetX + cell.col * strideX + inset;
    const cellY = offsetY + cell.row * strideY + inset;
    const cx = cellX + s / 2;
    const cy = cellY + s / 2;

    const fieldVal = i < cfg.fieldValues.length ? (cfg.fieldValues[i] ?? 0) : 0;

    const base_scale = cfg.formulaScaleValues && i < cfg.formulaScaleValues.length
      ? Math.max(1, (cfg.formulaScaleValues[i] ?? 0) * exportCellSize)
      : Math.max(1, resolveSize(cfg.sizeMode, cfg.sizeConfig, fieldVal, 1.0) * exportCellSize);

    const g = cfg.markGeometryConfig;
    _scratchGeom.base_scale  = base_scale;
    _scratchGeom.width       = g.width;
    _scratchGeom.height      = g.height;
    _scratchGeom.length      = resolveMapping(cfg.dashLengthMode, g.length, cfg.dashLengthConfig, fieldVal);
    _scratchGeom.thickness   = resolveMapping(cfg.dashThicknessMode, g.thickness, cfg.dashThicknessConfig, fieldVal);
    _scratchGeom.aspect_ratio = g.aspect_ratio;
    _scratchGeom.head_size   = g.head_size;
    _scratchGeom.tail_size   = g.tail_size;
    _scratchGeom.cap_mode    = g.cap_mode;
    _scratchDash.cap = cfg.markOptions.cap;

    const resolvedColor = resolveColor(
      cfg.colorMode,
      fieldVal,
      cfg.primaryColor,
      cfg.gradient,
      cfg.paletteStops,
    );
    const color = cfg.cellColors?.[cell.id] ?? resolvedColor;

    const rot = cfg.formulaRotationValues && i < cfg.formulaRotationValues.length
      ? (cfg.formulaRotationValues[i] ?? 0)
      : (isFlowNoise ? fieldVal * 360 : cfg.rotation);

    const op = cfg.formulaOpacityValues && i < cfg.formulaOpacityValues.length
      ? (cfg.formulaOpacityValues[i] ?? cfg.opacity)
      : cfg.opacity;

    const repCfg = cfg.repeatConfig ?? _noRepeat;
    const trCfg  = cfg.transformConfig ?? _noTransform;
    const noiseVal = cfg.noiseValues && i < cfg.noiseValues.length ? cfg.noiseValues[i] : 0;
    const origX = cfg.originX ?? 0.5;
    const origY = cfg.originY ?? 0.5;

    const instCount = computeRepeat(
      cx, cy, repCfg, _instancePool,
      rot, _scratchGeom.base_scale, op, color,
      _scratchGeom.length, _scratchGeom.thickness,
    );

    for (let j = 0; j < instCount; j++) {
      const inst = _instancePool[j]!;
      computeTransform(inst, j, instCount, cell.nx, cell.ny, fieldVal, noiseVal ?? 0, origX, origY, trCfg);

      // Per-instance scratch updates
      _scratchGeom.base_scale = Math.max(1, inst.scale);
      _scratchGeom.length     = inst.length;
      _scratchGeom.thickness  = inst.thickness;
      const instColor = inst.colorOffset !== 0
        ? resolveColor(cfg.colorMode, Math.max(0, Math.min(1, fieldVal + inst.colorOffset)), cfg.primaryColor, cfg.gradient, cfg.paletteStops)
        : inst.color;
      const instOp = inst.opacity;
      const instRot = inst.rotation;
      const instX = inst.x;
      const instY = inst.y;

      // Build transform attribute — translate + rotate (never bake into shape coords)
      const tf =
        instRot !== 0
          ? `translate(${f(instX)},${f(instY)}) rotate(${f(instRot)})`
          : `translate(${f(instX)},${f(instY)})`;

      const bs  = _scratchGeom.base_scale;
      const cap = _scratchDash.cap;

      switch (cfg.markType) {

      // ── Point family ──────────────────────────────────────────────────────

      case 'dot': {
        const r = bs / 2;
        lines.push(
          `  <circle r="${f(r)}" fill="${instColor}" opacity="${f(instOp)}" transform="${tf}"/>`,
        );
        break;
      }

      case 'ellipse': {
        const rx = Math.max(0.5, (_scratchGeom.width  * bs) / 2);
        const ry = Math.max(0.5, (_scratchGeom.height * bs) / 2);
        lines.push(
          `  <ellipse rx="${f(rx)}" ry="${f(ry)}" fill="${instColor}" opacity="${f(instOp)}" transform="${tf}"/>`,
        );
        break;
      }

      case 'pixel': {
        const hw = (_scratchGeom.width  * bs) / 2;
        const hh = (_scratchGeom.height * bs) / 2;
        lines.push(
          `  <rect x="${f(-hw)}" y="${f(-hh)}" width="${f(_scratchGeom.width * bs)}" height="${f(_scratchGeom.height * bs)}"` +
          ` fill="${instColor}" opacity="${f(instOp)}" transform="${tf}"/>`,
        );
        break;
      }

      // ── Line family ───────────────────────────────────────────────────────

      case 'dash':
      case 'long-dash': {
        const len  = _scratchGeom.length * bs;
        const half = len / 2;
        lines.push(
          `  <line x1="${f(-half)}" y1="0" x2="${f(half)}" y2="0"` +
          ` stroke="${instColor}" stroke-width="${f(_scratchGeom.thickness)}"` +
          ` stroke-linecap="${cap}" opacity="${f(instOp)}" transform="${tf}"/>`,
        );
        break;
      }

      case 'bar': {
        const w = _scratchGeom.length * bs;
        const h = _scratchGeom.thickness;
        lines.push(
          `  <rect x="${f(-w / 2)}" y="${f(-h / 2)}" width="${f(w)}" height="${f(h)}"` +
          ` fill="${instColor}" opacity="${f(instOp)}" transform="${tf}"/>`,
        );
        break;
      }

      case 'tapered-bar': {
        const len = _scratchGeom.length * bs;
        const hl  = len / 2;
        const hw  = (_scratchGeom.head_size * bs) / 2;
        const tw  = (_scratchGeom.tail_size * bs) / 2;
        const pts =
          `${f(-hl)},${f(-hw)} ` +
          `${f(hl)},${f(-tw)} ` +
          `${f(hl)},${f(tw)} ` +
          `${f(-hl)},${f(hw)}`;
        lines.push(
          `  <polygon points="${pts}" fill="${instColor}" opacity="${f(instOp)}" transform="${tf}"/>`,
        );
        break;
      }

      case 'arrow': {
        const len      = _scratchGeom.length * bs;
        const halfLen  = len / 2;
        const headW    = _scratchGeom.head_size * bs;
        const headLen  = headW * 1.5;
        const shaftEnd = halfLen - headLen;
        const pts      =
          `${f(halfLen)},0 ` +
          `${f(shaftEnd)},${f(-headW)} ` +
          `${f(shaftEnd)},${f(headW)}`;
        lines.push(
          `  <line x1="${f(-halfLen)}" y1="0" x2="${f(shaftEnd)}" y2="0"` +
          ` stroke="${instColor}" stroke-width="${f(_scratchGeom.thickness)}"` +
          ` stroke-linecap="${cap}" opacity="${f(instOp)}" transform="${tf}"/>`,
        );
        lines.push(
          `  <polygon points="${pts}" fill="${instColor}" opacity="${f(instOp)}" transform="${tf}"/>`,
        );
        break;
      }

      // ── Polygon family ────────────────────────────────────────────────────

      case 'triangle': {
        const r = bs / 2;
        const pts =
          `0,${f(-r)} ` +
          `${f(r * 0.866)},${f(r * 0.5)} ` +
          `${f(-r * 0.866)},${f(r * 0.5)}`;
        lines.push(
          `  <polygon points="${pts}" fill="${instColor}" opacity="${f(instOp)}" transform="${tf}"/>`,
        );
        break;
      }

      case 'diamond': {
        const h = bs / 2;
        const pts =
          `0,${f(-h)} ` +
          `${f(h)},0 ` +
          `0,${f(h)} ` +
          `${f(-h)},0`;
        lines.push(
          `  <polygon points="${pts}" fill="${instColor}" opacity="${f(instOp)}" transform="${tf}"/>`,
        );
        break;
      }

      case 'hexagon': {
        // Pointy-top hexagon. Vertices: angle i*(π/3), using sin for x and -cos for y.
        const r = bs / 2;
        const verts: string[] = [];
        for (let vi = 0; vi < 6; vi++) {
          const angle = (vi * Math.PI) / 3;
          verts.push(`${f(r * Math.sin(angle))},${f(-r * Math.cos(angle))}`);
        }
        lines.push(
          `  <polygon points="${verts.join(' ')}" fill="${instColor}" opacity="${f(instOp)}" transform="${tf}"/>`,
        );
        break;
      }

      // ── Composite family ──────────────────────────────────────────────────

      case 'corner-pair': {
        const leg = _scratchGeom.length * bs;
        lines.push(
          `  <path d="M0,0 L${f(leg)},0 M0,0 L0,${f(-leg)}"` +
          ` stroke="${instColor}" stroke-width="${f(_scratchGeom.thickness)}"` +
          ` stroke-linecap="${cap}" fill="none" opacity="${f(instOp)}" transform="${tf}"/>`,
        );
        break;
      }

      case 'cross': {
        const arm = (_scratchGeom.length * bs) / 2;
        lines.push(
          `  <path d="M${f(-arm)},0 L${f(arm)},0 M0,${f(-arm)} L0,${f(arm)}"` +
          ` stroke="${instColor}" stroke-width="${f(_scratchGeom.thickness)}"` +
          ` stroke-linecap="${cap}" fill="none" opacity="${f(instOp)}" transform="${tf}"/>`,
        );
        break;
      }

      case 'stem': {
        const sl = bs;
        const sw = _scratchGeom.thickness;
        const cw = _scratchGeom.head_size;
        const ch = _scratchGeom.tail_size;
        const cm = _scratchGeom.cap_mode ?? 'both';
        const gParts: string[] = [
          `    <rect x="${f(-sw / 2)}" y="${f(-sl / 2)}" width="${f(sw)}" height="${f(sl)}"/>`,
        ];
        if (cm === 'both' || cm === 'top') {
          gParts.push(
            `    <rect x="${f(-cw / 2)}" y="${f(-sl / 2 - ch)}" width="${f(cw)}" height="${f(ch)}"/>`,
          );
        }
        if (cm === 'both' || cm === 'bottom') {
          gParts.push(
            `    <rect x="${f(-cw / 2)}" y="${f(sl / 2)}" width="${f(cw)}" height="${f(ch)}"/>`,
          );
        }
        lines.push(`  <g transform="${tf}" fill="${instColor}" opacity="${f(instOp)}">`);
        for (const part of gParts) lines.push(part);
        lines.push(`  </g>`);
        break;
      }
    } // end switch
    } // end for j (repeat instances)
  }

  // ── Text overlay (optional) ───────────────────────────────────────────────
  if (cfg.textOverlayConfig?.visible && cfg.textOverlayConfig.content.trim()) {
    const ov = cfg.textOverlayConfig;
    const tx = offsetX + ov.positionX * gridW;
    const ty = offsetY + ov.positionY * gridH;  // gridH/gridW/offsetX/offsetY already in scope
    const textAnchor = ov.alignment === 'center' ? 'middle'
      : ov.alignment === 'right' ? 'end' : 'start';
    lines.push(
      `  <text` +
        ` x="${f(tx)}" y="${f(ty)}"` +
        ` font-family="${ov.font}"` +
        ` font-weight="${ov.weight}"` +
        ` font-size="${f(ov.fontSize)}"` +
        ` fill="${ov.color}"` +
        ` opacity="${f(ov.opacity)}"` +
        ` text-anchor="${textAnchor}"` +
        ` dominant-baseline="hanging"` +
      `>${ov.content}</text>`,
    );
  }

  lines.push('</svg>');
  return lines.join('\n');
}
