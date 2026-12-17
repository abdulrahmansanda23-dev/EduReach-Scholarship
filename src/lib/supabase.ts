import { createClient, type SupabaseClient, type SupportedStorage } from '@supabase/supabase-js';
import { resolveSupabaseConfig } from './supabaseConfig';

const REMEMBER_PREF_KEY = 'edureach_remember_session_v1';
const AUTH_STORAGE_KEY = 'edureach-supabase-auth';

const resolved = resolveSupabaseConfig({
  VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
  VITE_SUPABASE_PUBLISHABLE_KEY: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  VITE_SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY,
  VITE_ENABLE_DEMO_MODE: import.meta.env.VITE_ENABLE_DEMO_MODE,
  DEV: import.meta.env.DEV,
});

export const isSupabaseConfigured = resolved.isConfigured;
export const supabaseConfigError = resolved.configError;
export const isDemoModeAllowed = resolved.isDemoModeAllowed;

function getRememberSession(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(REMEMBER_PREF_KEY) !== '0';
  } catch {
    return true;
  }
}

export function setRememberSession(remember: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(REMEMBER_PREF_KEY, remember ? '1' : '0');
    // Remove stale tokens from the non-selected storage backend so sessions
    // cannot linger unexpectedly when toggling "Remember me".
    const inactive = remember ? window.sessionStorage : window.localStorage;
    inactive.removeItem(AUTH_STORAGE_KEY);
    inactive.removeItem(`${AUTH_STORAGE_KEY}-code-verifier`);
  } catch {
    // Ignore storage access errors in restricted browsing contexts
  }
}

export function clearSupabaseAuthStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    for (const store of [window.localStorage, window.sessionStorage]) {
      const keysToRemove: string[] = [];
      for (let i = 0; i < store.length; i += 1) {
        const key = store.key(i);
        if (key && (key.startsWith(AUTH_STORAGE_KEY) || (key.startsWith('sb-') && key.endsWith('-auth-token')))) {
          keysToRemove.push(key);
        }
      }
      for (const key of keysToRemove) {
        store.removeItem(key);
      }
    }
  } catch {
    // Ignore storage access errors
  }
}

const adaptiveStorage: SupportedStorage = {
  getItem(key: string): string | null {
    if (typeof window === 'undefined') return null;
    try {
      const primary = getRememberSession() ? window.localStorage : window.sessionStorage;
      const secondary = getRememberSession() ? window.sessionStorage : window.localStorage;
      return primary.getItem(key) ?? secondary.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key: string, value: string): void {
    if (typeof window === 'undefined') return;
    try {
      const primary = getRememberSession() ? window.localStorage : window.sessionStorage;
      const secondary = getRememberSession() ? window.sessionStorage : window.localStorage;
      primary.setItem(key, value);
      secondary.removeItem(key);
    } catch {
      // Ignore quota/storage errors
    }
  },
  removeItem(key: string): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(key);
      window.sessionStorage.removeItem(key);
    } catch {
      // Ignore storage errors
    }
  },
};

export const supabase: SupabaseClient | null =
  resolved.isConfigured && resolved.url && resolved.publishableKey
    ? createClient(resolved.url, resolved.publishableKey, {
        auth: {
          storageKey: AUTH_STORAGE_KEY,
          storage: adaptiveStorage,
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          flowType: 'pkce',
        },
      })
    : null;

export function requireSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      supabaseConfigError ??
        'Supabase is not configured for this environment.'
    );
  }
  return supabase;
}
