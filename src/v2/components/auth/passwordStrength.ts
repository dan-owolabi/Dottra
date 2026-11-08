export type Strength = { score: 0 | 1 | 2 | 3 | 4; label: '' | 'Weak' | 'Fair' | 'Good' | 'Strong' };

/** Better Auth's default minimum (emailAndPassword.minPasswordLength) */
export const MIN_PASSWORD = 8;

/**
 * A quick strength read for the sign-up meter: length first, then variety
 * (lower, upper, digits, symbols), with obvious patterns pulled down.
 * Below the minimum length is always Weak. Empty is no score.
 */
export function passwordStrength(password: string): Strength {
  if (!password) return { score: 0, label: '' };
  if (password.length < MIN_PASSWORD) return { score: 1, label: 'Weak' };

  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((re) => re.test(password)).length;
  let points = kinds + (password.length >= 12 ? 1 : 0) + (password.length >= 16 ? 1 : 0);

  // Repeats ("aaaa") and runs ("1234", "abcd") are easy to guess
  if (/(.)\1{2,}/.test(password)) points -= 1;
  if (/(?:0123|1234|2345|3456|4567|5678|6789|abcd|bcde|qwer|asdf|password)/i.test(password)) points -= 1;

  if (points <= 2) return { score: 1, label: 'Weak' };
  if (points === 3) return { score: 2, label: 'Fair' };
  if (points === 4) return { score: 3, label: 'Good' };
  return { score: 4, label: 'Strong' };
}
