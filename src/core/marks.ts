// Mark draw functions — pure, reused by all renderers.
// Every mark is centred at (x, y). Rotation and opacity applied via save/restore.
// No allocations inside drawMark — all math is inline.

export type MarkType =
  // Point family
  | 'dot' | 'ellipse' | 'pixel'
  // Line family
  | 'dash' | 'long-dash' | 'bar' | 'tapered-bar' | 'arrow'
  // Polygon family
  | 'triangle' | 'diamond' | 'hexagon'
  // Composite family
  | 'corner-pair' | 'cross' | 'stem';

export type MarkFamily = 'point' | 'line' | 'polygon' | 'composite';

export const MARK_FAMILIES: Record<MarkFamily, MarkType[]> = {
  point:     ['dot', 'ellipse', 'pixel'],
  line:      ['dash', 'long-dash', 'bar', 'tapered-bar', 'arrow'],
  polygon:   ['triangle', 'diamond', 'hexagon'],
  composite: ['corner-pair', 'cross', 'stem'],
};

export function markFamily(type: MarkType): MarkFamily {
  for (const [fam, types] of Object.entries(MARK_FAMILIES) as [MarkFamily, MarkType[]][]) {
    if (types.includes(type)) return fam;
  }
  return 'point';
}

/**
 * Per-call resolved geometry passed to drawMark.
 * All values are fully resolved (field mapping applied) before calling drawMark.
 * No lookups inside drawMark — only arithmetic.
 *
 * base_scale = resolved px from sizeMode/sizeConfig (replaces old `size` param).
 * final_width  = width  * base_scale
 * final_height = height * base_scale
 * final_length = length * base_scale
 * thickness stays in px (not multiplied by base_scale).
 */
export interface MarkGeometry {
  base_scale:   number; // replaces old `size` — resolved px from sizeMode/sizeConfig
  width:        number; // width multiplier  (final_width  = width  * base_scale)
  height:       number; // height multiplier (final_height = height * base_scale)
  length:       number; // length multiplier (final_length = length * base_scale)
  thickness:    number; // stroke width in px (NOT multiplied by base_scale)
  aspect_ratio: number; // height/width for ellipse; 1.0 = circle
  head_size:    number; // head half-width multiplier for tapered-bar; cap_width in px for stem
  tail_size:    number; // tail half-width multiplier for tapered-bar (0 = point); cap_height in px for stem
  cap_mode?:    'both' | 'top' | 'bottom' | 'none'; // stem only: which caps to render
}

/** Legacy options — only `cap` is used by drawMark. length/thickness live in MarkGeometry. */
export interface DashOptions {
  length: number;      // deprecated — use geometry.length
  thickness: number;   // deprecated — use geometry.thickness
  cap: 'round' | 'square' | 'butt';
}

const TWO_PI = Math.PI * 2;

/**
 * Draw a single mark centred at (x, y).
 * ctx.save() / ctx.restore() wrap all transforms — nothing leaks between calls.
 * color: resolved hex string (e.g. '#ffffff') — caller computes per cell.
 * geometry: fully-resolved per-call struct (zero lookups inside this function).
 * options: only options.cap is used (for stroke-based marks).
 */
