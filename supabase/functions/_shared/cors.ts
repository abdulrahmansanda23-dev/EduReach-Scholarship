export const BASE_CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  Vary: 'Origin',
};

export function getEnv(key: string): string {
  const denoEnv = (
    globalThis as { Deno?: { env?: { get?: (k: string) => string | undefined } } }
  ).Deno?.env;
  if (denoEnv && typeof denoEnv.get === 'function') {
    return denoEnv.get(key) ?? '';
  }
  return '';
}

export function parseAllowedOrigins(raw: string): string[] {
  return raw
    .split(',')
    .map((entry) => entry.trim().replace(/\/+$/, ''))
    .filter((entry) => entry.length > 0 && entry !== '*');
}

export function getConfiguredAllowedOrigins(): string[] {
  const multi = getEnv('ALLOWED_ORIGINS');
  const single = getEnv('ALLOWED_ORIGIN');
  return parseAllowedOrigins([multi, single].filter(Boolean).join(','));
}

export interface CorsEvaluation {
  allowed: boolean;
  headers: Record<string, string>;
}

/**
 * Evaluates a request Origin header against an explicit allowlist (no wildcard fallback).
 * Requests without an Origin header (native Android clients, server-to-server) are allowed.
 */
export function evaluateCors(origin: string | null, allowedOrigins: string[]): CorsEvaluation {
  const headers: Record<string, string> = { ...BASE_CORS_HEADERS };
  if (!origin) {
    return { allowed: true, headers };
  }
  const normalized = origin.trim().replace(/\/+$/, '');
  if (!normalized || !allowedOrigins.includes(normalized)) {
    return { allowed: false, headers };
  }
  headers['Access-Control-Allow-Origin'] = normalized;
  return { allowed: true, headers };
}

export function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...BASE_CORS_HEADERS,
      ...extraHeaders,
      'Content-Type': 'application/json',
    },
  });
}
