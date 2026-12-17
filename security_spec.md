# EduReach Security Architecture (Supabase)

## Backend & Identity
- **Single Backend:** Supabase (Auth, PostgreSQL, Row Level Security, Storage, Realtime, and Edge Functions).
- **Client Configuration:** Centralized in `src/lib/supabase.ts` and validated by `src/lib/supabaseConfig.ts`.
  - Requires `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (or `VITE_SUPABASE_ANON_KEY`).
  - Requires `https://` in production (`http://localhost` / `http://127.0.0.1` permitted only in development).
  - Refuses initialization if a `sb_secret_*` or `service_role` JWT key is supplied to the browser.
  - Fails closed to `ConfigRequiredScreen` when configuration is missing or invalid.
- **Demo Mode:** Strictly gated to development builds (`import.meta.env.DEV && VITE_ENABLE_DEMO_MODE !== 'false'`). Demo mode is disabled in production builds, ignores `?autostart=1` in production, always forces `role: 'student'`, and never exposes an administrator preview.

## Authentication & Sessions
- Uses Supabase Auth with PKCE flow (`flowType: 'pkce'`), automatic token refresh, email verification, password recovery (`PASSWORD_RECOVERY`), and Google OAuth.
- "Remember me" selects between `localStorage` (persistent) and `sessionStorage` (tab-scoped).
- Logout and account deletion clear all EduReach user keys (including notifications), signed URL caches, and Supabase auth storage across both `localStorage` and `sessionStorage`.
- Real authenticated user data is never persisted to `localStorage`.

## Authorization & Roles
- User roles (`student`, `admin`, `super_admin`) are stored exclusively in `public.user_roles`, not in `profiles` or client-controlled metadata.
- New signups receive the `student` role via the `handle_new_user()` database trigger; client metadata cannot assign privileged roles.
- Frontend route/tab checks are UX-only. All administrator reads and mutations execute server-side through the `admin-actions` Supabase Edge Function (`verify_jwt = true`), which verifies the caller's JWT, active `account_status`, and role via `service_role`.
- Role promotion/demotion (`set_user_role`) and registration gating (`set_registrations_open`) are restricted to `super_admin`.
- Account deletion executes through the `delete-account` Edge Function (`{ "confirm": "DELETE" }`), preventing deletion of the sole active `super_admin` and cleaning up owned Storage objects.

## Storage & Client Hardening
- `avatars`, `applications`, and `learning-materials` are private buckets accessed via short-lived signed URLs; `scholarship-images` holds public catalog banners.
- Durable object references (e.g. `avatars/<uid>/<file>`) are stored in PostgreSQL rather than expiring signed URLs.
- Uploads validate MIME type and file size against bucket limits; SVG uploads are blocked from learning materials.
- External and document URLs are validated with `sanitizeHttpUrl` / `sanitizeMediaUrl` (`http:` / `https:` only). Embedded YouTube players use `youtube-nocookie.com` with `sandbox` and `referrerPolicy="strict-origin-when-cross-origin"`.
- `ErrorBoundary` renders a generic fallback message without exposing raw stack payloads or PII.