export function drawMark(
  ctx: CanvasRenderingContext2D,
  type: MarkType,
  x: number,
  y: number,
  geometry: MarkGeometry,
  rotation: number,
  opacity: number,
  options: DashOptions,
  color: string,
): void {
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.translate(x, y);
  ctx.rotate((rotation * Math.PI) / 180);

  const bs = geometry.base_scale;

  switch (type) {

    // ── Point family ────────────────────────────────────────────────────────

    case 'dot': {
      ctx.beginPath();
      ctx.arc(0, 0, bs / 2, 0, TWO_PI);
      ctx.fillStyle = color;
      ctx.fill();
      break;
    }

    case 'ellipse': {
      const rx = (geometry.width  * bs) / 2;
      const ry = (geometry.height * bs) / 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, TWO_PI);
      ctx.fillStyle = color;
      ctx.fill();
      break;
    }

    case 'pixel': {
      const hw = (geometry.width  * bs) / 2;
      const hh = (geometry.height * bs) / 2;
      ctx.fillStyle = color;
      ctx.fillRect(-hw, -hh, geometry.width * bs, geometry.height * bs);
      break;
    }

    // ── Line family ─────────────────────────────────────────────────────────

    case 'dash':
    case 'long-dash': {
      const len = geometry.length * bs;
      ctx.strokeStyle = color;
      ctx.lineWidth = geometry.thickness;
      ctx.lineCap = options.cap;
      ctx.beginPath();
      ctx.moveTo(-len / 2, 0);
      ctx.lineTo( len / 2, 0);
      ctx.stroke();
      break;
    }

    case 'bar': {
      const w = geometry.length * bs;
      const h = geometry.height * bs;  // height is a proportion of base_scale, same as length
      ctx.fillStyle = color;
      ctx.fillRect(-w / 2, -h / 2, w, h);
      break;
    }

    case 'tapered-bar': {
      const len = geometry.length * bs;
      const hw  = (geometry.head_size * bs) / 2; // half-width at head (left)
      const tw  = (geometry.tail_size * bs) / 2; // half-width at tail (right)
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

    case 'arrow': {
      // Horizontal arrow pointing right. Shaft + filled triangular arrowhead.
      const len      = geometry.length * bs;
      const halfLen  = len / 2;
      const headW    = geometry.head_size * bs;   // arrowhead half-width (perpendicular)
      const headLen  = headW * 1.5;               // arrowhead depth along axis
      const shaftEnd = halfLen - headLen;
      ctx.strokeStyle = color;
      ctx.lineWidth   = geometry.thickness;
      ctx.lineCap     = options.cap;
      // Shaft
      ctx.beginPath();
      ctx.moveTo(-halfLen, 0);
      ctx.lineTo(shaftEnd, 0);
      ctx.stroke();
      // Arrowhead (filled triangle)
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(halfLen,       0);
      ctx.lineTo(shaftEnd, -headW);
      ctx.lineTo(shaftEnd,  headW);
      ctx.closePath();
      ctx.fill();
      break;
    }

    // ── Polygon family ───────────────────────────────────────────────────────

    case 'triangle': {
      // Equilateral triangle, pointing up. Circumradius = bs / 2.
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
      // Regular hexagon, pointy-top. Circumradius = bs / 2.
      const r = bs / 2;
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3; // 0°, 60°, 120°, 180°, 240°, 300°
        const vx = r * Math.sin(angle);
        const vy = -r * Math.cos(angle);
        if (i === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }

    // ── Composite family ─────────────────────────────────────────────────────

    case 'corner-pair': {
      // L-bracket centred at origin. Bounding box = leg × leg, centred on (0,0).
      // At rotation=0: top-right bracket (─┐). Rotate 90° for └, 180° for ┌, 270° for ┘.
      const leg = geometry.length * bs;
      ctx.strokeStyle = color;
      ctx.lineWidth = geometry.thickness;
      ctx.lineCap = options.cap;
      ctx.beginPath();
      ctx.moveTo(-leg / 2, -leg / 2);  // top-left
      ctx.lineTo( leg / 2, -leg / 2);  // → top-right (horizontal leg)
      ctx.lineTo( leg / 2,  leg / 2);  // ↓ bottom-right (vertical leg)
      ctx.stroke();
      break;
    }

    case 'cross': {
      // Two perpendicular lines centred at origin.
      const arm = (geometry.length * bs) / 2;
      ctx.strokeStyle = color;
      ctx.lineWidth = geometry.thickness;
      ctx.lineCap = options.cap;
      ctx.beginPath();
      ctx.moveTo(-arm, 0);
      ctx.lineTo( arm, 0);
      ctx.moveTo(0, -arm);
      ctx.lineTo(0,  arm);
      ctx.stroke();
      break;
    }

    case 'stem': {
      // Three filled rectangles: vertical stem + optional top/bottom caps.
      // All dimensions are proportions of base_scale — scales with cell size.
      // All coordinates are relative to the mark centre (0, 0).
      const sl = bs;                              // stem_length = base_scale
      const sw = geometry.thickness * bs;        // stem width — proportion of bs
      const cw = geometry.head_size * bs;        // cap width — proportion of bs
      const ch = geometry.tail_size * bs;        // cap height — proportion of bs
      const cm = geometry.cap_mode ?? 'both';
      ctx.fillStyle = color;
      // 1. Stem rectangle
      ctx.fillRect(-sw / 2, -sl / 2, sw, sl);
      // 2. Top cap
      if (cm === 'both' || cm === 'top') {
        ctx.fillRect(-cw / 2, -sl / 2 - ch, cw, ch);
      }
      // 3. Bottom cap
      if (cm === 'both' || cm === 'bottom') {
        ctx.fillRect(-cw / 2, sl / 2, cw, ch);
      }
      break;
    }
  }

  ctx.restore();
}
