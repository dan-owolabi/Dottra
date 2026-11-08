// node:async_hooks is available on Workers with nodejs_compat (wrangler.jsonc), but
// @cloudflare/workers-types doesn't declare it. Only what worker/execution.ts uses.
declare module 'node:async_hooks' {
  export class AsyncLocalStorage<T> {
    getStore(): T | undefined;
    run<R>(store: T, fn: () => R): R;
  }
}
