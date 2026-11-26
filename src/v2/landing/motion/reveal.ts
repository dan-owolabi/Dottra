/**
 * Reveals that play once, as ScrollTrigger's `once` does: every `[data-reveal]` element in the root
 * is watched by one IntersectionObserver and gets `data-shown` when it's 10% into the window, then
 * is let go. The motion itself is CSS (landing.css): opacity and transform, hidden only once the
 * page has the `motion-on` class, so content shows if this never runs.
 *
 * Elements that arrive together play as a wave: each is `--d` later than the one before it in
 * the page, by its `data-stagger` (ms; 80 by default). Lines and other children read `--d` too.
 */
export const STAGGER_MS = 80;

/** Each element's delay in a batch that arrived together, in page order */
export function waveDelays(staggers: number[]) {
  const delays: number[] = [];
  let at = 0;
  for (let i = 0; i < staggers.length; i++) {
    delays.push(at);
    at += staggers[i]!;
  }
  return delays;
}

const inPageOrder = (a: Element, b: Element) =>
  a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;

export function startReveals(root: Element): () => void {
  const observer = new IntersectionObserver((entries) => {
    const arrived = entries.filter((e) => e.isIntersecting).map((e) => e.target).sort(inPageOrder);
    const delays = waveDelays(arrived.map((el) => Number((el as HTMLElement).dataset.stagger) || STAGGER_MS));
    arrived.forEach((el, i) => {
      (el as HTMLElement).style.setProperty('--d', `${delays[i]}ms`);
      el.setAttribute('data-shown', '');
      observer.unobserve(el);
    });
  }, { rootMargin: '0px 0px -10% 0px' });
  root.querySelectorAll('[data-reveal]').forEach((el) => observer.observe(el));
  return () => observer.disconnect();
}
