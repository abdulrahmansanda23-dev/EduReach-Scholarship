import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import { getEnv, jsonResponse } from './cors.ts';
import { AppRole, resolveHighestRole } from './validation.ts';

export interface VerifiedCaller {
  user: User;
  role: AppRole;
  accountStatus: 'active' | 'suspended';
  adminClient: SupabaseClient;
}

export async function authenticateRequest(
  req: Request,
  corsHeaders: Record<string, string>
): Promise<{ caller?: VerifiedCaller; response?: Response }> {
  const supabaseUrl = getEnv('SUPABASE_URL');
  const anonKey = getEnv('SUPABASE_ANON_KEY');
  const serviceRoleKey = getEnv('SUPABASE_SERVICE_ROLE_KEY');

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    console.error('Supabase Edge Function environment variables are missing.');
    return { response: jsonResponse({ error: 'Service temporarily unavailable' }, 500, corsHeaders) };
  }

  const authHeader = req.headers.get('Authorization') ?? '';
  if (!authHeader.startsWith('Bearer ')) {
    return { response: jsonResponse({ error: 'Authentication required' }, 401, corsHeaders) };
  }

  const userClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: authHeader } },
  });

  const {
    data: { user },
    error: authError,
  } = await userClient.auth.getUser();

  if (authError || !user) {
    return { response: jsonResponse({ error: 'Invalid or expired session' }, 401, corsHeaders) };
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const [profileRes, rolesRes] = await Promise.all([
    adminClient.from('profiles').select('account_status').eq('id', user.id).maybeSingle(),
    adminClient.from('user_roles').select('role').eq('user_id', user.id),
  ]);

  if (profileRes.error || rolesRes.error) {
    console.error('Failed to resolve caller role/status', {
      userId: user.id,
      profileErr: profileRes.error?.code,
      rolesErr: rolesRes.error?.code,
    });
    return { response: jsonResponse({ error: 'Authorization check failed' }, 500, corsHeaders) };
  }

  const accountStatus =
    profileRes.data?.account_status === 'suspended' ? 'suspended' : 'active';
  const role = resolveHighestRole((rolesRes.data ?? []).map((r) => String(r.role)));

  return {
    caller: {
      user,
      role,
      accountStatus,
      adminClient,
    },
  };
}
