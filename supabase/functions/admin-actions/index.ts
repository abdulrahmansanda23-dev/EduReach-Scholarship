import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': Deno.env.get('ALLOWED_ORIGIN') ?? '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return jsonResponse({ error: 'Supabase environment not configured' }, 500);
  }

  const authHeader = req.headers.get('Authorization') ?? '';
  if (!authHeader.startsWith('Bearer ')) {
    return jsonResponse({ error: 'Missing bearer token' }, 401);
  }

  // Verify user JWT with anon client
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const {
    data: { user },
    error: authError,
  } = await userClient.auth.getUser();

  if (authError || !user) {
    return jsonResponse({ error: 'Unauthorized session' }, 401);
  }

  // Trusted server-side admin verification using service_role client
  const adminClient = createClient(supabaseUrl, serviceRoleKey);
  const { data: roleRows, error: roleErr } = await adminClient
    .from('user_roles')
    .select('role')
    .eq('user_id', user.id)
    .eq('role', 'admin')
    .limit(1);

  if (roleErr || !roleRows || roleRows.length === 0) {
    return jsonResponse({ error: 'Forbidden: administrator role required' }, 403);
  }

  try {
    const payload = await req.json();
    const action = String(payload?.action ?? '');

    if (action === 'get_stats') {
      const [studentsRes, scholarshipsRes, resourcesRes, announcementsRes] = await Promise.all([
        adminClient.from('profiles').select('id', { count: 'exact', head: true }),
        adminClient.from('scholarships').select('id, publication_status'),
        adminClient.from('learning_resources').select('id, publication_status'),
        adminClient.from('announcements').select('id', { count: 'exact', head: true }),
      ]);

      const scholarships = scholarshipsRes.data ?? [];
      const resources = resourcesRes.data ?? [];
      return jsonResponse({
        totalStudents: studentsRes.count ?? 0,
        totalScholarships: scholarships.length,
        publishedScholarships: scholarships.filter((s) => s.publication_status === 'published').length,
        totalResources: resources.length,
        publishedResources: resources.filter((r) => r.publication_status === 'published').length,
        totalAnnouncements: announcementsRes.count ?? 0,
      });
    }

    if (action === 'list_students') {
      const { data, error } = await adminClient
        .from('profiles')
        .select('id, full_name, email, phone_number, institution, department, course_of_study, academic_level, state_of_origin, created_at')
        .order('created_at', { ascending: false })
        .limit(200);
      if (error) return jsonResponse({ error: error.message }, 400);
      return jsonResponse({ students: data });
    }

    if (action === 'upsert_scholarship') {
      const s = payload.scholarship ?? {};
      const record = {
        ...(s.id ? { id: String(s.id) } : {}),
        title: String(s.title ?? '').trim().slice(0, 160),
        sponsor: String(s.sponsor ?? '').trim().slice(0, 140),
        description: String(s.description ?? '').trim().slice(0, 3000),
        eligibility_requirements: Array.isArray(s.eligibility_requirements)
          ? s.eligibility_requirements.map((e: unknown) => String(e).trim()).filter(Boolean)
          : [],
        eligibility_level: String(s.eligibility_level ?? 'Undergraduate'),
        category: String(s.category ?? 'Undergraduate').slice(0, 60),
        funding_type: String(s.funding_type ?? 'Full Tuition + Stipend').slice(0, 60),
        amount: String(s.amount ?? 'Full Tuition').slice(0, 80),
        location: String(s.location ?? 'Nigeria').slice(0, 100),
        opening_date: String(s.opening_date ?? new Date().toISOString().slice(0, 10)),
        application_deadline: String(s.application_deadline ?? new Date().toISOString().slice(0, 10)),
        application_url: String(s.application_url ?? '').trim().slice(0, 500),
        image_url: String(s.image_url ?? '').trim().slice(0, 500),
        publication_status: ['draft', 'published', 'archived'].includes(s.publication_status)
          ? s.publication_status
          : 'draft',
        featured: Boolean(s.featured),
        created_by: user.id,
      };

      const { data, error } = await adminClient
        .from('scholarships')
        .upsert(record)
        .select()
        .single();
      if (error) return jsonResponse({ error: error.message }, 400);
      return jsonResponse({ scholarship: data });
    }

    if (action === 'toggle_scholarship_status') {
      const id = String(payload.id ?? '');
      const status = payload.publication_status === 'published' ? 'published' : 'draft';
      const { data, error } = await adminClient
        .from('scholarships')
        .update({ publication_status: status })
        .eq('id', id)
        .select()
        .single();
      if (error) return jsonResponse({ error: error.message }, 400);
      return jsonResponse({ scholarship: data });
    }

    if (action === 'delete_scholarship') {
      const id = String(payload.id ?? '');
      const { error } = await adminClient.from('scholarships').delete().eq('id', id);
      if (error) return jsonResponse({ error: error.message }, 400);
      return jsonResponse({ deleted: true });
    }

    if (action === 'upsert_learning_resource') {
      const r = payload.resource ?? {};
      const record = {
        ...(r.id ? { id: String(r.id) } : {}),
        title: String(r.title ?? '').trim().slice(0, 160),
        description: String(r.description ?? '').trim().slice(0, 2000),
        category: String(r.category ?? 'Computer Science').slice(0, 60),
        instructor: String(r.instructor ?? '').trim().slice(0, 100),
        thumbnail_url: String(r.thumbnail_url ?? '').trim().slice(0, 500),
        resource_url: String(r.resource_url ?? '').trim().slice(0, 500),
        resource_type: ['Course', 'Reading', 'Video'].includes(r.resource_type)
          ? r.resource_type
          : 'Course',
        level_label: String(r.level_label ?? 'Beginner').slice(0, 40),
        duration: String(r.duration ?? '1h 00m').slice(0, 40),
        lessons: Array.isArray(r.lessons) ? r.lessons : [],
        publication_status: ['draft', 'published', 'archived'].includes(r.publication_status)
          ? r.publication_status
          : 'published',
        created_by: user.id,
      };
      const { data, error } = await adminClient
        .from('learning_resources')
        .upsert(record)
        .select()
        .single();
      if (error) return jsonResponse({ error: error.message }, 400);
      return jsonResponse({ resource: data });
    }

    if (action === 'delete_learning_resource') {
      const id = String(payload.id ?? '');
      const { error } = await adminClient.from('learning_resources').delete().eq('id', id);
      if (error) return jsonResponse({ error: error.message }, 400);
      return jsonResponse({ deleted: true });
    }

    if (action === 'create_announcement') {
      const a = payload.announcement ?? {};
      const { data, error } = await adminClient
        .from('announcements')
        .insert({
          title: String(a.title ?? '').trim().slice(0, 160),
          summary: String(a.summary ?? '').trim().slice(0, 600),
          target_tab: ['home', 'scholarships', 'learning'].includes(a.target_tab)
            ? a.target_tab
            : 'scholarships',
          publication_status: 'published',
          created_by: user.id,
        })
        .select()
        .single();
      if (error) return jsonResponse({ error: error.message }, 400);
      return jsonResponse({ announcement: data });
    }

    if (action === 'delete_announcement') {
      const id = String(payload.id ?? '');
      const { error } = await adminClient.from('announcements').delete().eq('id', id);
      if (error) return jsonResponse({ error: error.message }, 400);
      return jsonResponse({ deleted: true });
    }

    if (action === 'broadcast_notification') {
      const title = String(payload.title ?? '').trim().slice(0, 140);
      const message = String(payload.message ?? '').trim().slice(0, 500);
      const category = ['scholarship', 'deadline', 'learning', 'announcement', 'account'].includes(
        payload.category
      )
        ? payload.category
        : 'announcement';

      if (title.length < 2 || message.length < 2) {
        return jsonResponse({ error: 'Title and message are required' }, 400);
      }

      const { data: users, error: listErr } = await adminClient
        .from('profiles')
        .select('id')
        .eq('notifications_enabled', true);
      if (listErr) return jsonResponse({ error: listErr.message }, 400);

      const rows = (users ?? []).map((u) => ({
        user_id: u.id,
        title,
        message,
        category,
        is_read: false,
      }));
      if (rows.length > 0) {
        const { error: insErr } = await adminClient.from('notifications').insert(rows);
        if (insErr) return jsonResponse({ error: insErr.message }, 400);
      }
      return jsonResponse({ sentCount: rows.length });
    }

    return jsonResponse({ error: `Unsupported action: ${action}` }, 400);
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Server error' }, 500);
  }
});
