import type { FastifyRequest } from 'fastify';
import { LRUCache } from 'lru-cache';
import type { Container } from '../../platform/container.js';

export interface RequestContext {
  workspaceId: string;
  userId: string;
}

/** How long a resolved context is reused before the AuthProvider is asked again. */
const CONTEXT_TTL_MS = 60_000;

const contextCache = new LRUCache<string, RequestContext>({ max: 500, ttl: CONTEXT_TTL_MS });

/** Cache key of a request: the caller's workspace hint, else its address. */
function contextKey(req: FastifyRequest): string {
  const hint = req.headers['x-workspace-id'];
  return typeof hint === 'string' && hint.length > 0 ? hint : req.ip;
}

/**
 * Resolve the tenancy context for a request via the AuthProvider. In MVP
 * (LocalNoAuthProvider) this always returns the default workspace + system user.
 * Every module uses this so workspace scoping is never forgotten.
 *
 * The result is cached for a minute per caller, so a page that fires many
 * requests asks the AuthProvider once.
 */
export async function getContext(
  container: Container,
  req: FastifyRequest,
): Promise<RequestContext> {
  const key = contextKey(req);
  const cached = contextCache.get(key);
  if (cached) return cached;

  const [user, workspace] = await Promise.all([
    container.auth.currentUser(req),
    container.auth.currentWorkspace(req),
  ]);
  const context = { workspaceId: workspace.id, userId: user.id };
  contextCache.set(key, context);
  return context;
}
