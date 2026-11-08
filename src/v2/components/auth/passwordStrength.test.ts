import { describe, expect, it } from 'vitest';
import { passwordStrength } from './passwordStrength';

describe('passwordStrength', () => {
  it.each([
    ['', ''],
    ['abc', 'Weak'],            // under 8
    ['abcdefgh', 'Weak'],       // one kind
    ['password1', 'Weak'],      // a known word
    ['abcd1234', 'Weak'],       // runs
    ['sunset42', 'Weak'],       // two kinds
    ['Sunset42x', 'Fair'],      // three kinds
    ['Sunset42!', 'Good'],      // four kinds
    ['Sunset42!harbour', 'Strong'],
    ['correct horse battery staple', 'Good'], // long, lower + symbol
  ])('%s → %s', (pw, label) => {
    expect(passwordStrength(pw).label).toBe(label);
  });
});
