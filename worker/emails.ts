/**
 * The account emails. Table layout with inline styles (what email clients render reliably),
 * light theme only. Colours and radii are the light values of the design tokens in
 * src/v2/design-system/tokens.css. The logo is a PNG (public/email/logo.png, the brand lockup
 * at 3x) because Gmail strips SVG; it loads from the app's own origin, and its alt text reads
 * "Dottra" where images are blocked.
 */

export interface Email {
  subject: string;
  html: string;
  text: string;
  /** The one link the email is for (logged instead of sent in local dev) */
  link: string;
}

// Light theme tokens
const CANVAS = '#f6f6f6';
const SURFACE = '#ffffff';
const HAIRLINE = '#efeded';
const FG_STRONG = '#111111';
const FG_MUTED = '#666666';
const FG_SUBTLE = '#999999';
const ACCENT = '#ff4800';
const ON_ACCENT = '#ffffff';
const FONT = "'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";

const IGNORE = 'Didn’t ask for this? Ignore this email.';

// The lockup PNG is 338×72, shown at a third of that
const LOGO_PATH = '/email/logo.png';
const LOGO_WIDTH = 113;
const LOGO_HEIGHT = 24;

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const type = (size: number, line: number, weight: number, color: string) =>
  `font-family:${FONT};font-size:${size}px;line-height:${line}px;font-weight:${weight};color:${color};`;

interface Content {
  subject: string;
  heading: string;
  /** Plain text: escaped here */
  body: string;
  button: string;
  url: string;
  /** Plain text, e.g. when the link expires */
  note?: string;
}

function render({ subject, heading, body, button, url, note }: Content): Email {
  const href = escapeHtml(url);
  // Every link points at the app, so its origin is where the logo is served
  const logo = escapeHtml(new URL(LOGO_PATH, url).href);
  const footer = note ? `${note} ${IGNORE}` : IGNORE;
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:${CANVAS};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(body)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${CANVAS};">
<tr><td align="center" style="padding:40px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:440px;">
<tr><td style="padding:0 4px 16px;"><img src="${logo}" width="${LOGO_WIDTH}" height="${LOGO_HEIGHT}" alt="Dottra" style="display:block;border:0;outline:none;width:${LOGO_WIDTH}px;height:${LOGO_HEIGHT}px;${type(20, 24, 700, FG_STRONG)}"></td></tr>
<tr><td style="background-color:${SURFACE};border:1px solid ${HAIRLINE};border-radius:12px;padding:32px;">
<h1 style="margin:0 0 8px;${type(20, 28, 600, FG_STRONG)}">${escapeHtml(heading)}</h1>
<p style="margin:0 0 24px;${type(14, 22, 400, FG_MUTED)}">${escapeHtml(body)}</p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td style="border-radius:8px;background-color:${ACCENT};"><a href="${href}" style="display:inline-block;padding:11px 18px;border-radius:8px;${type(14, 18, 500, ON_ACCENT)}text-decoration:none;">${escapeHtml(button)}</a></td>
</tr></table>
<p style="margin:24px 0 0;${type(12, 18, 400, FG_SUBTLE)}">Or open this link:<br><a href="${href}" style="color:${FG_MUTED};word-break:break-all;">${href}</a></p>
</td></tr>
<tr><td style="padding:16px 4px 0;${type(12, 18, 400, FG_SUBTLE)}">${escapeHtml(footer)}</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
  const text = `${heading}\n\n${body}\n\n${button}: ${url}\n\n${footer}\n`;
  return { subject, html, text, link: url };
}

/** Sign-up, or signing in before the address is verified */
export const verifyEmail = (url: string) => render({
  subject: 'Verify your email',
  heading: 'Verify your email',
  body: 'Confirm this address to finish setting up your Dottra account.',
  button: 'Verify email',
  url,
  note: 'This link expires in 24 hours.',
});

/** Forgotten password, or a Google account adding one */
export const resetPassword = (url: string) => render({
  subject: 'Reset your Dottra password',
  heading: 'Reset your password',
  body: 'Use this link to choose a new password for your Dottra account.',
  button: 'Reset password',
  url,
  note: 'This link expires in 1 hour.',
});

/** Sent to the new address when someone changes their email */
export const changeEmail = (url: string, newEmail: string) => render({
  subject: 'Confirm your new email',
  heading: 'Confirm your new email',
  body: `Confirm ${newEmail} as the email for your Dottra account.`,
  button: 'Confirm email',
  url,
  note: 'This link expires in 24 hours.',
});

/** Someone signed up with an address that already has an account */
export const existingAccount = (url: string) => render({
  subject: 'You already have a Dottra account',
  heading: 'You already have an account',
  body: 'Someone tried to sign up with this email, but it already has a Dottra account. Sign in instead, or reset your password from the sign-in page.',
  button: 'Sign in',
  url,
});
