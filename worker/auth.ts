import { betterAuth } from 'better-auth';
import type { Env } from './env';

/**
 * Better Auth on Workers + D1.
 *
 * Bindings exist only inside a request, so the instance is built on first use and kept
 * for the isolate's lifetime (env is stable within an isolate). Better Auth recognises the
 * D1 binding itself, so no ORM sits in between.
 */
function createAuth(env: Env) {
  const dev = env.ENVIRONMENT === 'development';

  return betterAuth({
    appName: 'GridMotion',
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

    // Email + password is local dev only, for the test account (POST /api/dev/test-sign-in).
    // In production it waits for a custom domain and Email Sending (verification, resets).
    emailAndPassword: { enabled: dev },

    user: {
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
