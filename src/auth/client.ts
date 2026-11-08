import { createAuthClient } from 'better-auth/react';
import { emailOTPClient } from 'better-auth/client/plugins';

/**
 * Better Auth client. The API is same-origin (/api/auth on the app's own Worker).
 * The email-code plugin confirms new accounts with a 6-digit code (authClient.emailOtp).
 */
export const authClient = createAuthClient({
  baseURL: window.location.origin,
  basePath: '/api/auth',
  plugins: [emailOTPClient()],
});

export type SessionUser = NonNullable<ReturnType<typeof authClient.useSession>['data']>['user'];
