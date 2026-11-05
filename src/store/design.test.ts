import { describe, expect, it } from 'vitest';
import LZString from 'lz-string';
import { useStore } from './index';
import { captureDesign, designToState, DESIGN_KEYS } from './design';
import { decodeDesign, designOfPreset, encodeDesign } from '../v2/cloud/designCodec';

describe('captureDesign / designToState', () => {
  it('loads back exactly what it captured', () => {
    const s = useStore.getState();
    s.setRows(12);
    s.setCols(9);
    s.activateCells(['r0c0', 'r3c4', 'r11c8']);
    s.setMarkType('hexagon');
    s.setPrimaryColor('#1a73e8');
    s.setGradient([{ position: 0, color: '#111111' }, { position: 1, color: '#eeeeee' }]);
    const before = captureDesign(useStore.getState());

    // Change everything, then load the captured design back
    s.setRows(30);
    s.setMarkType('dot');
    s.setPrimaryColor('#ff4800');
    useStore.setState(designToState(before));

    expect(captureDesign(useStore.getState())).toEqual(before);
    expect(Object.keys(useStore.getState().activeCells).sort()).toEqual(['r0c0', 'r11c8', 'r3c4']);
  });

  it('fills what older designs lack with defaults', () => {
    // A design saved before geometry, repeat, transform, network and text existed
    const old = { ...captureDesign(useStore.getState()) };
    for (const k of ['geometry', 'repeat', 'transform', 'network', 'text'] as const) delete old[k];
    const state = designToState(old);
    expect(state.geometryByType).toBeTruthy();
    expect(state.repeatConfig).toBeTruthy();
    expect(state.connections).toEqual([]);
  });
});

describe('designCodec', () => {
  it('round-trips a design', () => {
    const design = captureDesign(useStore.getState());
    expect(decodeDesign(encodeDesign(design))).toEqual(design);
  });

  it('rejects what is not a usable design', () => {
    expect(decodeDesign('not lz at all')).toBeNull();
    expect(decodeDesign(LZString.compressToEncodedURIComponent(JSON.stringify({ grid: {} })))).toBeNull();
    expect(decodeDesign(LZString.compressToEncodedURIComponent('[1,2,3]'))).toBeNull();
  });

  it('separates a preset into its design', () => {
    const design = captureDesign(useStore.getState());
    const preset = { ...design, id: 'p1', name: 'Rings', category: 'Radial', createdAt: 1, thumbnail: 'data:image/jpeg;base64,AA==' };
    expect(designOfPreset(preset)).toEqual(design);
  });
});

describe('DESIGN_KEYS', () => {
  it('lists exactly the store keys captureDesign reads, except play/pause', () => {
    const read = new Set<string>();
    // Network and text are read only when present: include both so every branch runs
    const base = useStore.getState();
    const state = { ...base, connections: ['r0c0-r0c1'], maskConfig: { ...base.maskConfig, text: 'A' } };
    const spy = new Proxy(state, { get: (target, key, recv) => { if (typeof key === 'string') read.add(key); return Reflect.get(target, key, recv); } });
    captureDesign(spy);
    read.delete('isPlaying');
    expect([...read].sort()).toEqual([...DESIGN_KEYS].sort());
  });
});
