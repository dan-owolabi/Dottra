import { createAuthClient } from 'better-auth/react';

/** Better Auth client. The API is same-origin (/api/auth on the app's own Worker). */
export const authClient = createAuthClient({
  baseURL: window.location.origin,
  basePath: '/api/auth',
});

export type SessionUser = NonNullable<ReturnType<typeof authClient.useSession>['data']>['user'];
