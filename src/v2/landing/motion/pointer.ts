import { useEffect, useRef } from 'react';
import { damp } from './smoothScroll';
import { addTick, finePointer, reducedMotion, wake } from './ticker';

/** How fast a pointer effect catches the pointer, and lets go of it, per second */
const RATE = 12;

/**
 * Something that leans toward the pointer while it's over the element, and eases back when it
 * leaves (the magnetic buttons, the tilting tiles). `aim` turns the pointer into two values,
 * from the element's box without the effect's own offset (`a`, `b` are where it is now); `paint`
 * writes them as a transform. Both ease on the shared ticker. Only for fine pointers, and off
 * when motion is reduced.
 */
export function usePointerEase<T extends HTMLElement>(
  aim: (x: number, y: number, box: DOMRect, a: number, b: number) => [number, number],
  paint: (el: T, a: number, b: number) => void,
) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !finePointer() || reducedMotion()) return;
    let a = 0;
    let b = 0;
    let toA = 0;
    let toB = 0;
    let still = true;
    const move = (e: PointerEvent) => {
      [toA, toB] = aim(e.clientX, e.clientY, el.getBoundingClientRect(), a, b);
      still = false;
      wake();
    };
    const leave = () => {
      toA = 0;
      toB = 0;
      still = false;
      wake();
    };
    const removeTick = addTick((_now, dt) => {
      if (still) return false;
      a = damp(a, toA, dt, RATE);
      b = damp(b, toB, dt, RATE);
      if (Math.abs(a - toA) < 0.01 && Math.abs(b - toB) < 0.01) {
        a = toA;
        b = toB;
        still = true;
      }
      paint(el, a, b);
      return !still;
    });
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      removeTick();
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
      el.style.transform = '';
    };
  }, [aim, paint]);
  return ref;
}
