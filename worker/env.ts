/** Bindings and variables the Worker receives (wrangler.jsonc + secrets / .dev.vars). */
export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  /** Writes per signed-in user (presets, shares) */
  WRITE_LIMIT: RateLimit;
  /** Public share reads per client */
  READ_LIMIT: RateLimit;
  /** Project autosaves per signed-in user (more often than other writes) */
  AUTOSAVE_LIMIT: RateLimit;

  /** "development" locally (.dev.vars), "production" when deployed (wrangler.jsonc vars) */
  ENVIRONMENT: 'development' | 'production';
  /** The app's origin, e.g. http://localhost:5173 or https://grid-motion.<subdomain>.workers.dev */
  BETTER_AUTH_URL: string;

  // Secrets: `wrangler secret put` in production, .dev.vars locally. Never in code.
  BETTER_AUTH_SECRET: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;

  /** Local dev only: the test account behind POST /api/dev/test-sign-in */
  DEV_TEST_EMAIL?: string;
  DEV_TEST_PASSWORD?: string;
}
