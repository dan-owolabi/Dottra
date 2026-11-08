import { describe, expect, it } from 'vitest';
import { changeEmail, escapeHtml, existingAccount, resetPassword, verifyEmail } from './emails';

const URL_WITH_QUERY = 'https://dottra.app/api/auth/verify-email?token=a.b.c&callbackURL=%2Fprojects';

describe('account emails', () => {
  it.each([
    ['verify', verifyEmail(URL_WITH_QUERY)],
    ['reset', resetPassword(URL_WITH_QUERY)],
    ['change email', changeEmail(URL_WITH_QUERY, 'new@example.com')],
    ['existing account', existingAccount(URL_WITH_QUERY)],
  ])('%s: link in the button, the fallback and the text version', (_, email) => {
    const href = escapeHtml(URL_WITH_QUERY);
    expect(email.link).toBe(URL_WITH_QUERY);
    expect(email.html.split(`href="${href}"`).length - 1).toBe(2);
    expect(email.text).toContain(URL_WITH_QUERY);
    expect(email.subject.length).toBeGreaterThan(0);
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
