import { type ActionResult } from '@/types/index';

/** The answer to an error nobody planned for: what it says goes to the server's log, never to the screen. */
export function failed(error: unknown): ActionResult<never> {
  console.error('Action failed:', typeof error === 'object' && error && 'message' in error ? error.message : error);
  return { ok: false, error: 'unexpected' };
}
