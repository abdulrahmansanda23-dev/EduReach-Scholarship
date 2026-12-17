export interface SupabaseEnvInput {
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_PUBLISHABLE_KEY?: string;
  VITE_SUPABASE_ANON_KEY?: string;
  VITE_ENABLE_DEMO_MODE?: string;
  DEV?: boolean;
}

export interface ResolvedSupabaseConfig {
  url: string | null;
  publishableKey: string | null;
  isConfigured: boolean;
  configError: string | null;
  isDemoModeAllowed: boolean;
}

function decodeBase64Url(segment: string): string | null {
  try {
    const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
    const pad = normalized.length % 4;
    const padded = pad === 0 ? normalized : normalized + '='.repeat(4 - pad);
    if (typeof atob === 'function') {
      return atob(padded);
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Detects Supabase secret / service-role keys so they are never accepted as a
 * browser-exposed client key.
 */
export function isForbiddenClientKey(key: string): boolean {
  const trimmed = key.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('sb_secret_')) return true;

  const parts = trimmed.split('.');
  if (parts.length === 3) {
    const decoded = decodeBase64Url(parts[1]);
    if (decoded) {
      try {
        const payload = JSON.parse(decoded) as Record<string, unknown>;
        if (payload.role === 'service_role' || payload.role === 'supabase_admin') {
          return true;
        }
      } catch {
        // Ignore malformed JSON payloads
      }
    }
  }
  return false;
}

export function resolveSupabaseConfig(env: SupabaseEnvInput): ResolvedSupabaseConfig {
  const isDev = Boolean(env.DEV);
  const isDemoModeAllowed = isDev && env.VITE_ENABLE_DEMO_MODE !== 'false';

  const rawUrl = (env.VITE_SUPABASE_URL ?? '').trim();
  const rawKey = (env.VITE_SUPABASE_PUBLISHABLE_KEY ?? env.VITE_SUPABASE_ANON_KEY ?? '').trim();

  if (!rawUrl && !rawKey) {
    return {
      url: null,
      publishableKey: null,
      isConfigured: false,
      configError:
        'Supabase environment variables are missing. Configure VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY (or VITE_SUPABASE_ANON_KEY).',
      isDemoModeAllowed,
    };
  }

  if (!rawUrl) {
    return {
      url: null,
      publishableKey: null,
      isConfigured: false,
      configError: 'VITE_SUPABASE_URL is missing.',
      isDemoModeAllowed,
    };
  }

  if (!rawKey) {
    return {
      url: null,
      publishableKey: null,
      isConfigured: false,
      configError:
        'VITE_SUPABASE_PUBLISHABLE_KEY (or VITE_SUPABASE_ANON_KEY) is missing.',
      isDemoModeAllowed,
    };
  }

  if (isForbiddenClientKey(rawKey)) {
    return {
      url: null,
      publishableKey: null,
      isConfigured: false,
      configError:
        'Refusing to initialize with a Supabase secret or service_role key in the browser. Use a public publishable or anon key instead.',
      isDemoModeAllowed,
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return {
      url: null,
      publishableKey: null,
      isConfigured: false,
      configError: 'VITE_SUPABASE_URL is not a valid URL.',
      isDemoModeAllowed,
    };
  }

  const isLocalHttp =
    isDev &&
    parsed.protocol === 'http:' &&
    (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');

  if (parsed.protocol !== 'https:' && !isLocalHttp) {
    return {
      url: null,
      publishableKey: null,
      isConfigured: false,
      configError: isDev
        ? 'VITE_SUPABASE_URL must use https:// (or http://localhost in development).'
        : 'VITE_SUPABASE_URL must use https:// in production.',
      isDemoModeAllowed,
    };
  }

  return {
    url: parsed.origin,
    publishableKey: rawKey,
    isConfigured: true,
    configError: null,
    isDemoModeAllowed,
  };
}
