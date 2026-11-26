/**
 * SplitText's line mode, the pure part: words grouped into the lines the browser laid them out
 * on, given each word's top. A word lower than the one before starts a new line.
 */
export function groupLines(words: string[], tops: number[]): string[] {
  const lines: string[] = [];
  let line = '';
  let top = Number.NaN;
  for (let i = 0; i < words.length; i++) {
    const t = tops[i] ?? top;
    if (line && t > top + 1) {
      lines.push(line);
      line = '';
    }
    line = line ? `${line} ${words[i]}` : words[i]!;
    top = t;
  }
  if (line) lines.push(line);
  return lines;
}
