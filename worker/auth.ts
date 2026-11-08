import { betterAuth } from 'better-auth';
import { APIError } from 'better-auth/api';
import { emailOTP } from 'better-auth/plugins';
import type { Env } from './env';
import { emailSignIn, sendEmail } from './email';
import { changeEmail, existingAccount, resetPassword, verificationCode, verifyEmail } from './emails';
import { inBackground } from './execution';

/**
 * The email-code plugin's other routes (sign-in by code, resets and email changes by code).
 * Dottra uses codes only to confirm a new account; resets and email changes stay on links.
 */
const UNUSED_CODE_ROUTES = [
  '/sign-in/email-otp',
  '/email-otp/check-verification-otp',
  '/email-otp/request-password-reset',
  '/forget-password/email-otp',
  '/email-otp/reset-password',
  '/email-otp/request-email-change',
  '/email-otp/change-email',
];

/** What a verification token is for ("change-email-verification" when changing email) */
function requestType(token: string): string | undefined {
  try {
    const payload = token.split('.')[1]!.replace(/-/g, '+').replace(/_/g, '/');
    return (JSON.parse(atob(payload)) as { requestType?: string }).requestType;
  } catch {
    return undefined;
  }
}

/**
 * Better Auth on Workers + D1.
 *
 * Bindings exist only inside a request, so the instance is built on first use and kept
 * for the isolate's lifetime (env is stable within an isolate). Better Auth recognises the
 * D1 binding itself, so no ORM sits in between.
 */
function createAuth(env: Env) {
  // Off: Google-only, and nothing is emailed (worker/email.ts says when it's on)
  const email = emailSignIn(env);

  return betterAuth({
    appName: 'Dottra',
    baseURL: env.BETTER_AUTH_URL,
    basePath: '/api/auth',
    secret: env.BETTER_AUTH_SECRET,
    database: env.DB,
    trustedOrigins: [env.BETTER_AUTH_URL],

    socialProviders: {
      google: {
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
        // Always offer the account chooser, so switching Google accounts is possible
        prompt: 'select_account',
      },
    },

    // Email + password needs email (verification, resets). While it's off, the sign-in page
    // shows only Google (it asks GET /api/config).
    emailAndPassword: {
      enabled: email,
      // No session until the address is confirmed; the emailed code signs you in
      requireEmailVerification: true,
      // Left out while off: Better Auth sends resets whenever this is set, enabled or not
      sendResetPassword: email ? ({ user, url }) => sendEmail(env, user.email, resetPassword(url)) : undefined,
      resetPasswordTokenExpiresIn: 60 * 60, // 1 hour
      // A reset signs out every device
      revokeSessionsOnPasswordReset: true,
      // Sign-up answers the same for a taken email (so it can't be used to find accounts);
      // the owner gets an email saying they already have one
      onExistingUserSignUp: ({ user }) => sendEmail(env, user.email, existingAccount(`${env.BETTER_AUTH_URL}/projects`)),
    },

    emailVerification: {
      // Links now only confirm a new address (change email); new accounts confirm with a code
      sendVerificationEmail: email ? ({ user, url, token }) => sendEmail(env, user.email,
        requestType(token) === 'change-email-verification' ? changeEmail(url, user.email) : verifyEmail(url)) : undefined,
      // The code plugin sends sign-up's code; an unverified sign-in asks for one from the page
      sendOnSignUp: false,
      sendOnSignIn: false,
      // The right code (or a change-email link) signs you in
      autoSignInAfterVerification: true,
      expiresIn: 60 * 60 * 24, // 24 hours, for change-email links
      // A code only confirms an account that isn't confirmed yet; for one that is, it would be a
      // passwordless sign-in. Answers like a wrong code. Links never reach here when verified.
      beforeEmailVerification: async (user) => {
        if (user.emailVerified) throw new APIError('BAD_REQUEST', { message: 'Invalid OTP', code: 'INVALID_OTP' });
      },
    },

    // New accounts confirm their address with a 6-digit code (on only where email is on)
    plugins: email ? [emailOTP({
      otpLength: 6,
      expiresIn: 60 * 10, // 10 minutes
      allowedAttempts: 5,
      storeOTP: 'hashed',
      sendVerificationOnSignUp: true,
      sendVerificationOTP: async ({ email: address, otp, type }) => {
        if (type !== 'email-verification') return;
        // Sign-up answers a taken email like a new one; its owner already gets "You already have
        // a Dottra account", and a confirmed address never needs a code
        const row = await env.DB.prepare('SELECT "emailVerified" FROM "user" WHERE "email" = ?')
          .bind(address.toLowerCase()).first<{ emailVerified: number }>();
        if (row?.emailVerified) return;
        await sendEmail(env, address, verificationCode(otp, env.BETTER_AUTH_URL));
      },
    })] : [],
    disabledPaths: UNUSED_CODE_ROUTES,

    user: {
      // The link goes to the new address; the email changes when it's opened
      changeEmail: { enabled: email },
      deleteUser: {
        enabled: true,
        // Remove the user's own data first; the tables also cascade on user delete
        beforeDelete: async (user) => {
          await env.DB.batch([
            env.DB.prepare('DELETE FROM preset WHERE user_id = ?').bind(user.id),
            env.DB.prepare('DELETE FROM share WHERE user_id = ?').bind(user.id),
            env.DB.prepare('DELETE FROM project WHERE user_id = ?').bind(user.id),
          ]);
        },
      },
    },

    session: {
      expiresIn: 60 * 60 * 24 * 30, // 30 days
      updateAge: 60 * 60 * 24,      // refresh at most daily
    },

    // On by default only in production; on everywhere so local dev behaves the same.
    // Stored in D1: isolates don't share memory, so in-memory counts would leak.
    rateLimit: { enabled: true, storage: 'database', window: 60, max: 60 },

    advanced: {
      // Cloudflare sets this header and overwrites any client value
      ipAddress: { ipAddressHeaders: ['cf-connecting-ip'] },
      // Emails go out after the response (so its timing doesn't reveal whether an account
      // exists); waitUntil keeps the Worker running until they're sent
      backgroundTasks: { handler: inBackground },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;

const instances = new WeakMap<Env, Auth>();

export function getAuth(env: Env): Auth {
  let auth = instances.get(env);
  if (!auth) {
    auth = createAuth(env);
    instances.set(env, auth);
  }
  return auth;
}
