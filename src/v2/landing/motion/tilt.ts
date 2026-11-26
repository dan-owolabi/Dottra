import { usePointerEase } from './pointer';

/** The most a tile leans, in degrees */
const LEAN = 3;

/** The pointer's place across the tile, from -1 to 1 each way, as a lean toward it */
const aim = (x: number, y: number, box: DOMRect): [number, number] => [
  -((y - box.top) / box.height - 0.5) * 2 * LEAN,
  ((x - box.left) / box.width - 0.5) * 2 * LEAN,
];
const paint = (el: HTMLElement, a: number, b: number) => {
  el.style.transform = a || b ? `perspective(900px) rotateX(${a}deg) rotateY(${b}deg)` : '';
};

/**
 * A tile that leans toward the pointer, at most 3° each way, and settles flat when it leaves.
 * Put it on an element inside the one that's revealed, so the two transforms don't meet.
 */
export function useTilt<T extends HTMLElement>() {
  return usePointerEase<T>(aim, paint);
}
