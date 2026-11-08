export type Side = 'right' | 'left' | 'below' | 'above';

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

const OPPOSITE: Record<Side, Side> = { right: 'left', left: 'right', below: 'above', above: 'below' };
const ALL: Side[] = ['right', 'left', 'below', 'above'];

/**
 * Where a popover of size w×h goes beside a target: the preferred side if it fits there,
 * else the opposite side, else any side that fits, else the preferred side anyway. It's
 * centred on the target along that side and kept `edge` px inside the viewport.
 */
export function placePopover(
  target: Box,
  w: number,
  h: number,
  viewport: { width: number; height: number },
  prefer: Side,
  gap = 12,
  edge = 8,
): { left: number; top: number; side: Side } {
  const room: Record<Side, number> = {
    right: viewport.width - (target.left + target.width) - gap - edge,
    left: target.left - gap - edge,
    below: viewport.height - (target.top + target.height) - gap - edge,
    above: target.top - gap - edge,
  };
  const fits = (s: Side) => room[s] >= (s === 'left' || s === 'right' ? w : h);
  const order = [prefer, OPPOSITE[prefer], ...ALL.filter((s) => s !== prefer && s !== OPPOSITE[prefer])];
  const side = order.find(fits) ?? prefer;

  const clampX = (x: number) => Math.max(edge, Math.min(x, viewport.width - w - edge));
  const clampY = (y: number) => Math.max(edge, Math.min(y, viewport.height - h - edge));
  const centreX = target.left + target.width / 2 - w / 2;
  const centreY = target.top + target.height / 2 - h / 2;

  switch (side) {
    case 'right': return { side, left: clampX(target.left + target.width + gap), top: clampY(centreY) };
    case 'left': return { side, left: clampX(target.left - gap - w), top: clampY(centreY) };
    case 'below': return { side, left: clampX(centreX), top: clampY(target.top + target.height + gap) };
    case 'above': return { side, left: clampX(centreX), top: clampY(target.top - gap - h) };
  }
}
