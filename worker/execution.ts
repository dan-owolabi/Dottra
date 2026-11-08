import { AsyncLocalStorage } from 'node:async_hooks';

/**
 * The current request's ExecutionContext, for work that finishes after the response (emails).
 * Requests share an isolate, so it's carried per request rather than kept in a variable.
 */
type Execution = Pick<ExecutionContext, 'waitUntil'>;
const store = new AsyncLocalStorage<Execution>();

export const withExecution = <T>(ctx: Execution, fn: () => T): T => store.run(ctx, fn);

/** Keep the Worker alive until `task` settles; without a request context, just let it run */
export function inBackground(task: Promise<unknown>): void {
  const ctx = store.getStore();
  if (ctx) ctx.waitUntil(task);
  else void task;
}
