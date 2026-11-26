import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { groupLines } from './split';

/**
 * A heading's text split into its lines, each rising from behind its own edge when the heading
 * is revealed (SplitText's line mode; the motion is `.line` / `.line-in` in landing.css, played by
 * `data-reveal="lines"` on the heading). The words are also laid out, unseen, in a layer over the
 * lines at the same width, and read again whenever that width changes, so the lines always match
 * the wrap (text-balance included). Until the fonts load, and without JS, the text shows as it is.
 * The pieces are hidden from screen readers; give the heading `aria-label={text}`.
 */
export function Lines({ text }: { text: string }) {
  const words = useMemo(() => text.split(' '), [text]);
  const measure = useRef<HTMLSpanElement>(null);
  const [lines, setLines] = useState<string[] | null>(null);

  useEffect(() => {
    const box = measure.current;
    if (!box) return;
    let alive = true;
    let sizes: ResizeObserver | null = null;
    const split = () => {
      const tops: number[] = [];
      for (const word of box.querySelectorAll<HTMLElement>('[data-word]')) tops.push(word.offsetTop);
      const next = groupLines(words, tops);
      setLines((prev) => (prev && prev.join('\n') === next.join('\n') ? prev : next));
    };
    void document.fonts.ready.then(() => {
      if (!alive) return;
      split();
      sizes = new ResizeObserver(split);
      sizes.observe(box);
    });
    return () => {
      alive = false;
      sizes?.disconnect();
    };
  }, [words]);

  return (
    <span className="relative block">
      <span aria-hidden="true" className="block">
        {lines
          ? lines.map((line, i) => (
            <span key={i} className="line whitespace-nowrap">
              <span className="line-in" style={{ '--line': i } as CSSProperties}>{line}</span>
            </span>
          ))
          : text}
      </span>
      <span ref={measure} aria-hidden="true" className="absolute inset-x-0 top-0 invisible pointer-events-none select-none">
        {words.map((word, i) => (
          <Fragment key={i}>
            {i > 0 && ' '}
            <span data-word="">{word}</span>
          </Fragment>
        ))}
      </span>
    </span>
  );
}
