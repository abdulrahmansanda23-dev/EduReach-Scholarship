import { SupabaseClient } from '@supabase/supabase-js';
import { authenticateRequest } from '../_shared/auth.ts';
import { evaluateCors, getConfiguredAllowedOrigins, jsonResponse } from '../_shared/cors.ts';

async function removeUserFolder(
  adminClient: SupabaseClient,
  bucket: string,
  prefix: string
): Promise<void> {
  const limit = 100;
  let offset = 0;
  const maxPages = 50;

  for (let page = 0; page < maxPages; page += 1) {
    const { data: entries, error: listErr } = await adminClient.storage
      .from(bucket)
      .list(prefix, { limit, offset, sortBy: { column: 'name', order: 'asc' } });

    if (listErr) {
      throw new Error(`Failed listing ${bucket}/${prefix}`);
    }
    if (!entries || entries.length === 0) {
      break;
    }

    const filePaths: string[] = [];
    for (const entry of entries) {
      const fullPath = `${prefix}/${entry.name}`;
      if (entry.id === null) {
        // Nested folder — recurse
        await removeUserFolder(adminClient, bucket, fullPath);
      } else {
        filePaths.push(fullPath);
      }
    }

    if (filePaths.length > 0) {
      const { error: removeErr } = await adminClient.storage.from(bucket).remove(filePaths);
      if (removeErr) {
        throw new Error(`Failed removing files from ${bucket}/${prefix}`);
      }
      // Removed files shift remaining entries to offset 0; stay at current offset.
    } else if (entries.length < limit) {
      break;
    } else {
      offset += limit;
    }
  }
}

Deno.serve(async (req: Request) => {
  const cors = evaluateCors(req.headers.get('Origin'), getConfiguredAllowedOrigins());

  if (req.method === 'OPTIONS') {
    if (!cors.allowed) {
      return new Response('Forbidden origin', { status: 403, headers: cors.headers });
    }
    return new Response('ok', { headers: cors.headers });
  }

  if (!cors.allowed) {
    return jsonResponse({ error: 'Origin not allowed' }, 403, cors.headers);
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405, cors.headers);
  }

  const { caller, response: authResp } = await authenticateRequest(req, cors.headers);
  if (authResp || !caller) {
    return authResp ?? jsonResponse({ error: 'Unauthorized' }, 401, cors.headers);
  }

  let confirmValue = '';
  try {
    const body = await req.json();
    if (body && typeof body === 'object' && typeof (body as Record<string, unknown>).confirm === 'string') {
      confirmValue = String((body as Record<string, unknown>).confirm).trim();
    }
  } catch {
    return jsonResponse({ error: 'Confirmation payload is required' }, 400, cors.headers);
  }

  if (confirmValue !== 'DELETE') {
    return jsonResponse({ error: 'Please send { "confirm": "DELETE" } to confirm deletion' }, 400, cors.headers);
  }

  const { adminClient, user, role } = caller;

  try {
    // Prevent deleting the sole active Super Admin
    if (role === 'super_admin') {
      const { data: superAdmins, error: countErr } = await adminClient
        .from('user_roles')
        .select('user_id')
        .eq('role', 'super_admin');

      if (countErr) {
        console.error('delete-account super_admin check failed', { code: countErr.code });
        return jsonResponse({ error: 'Unable to verify administrator accounts' }, 500, cors.headers);
      }

      const otherIds = (superAdmins ?? [])
        .map((r) => String(r.user_id))
        .filter((id) => id !== user.id);

      let otherActiveCount = 0;
      if (otherIds.length > 0) {
        const { count } = await adminClient
          .from('profiles')
          .select('id', { count: 'exact', head: true })
          .in('id', otherIds)
          .eq('account_status', 'active');
        otherActiveCount = count ?? 0;
      }

      if (otherActiveCount === 0) {
        return jsonResponse(
          { error: 'Assign another active Super Admin before deleting this account' },
          409,
          cors.headers
        );
      }
    }

    // Remove all user-owned storage files (paginated + nested)
    await removeUserFolder(adminClient, 'avatars', user.id);
    await removeUserFolder(adminClient, 'applications', user.id);

    // Delete auth user (cascades across profiles, roles, bookmarks, progress, applications, notifications)
    const { error: deleteErr } = await adminClient.auth.admin.deleteUser(user.id);
    if (deleteErr) {
      console.error('delete-account auth.admin.deleteUser failed', { userId: user.id });
      return jsonResponse({ error: 'Unable to delete account' }, 400, cors.headers);
    }

    return jsonResponse({ deleted: true }, 200, cors.headers);
  } catch (err) {
    console.error('delete-account error', {
      userId: user.id,
      name: err instanceof Error ? err.name : 'UnknownError',
    });
    return jsonResponse({ error: 'Unable to complete account deletion' }, 500, cors.headers);
  }
});
