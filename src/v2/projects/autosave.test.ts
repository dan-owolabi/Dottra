import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAutosave, type AutosaveDeps } from './autosave';

function setup(save: AutosaveDeps['save'] = async () => {}) {
  const states: string[] = [];
  const deps = {
    save: vi.fn(save),
    data: vi.fn(() => 'design'),
    thumbnail: vi.fn(() => 'data:image/jpeg;base64,AA=='),
    setState: (s: string) => { states.push(s); },
    now: () => Date.now(),
  };
  return { saver: createAutosave(deps), deps, states };
}

describe('autosave', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('saves once, a second after a burst of changes', async () => {
    const { saver, deps, states } = setup();
    saver.changed(); await vi.advanceTimersByTimeAsync(400);
    saver.changed(); await vi.advanceTimersByTimeAsync(400);
    saver.changed();
    expect(deps.save).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1000);
    expect(deps.save).toHaveBeenCalledTimes(1);
    expect(states.at(-1)).toBe('saved');
  });

  it('saves within 5 s even while changes keep coming', async () => {
    const { saver, deps } = setup();
    for (let i = 0; i < 12; i++) { saver.changed(); await vi.advanceTimersByTimeAsync(500); }
    expect(deps.save).toHaveBeenCalled();
  });

  it('saves changes made during a save right after it, as one more save', async () => {
    let finish!: () => void;
    const { saver, deps } = setup(() => new Promise<void>((r) => { finish = r; }));
    saver.changed();
    await vi.advanceTimersByTimeAsync(1000);
    expect(deps.save).toHaveBeenCalledTimes(1);
    saver.changed(); saver.changed();
    await vi.advanceTimersByTimeAsync(3000);
    expect(deps.save).toHaveBeenCalledTimes(1); // still one in flight
    finish();
    await vi.advanceTimersByTimeAsync(1000);
    expect(deps.save).toHaveBeenCalledTimes(2);
  });

  it('retries a failed save, then reports it', async () => {
    const { saver, deps, states } = setup(async () => { throw new Error('offline'); });
    saver.changed();
    await vi.advanceTimersByTimeAsync(1000 + 2000 + 5000 + 15_000);
    expect(deps.save).toHaveBeenCalledTimes(4);
    expect(states.at(-1)).toBe('error');
  });

  it('sends a thumbnail at most every 30 s, and always when leaving', async () => {
    const { saver, deps } = setup();
    saver.changed(); await vi.advanceTimersByTimeAsync(1000);
    saver.changed(); await vi.advanceTimersByTimeAsync(1000);
    expect(deps.save.mock.calls.map(([p]) => 'thumbnail' in p)).toEqual([true, false]);
    await saver.flush();
    expect(deps.save.mock.calls.at(-1)?.[0]).toHaveProperty('thumbnail');
  });

  it('flush on leaving does nothing when everything is saved', async () => {
    const { saver, deps } = setup();
    saver.changed(); await vi.advanceTimersByTimeAsync(1000);
    const calls = deps.save.mock.calls.length;
    expect(await saver.flush()).toBe(true);
    expect(deps.save.mock.calls.length).toBe(calls);
  });
});
