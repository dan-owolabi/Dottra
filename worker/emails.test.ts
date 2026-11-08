import { describe, expect, it } from 'vitest';
import { changeEmail, escapeHtml, existingAccount, resetPassword, verificationCode, verifyEmail } from './emails';

const URL_WITH_QUERY = 'https://dottra.app/api/auth/verify-email?token=a.b.c&callbackURL=%2Fprojects';

describe('account emails', () => {
  it.each([
    ['verify', verifyEmail(URL_WITH_QUERY)],
    ['reset', resetPassword(URL_WITH_QUERY)],
    ['change email', changeEmail(URL_WITH_QUERY, 'new@example.com')],
    ['existing account', existingAccount(URL_WITH_QUERY)],
  ])('%s: link in the button, the fallback and the text version', (_, email) => {
    const href = escapeHtml(URL_WITH_QUERY);
    expect(email.secret).toBe(URL_WITH_QUERY);
    expect(email.html.split(`href="${href}"`).length - 1).toBe(2);
    expect(email.text).toContain(URL_WITH_QUERY);
    expect(email.subject.length).toBeGreaterThan(0);
  });

  it('code email: the code in the subject, the card and the text, and no link', () => {
    const email = verificationCode('482913', 'https://dottra.app');
    expect(email.subject).toBe('482913 is your Dottra code');
    expect(email.secret).toBe('482913');
    expect(email.html).toContain('>482913</td>');
    expect(email.text).toContain('482913');
    expect(email.html).not.toContain('<a href');
    expect(email.html).toContain('<img src="https://dottra.app/email/logo.png"');
  });

  it('escapes the code', () => {
    expect(verificationCode('<b>1</b>', 'https://dottra.app').html).not.toContain('<b>1</b>');
  });

  it('shows the logo from the app the link points at', () => {
    expect(verifyEmail(URL_WITH_QUERY).html).toContain('<img src="https://dottra.app/email/logo.png"');
    expect(verifyEmail('http://localhost:5173/api/auth/verify-email?token=x').html).toContain('src="http://localhost:5173/email/logo.png"');
  });

  it('escapes what comes from the user', () => {
    const email = changeEmail(URL_WITH_QUERY, '"><script>alert(1)</script>@x.com');
    expect(email.html).not.toContain('<script>');
    expect(email.html).toContain('&lt;script&gt;');
  });

  it('escapes &, <, >, quotes', () => {
    expect(escapeHtml(`a&b<c>"d'`)).toBe('a&amp;b&lt;c&gt;&quot;d&#39;');
  });
});
