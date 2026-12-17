import { authenticateRequest } from '../_shared/auth.ts';
import { evaluateCors, getConfiguredAllowedOrigins, jsonResponse } from '../_shared/cors.ts';
import {
  ANNOUNCEMENT_STATUSES,
  ANNOUNCEMENT_TABS,
  APPLICATION_STATUSES,
  clampString,
  ELIGIBILITY_LEVELS,
  isIsoDate,
  isUuid,
  NOTIFICATION_CATEGORIES,
  parseMinGpa,
  parsePagination,
  PUBLICATION_STATUSES,
  resolveHighestRole,
  RESOURCE_TYPES,
  sanitizeSearchPattern,
  sanitizeSlug,
  sanitizeStringArray,
  validateHttpUrl,
  validateLessons,
  validateMediaUrl,
} from '../_shared/validation.ts';

const SCHOLARSHIP_MEDIA_PREFIXES = ['scholarship-images/', '/assets/', '/src/assets/'];
const LEARNING_MEDIA_PREFIXES = ['learning-materials/', '/assets/', '/src/assets/'];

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

  if (caller.accountStatus !== 'active') {
    return jsonResponse({ error: 'Account is suspended' }, 403, cors.headers);
  }

  if (caller.role !== 'admin' && caller.role !== 'super_admin') {
    return jsonResponse({ error: 'Administrator access required' }, 403, cors.headers);
  }

  const isSuperAdmin = caller.role === 'super_admin';
  const { adminClient, user } = caller;

  let payload: Record<string, unknown>;
  try {
    const parsed = await req.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return jsonResponse({ error: 'Invalid JSON request body' }, 400, cors.headers);
    }
    payload = parsed as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body' }, 400, cors.headers);
  }

  const action = typeof payload.action === 'string' ? payload.action.trim() : '';

  try {
    // ------------------------------------------------------------------------
    // Dashboard stats (exact head-only counts — no 1,000-row cap)
    // ------------------------------------------------------------------------
    if (action === 'get_stats') {
      const [
        studentsRes,
        scholarshipsAllRes,
        scholarshipsPubRes,
        resourcesAllRes,
        resourcesPubRes,
        announcementsRes,
        applicationsRes,
        settingsRes,
      ] = await Promise.all([
        adminClient.from('profiles').select('id', { count: 'exact', head: true }),
        adminClient.from('scholarships').select('id', { count: 'exact', head: true }),
        adminClient
          .from('scholarships')
          .select('id', { count: 'exact', head: true })
          .eq('publication_status', 'published'),
        adminClient.from('learning_resources').select('id', { count: 'exact', head: true }),
        adminClient
          .from('learning_resources')
          .select('id', { count: 'exact', head: true })
          .eq('publication_status', 'published'),
        adminClient.from('announcements').select('id', { count: 'exact', head: true }),
        adminClient.from('applications').select('id', { count: 'exact', head: true }),
        adminClient
          .from('app_settings')
          .select('registrations_open, updated_at')
          .eq('id', 'auth')
          .maybeSingle(),
      ]);

      return jsonResponse(
        {
          totalStudents: studentsRes.count ?? 0,
          totalScholarships: scholarshipsAllRes.count ?? 0,
          publishedScholarships: scholarshipsPubRes.count ?? 0,
          totalResources: resourcesAllRes.count ?? 0,
          publishedResources: resourcesPubRes.count ?? 0,
          totalAnnouncements: announcementsRes.count ?? 0,
          totalApplications: applicationsRes.count ?? 0,
          registrationsOpen: settingsRes.data?.registrations_open ?? true,
        },
        200,
        cors.headers
      );
    }

    // ------------------------------------------------------------------------
    // List students/users (paginated, searchable, with actual roles & status)
    // ------------------------------------------------------------------------
    if (action === 'list_students' || action === 'list_users') {
      const { page, pageSize, from, to } = parsePagination(payload.page, payload.pageSize, 50, 100);
      const search = sanitizeSearchPattern(payload.search);

      let query = adminClient
        .from('profiles')
        .select(
          'id, full_name, email, phone_number, gender, avatar_url, institution, faculty, department, course_of_study, academic_level, state_of_origin, account_status, notifications_enabled, created_at, updated_at',
          { count: 'exact' }
        )
        .order('created_at', { ascending: false })
        .range(from, to);

      if (search) {
        query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%,institution.ilike.%${search}%`);
      }

      const { data: profiles, count, error } = await query;
      if (error) {
        console.error('list_students failed', { code: error.code });
        return jsonResponse({ error: 'Unable to load users' }, 400, cors.headers);
      }

      const rows = profiles ?? [];
      const ids = rows.map((p) => String(p.id));
      const rolesByUser = new Map<string, string[]>();

      if (ids.length > 0) {
        const { data: roleRows, error: rolesErr } = await adminClient
          .from('user_roles')
          .select('user_id, role')
          .in('user_id', ids);

        if (rolesErr) {
          console.error('list_students roles lookup failed', { code: rolesErr.code });
          return jsonResponse({ error: 'Unable to load user roles' }, 400, cors.headers);
        }

        for (const r of roleRows ?? []) {
          const uid = String(r.user_id);
          const list = rolesByUser.get(uid) ?? [];
          list.push(String(r.role));
          rolesByUser.set(uid, list);
        }
      }

      const enriched = rows.map((p) => ({
        ...p,
        role: resolveHighestRole(rolesByUser.get(String(p.id)) ?? []),
      }));

      return jsonResponse(
        {
          students: enriched,
          totalCount: count ?? enriched.length,
          page,
          pageSize,
        },
        200,
        cors.headers
      );
    }

    // ------------------------------------------------------------------------
    // Update user account status (active / suspended)
    //   - admins may update students only
    //   - super_admins may update students and admins
    //   - nobody may suspend themselves or a super_admin
    // ------------------------------------------------------------------------
    if (action === 'update_user_status') {
      const targetUserId = payload.userId ?? payload.user_id;
      const status = typeof payload.accountStatus === 'string'
        ? payload.accountStatus.trim()
        : typeof payload.account_status === 'string'
          ? payload.account_status.trim()
          : '';

      if (!isUuid(targetUserId)) {
        return jsonResponse({ error: 'Valid userId is required' }, 400, cors.headers);
      }
      if (status !== 'active' && status !== 'suspended') {
        return jsonResponse({ error: 'accountStatus must be active or suspended' }, 400, cors.headers);
      }
      if (targetUserId === user.id) {
        return jsonResponse({ error: 'You cannot change your own account status' }, 400, cors.headers);
      }

      const { data: targetRoles, error: targetRoleErr } = await adminClient
        .from('user_roles')
        .select('role')
        .eq('user_id', targetUserId);
      if (targetRoleErr) {
        console.error('update_user_status role check failed', { code: targetRoleErr.code });
        return jsonResponse({ error: 'Unable to verify target user' }, 400, cors.headers);
      }

      const targetRole = resolveHighestRole((targetRoles ?? []).map((r) => String(r.role)));
      if (targetRole === 'super_admin') {
        return jsonResponse({ error: 'Cannot change status of a Super Admin' }, 403, cors.headers);
      }
      if (targetRole === 'admin' && !isSuperAdmin) {
        return jsonResponse({ error: 'Only a Super Admin can suspend or reactivate administrators' }, 403, cors.headers);
      }

      const { data, error } = await adminClient
        .from('profiles')
        .update({ account_status: status })
        .eq('id', targetUserId)
        .select('id, account_status, updated_at')
        .maybeSingle();

      if (error || !data) {
        console.error('update_user_status failed', { code: error?.code });
        return jsonResponse({ error: 'Unable to update account status' }, 400, cors.headers);
      }

      return jsonResponse({ user: data }, 200, cors.headers);
    }

    // ------------------------------------------------------------------------
    // Set user role (super_admin only: student <-> admin)
    // ------------------------------------------------------------------------
    if (action === 'set_user_role') {
      if (!isSuperAdmin) {
        return jsonResponse({ error: 'Super Admin access required' }, 403, cors.headers);
      }

      const targetUserId = payload.userId ?? payload.user_id;
      const desiredRole = typeof payload.role === 'string' ? payload.role.trim() : '';

      if (!isUuid(targetUserId)) {
        return jsonResponse({ error: 'Valid userId is required' }, 400, cors.headers);
      }
      if (desiredRole !== 'student' && desiredRole !== 'admin') {
        return jsonResponse({ error: 'Role must be student or admin' }, 400, cors.headers);
      }
      if (targetUserId === user.id) {
        return jsonResponse({ error: 'You cannot change your own role' }, 400, cors.headers);
      }

      const { data: targetRoles, error: targetRoleErr } = await adminClient
        .from('user_roles')
        .select('role')
        .eq('user_id', targetUserId);
      if (targetRoleErr) {
        console.error('set_user_role role lookup failed', { code: targetRoleErr.code });
        return jsonResponse({ error: 'Unable to verify target user' }, 400, cors.headers);
      }

      const currentRole = resolveHighestRole((targetRoles ?? []).map((r) => String(r.role)));
      if (currentRole === 'super_admin') {
        return jsonResponse({ error: 'Cannot modify a Super Admin role here' }, 403, cors.headers);
      }

      if (desiredRole === 'admin') {
        const { error: insErr } = await adminClient
          .from('user_roles')
          .upsert(
            { user_id: targetUserId, role: 'admin', granted_by: user.id },
            { onConflict: 'user_id,role' }
          );
        if (insErr) {
          console.error('set_user_role grant failed', { code: insErr.code });
          return jsonResponse({ error: 'Unable to assign administrator role' }, 400, cors.headers);
        }
      } else {
        const { error: delErr } = await adminClient
          .from('user_roles')
          .delete()
          .eq('user_id', targetUserId)
          .eq('role', 'admin');
        if (delErr) {
          console.error('set_user_role revoke failed', { code: delErr.code });
          return jsonResponse({ error: 'Unable to revoke administrator role' }, 400, cors.headers);
        }
        await adminClient
          .from('user_roles')
          .upsert({ user_id: targetUserId, role: 'student' }, { onConflict: 'user_id,role' });
      }

      return jsonResponse({ userId: targetUserId, role: desiredRole }, 200, cors.headers);
    }

    // ------------------------------------------------------------------------
    // Toggle student registrations open/closed (super_admin only)
    // ------------------------------------------------------------------------
    if (action === 'set_registrations_open') {
      if (!isSuperAdmin) {
        return jsonResponse({ error: 'Super Admin access required' }, 403, cors.headers);
      }

      const openRaw = payload.registrationsOpen ?? payload.registrations_open;
      if (typeof openRaw !== 'boolean') {
        return jsonResponse({ error: 'registrationsOpen boolean is required' }, 400, cors.headers);
      }

      const { data, error } = await adminClient
        .from('app_settings')
        .upsert({ id: 'auth', registrations_open: openRaw, updated_by: user.id })
        .select('id, registrations_open, updated_by, updated_at')
        .single();

      if (error) {
        console.error('set_registrations_open failed', { code: error.code });
        return jsonResponse({ error: 'Unable to update registration settings' }, 400, cors.headers);
      }

      return jsonResponse({ settings: data }, 200, cors.headers);
    }

    // ------------------------------------------------------------------------
    // Upsert scholarship (explicit insert vs update to preserve created_by)
    // ------------------------------------------------------------------------
    if (action === 'upsert_scholarship') {
      const s = (payload.scholarship && typeof payload.scholarship === 'object'
        ? payload.scholarship
        : {}) as Record<string, unknown>;

      const hasId = s.id !== undefined && s.id !== null && String(s.id).trim() !== '';
      if (hasId && !isUuid(s.id)) {
        return jsonResponse({ error: 'Invalid scholarship id' }, 400, cors.headers);
      }

      const title = clampString(s.title, 160);
      const sponsor = clampString(s.sponsor ?? s.provider, 140);
      const description = clampString(s.description ?? s.summary, 3000);
      const category = clampString(s.category ?? 'Undergraduate', 60);
      if (title.length < 3 || sponsor.length < 2 || description.length < 10 || category.length < 2) {
        return jsonResponse(
          { error: 'Title, sponsor, category, and description are required' },
          400,
          cors.headers
        );
      }

      const eligibilityLevel = clampString(s.eligibility_level ?? s.academicLevel ?? 'Undergraduate', 40);
      if (!ELIGIBILITY_LEVELS.has(eligibilityLevel)) {
        return jsonResponse({ error: 'Invalid eligibility level' }, 400, cors.headers);
      }

      const openingDate = isIsoDate(s.opening_date ?? s.openingDate)
        ? String(s.opening_date ?? s.openingDate).trim()
        : new Date().toISOString().slice(0, 10);
      const deadline = String(s.application_deadline ?? s.deadline ?? '').trim();
      if (!isIsoDate(deadline)) {
        return jsonResponse({ error: 'Valid application deadline (YYYY-MM-DD) is required' }, 400, cors.headers);
      }
      if (deadline < openingDate) {
        return jsonResponse(
          { error: 'Application deadline cannot be earlier than opening date' },
          400,
          cors.headers
        );
      }

      const applicationUrl = validateHttpUrl(s.application_url ?? s.officialUrl, true);
      if (!applicationUrl) {
        return jsonResponse({ error: 'Valid http(s) application URL is required' }, 400, cors.headers);
      }

      const imageUrl = validateMediaUrl(s.image_url ?? s.imageUrl, SCHOLARSHIP_MEDIA_PREFIXES);
      if (imageUrl === null) {
        return jsonResponse({ error: 'Invalid scholarship image URL' }, 400, cors.headers);
      }

      const minGpa = parseMinGpa(s.min_gpa ?? s.minGpa);
      if (minGpa === 'invalid') {
        return jsonResponse({ error: 'min_gpa must be between 0 and 5.0' }, 400, cors.headers);
      }

      const rawStatus = clampString(s.publication_status ?? s.publicationStatus ?? 'draft', 20);
      const publicationStatus = PUBLICATION_STATUSES.has(rawStatus) ? rawStatus : 'draft';

      const baseRecord: Record<string, unknown> = {
        title,
        sponsor,
        description,
        eligibility_requirements: sanitizeStringArray(
          s.eligibility_requirements ?? s.eligibility,
          30,
          400
        ),
        requirements: clampString(s.requirements, 3000),
        eligibility_level: eligibilityLevel,
        category,
        funding_type: clampString(s.funding_type ?? s.fundingType ?? 'Full Tuition + Stipend', 60),
        amount: clampString(s.amount ?? 'Full Tuition', 80),
        location: clampString(s.location ?? s.country ?? 'Nigeria', 100),
        opening_date: openingDate,
        application_deadline: deadline,
        application_url: applicationUrl,
        image_url: imageUrl,
        publication_status: publicationStatus,
        featured: Boolean(s.featured),
        min_gpa: minGpa,
        eligible_majors: sanitizeStringArray(s.eligible_majors ?? s.eligibleMajors, 30, 80),
      };

      const slug = sanitizeSlug(s.slug);
      if (slug) baseRecord.slug = slug;

      const result = hasId
        ? await adminClient
            .from('scholarships')
            .update(baseRecord)
            .eq('id', String(s.id).trim())
            .select()
            .single()
        : await adminClient
            .from('scholarships')
            .insert({ ...baseRecord, created_by: user.id })
            .select()
            .single();

      if (result.error) {
        console.error('upsert_scholarship failed', { code: result.error.code });
        return jsonResponse({ error: 'Unable to save scholarship' }, 400, cors.headers);
      }
      return jsonResponse({ scholarship: result.data }, 200, cors.headers);
    }

    if (action === 'toggle_scholarship_status') {
      if (!isUuid(payload.id)) {
        return jsonResponse({ error: 'Valid scholarship id is required' }, 400, cors.headers);
      }
      const status = clampString(payload.publication_status ?? payload.publicationStatus, 20);
      if (!PUBLICATION_STATUSES.has(status)) {
        return jsonResponse({ error: 'Invalid publication status' }, 400, cors.headers);
      }
      const { data, error } = await adminClient
        .from('scholarships')
        .update({ publication_status: status })
        .eq('id', payload.id.trim())
        .select()
        .single();
      if (error) {
        console.error('toggle_scholarship_status failed', { code: error.code });
        return jsonResponse({ error: 'Unable to update scholarship status' }, 400, cors.headers);
      }
      return jsonResponse({ scholarship: data }, 200, cors.headers);
    }

    if (action === 'delete_scholarship') {
      if (!isUuid(payload.id)) {
        return jsonResponse({ error: 'Valid scholarship id is required' }, 400, cors.headers);
      }
      const { error } = await adminClient.from('scholarships').delete().eq('id', payload.id.trim());
      if (error) {
        console.error('delete_scholarship failed', { code: error.code });
        return jsonResponse({ error: 'Unable to delete scholarship' }, 400, cors.headers);
      }
      return jsonResponse({ deleted: true }, 200, cors.headers);
    }

    // ------------------------------------------------------------------------
    // Upsert learning resource (supports Picture, explicit insert vs update)
    // ------------------------------------------------------------------------
    if (action === 'upsert_learning_resource') {
      const r = (payload.resource && typeof payload.resource === 'object'
        ? payload.resource
        : {}) as Record<string, unknown>;

      const hasId = r.id !== undefined && r.id !== null && String(r.id).trim() !== '';
      if (hasId && !isUuid(r.id)) {
        return jsonResponse({ error: 'Invalid resource id' }, 400, cors.headers);
      }

      const title = clampString(r.title, 160);
      const description = clampString(r.description, 2000);
      const category = clampString(r.category ?? 'Computer Science', 60);
      const instructor = clampString(r.instructor, 100);
      if (title.length < 3 || description.length < 10 || category.length < 2 || instructor.length < 2) {
        return jsonResponse(
          { error: 'Title, description, category, and instructor are required' },
          400,
          cors.headers
        );
      }

      const resourceType = clampString(r.resource_type ?? r.format ?? 'Course', 20);
      if (!RESOURCE_TYPES.has(resourceType)) {
        return jsonResponse({ error: 'Invalid resource type' }, 400, cors.headers);
      }

      const thumbnailUrl = validateMediaUrl(r.thumbnail_url ?? r.thumbnailUrl, LEARNING_MEDIA_PREFIXES);
      const resourceUrl = validateMediaUrl(r.resource_url ?? r.resourceUrl, LEARNING_MEDIA_PREFIXES);
      if (thumbnailUrl === null || resourceUrl === null) {
        return jsonResponse({ error: 'Invalid media URL' }, 400, cors.headers);
      }

      const lessons = validateLessons(r.lessons);
      if (lessons === null) {
        return jsonResponse({ error: 'Invalid lessons list' }, 400, cors.headers);
      }

      const rawDate = r.date_uploaded ?? r.dateUploaded;
      const dateUploaded =
        rawDate === undefined || rawDate === null || String(rawDate).trim() === ''
          ? null
          : isIsoDate(rawDate)
            ? String(rawDate).trim()
            : 'invalid';
      if (dateUploaded === 'invalid') {
        return jsonResponse({ error: 'date_uploaded must be YYYY-MM-DD' }, 400, cors.headers);
      }

      const rawStatus = clampString(r.publication_status ?? r.publicationStatus ?? 'published', 20);
      const publicationStatus = PUBLICATION_STATUSES.has(rawStatus) ? rawStatus : 'published';

      const baseRecord: Record<string, unknown> = {
        title,
        description,
        category,
        subject: clampString(r.subject, 120),
        instructor,
        thumbnail_url: thumbnailUrl,
        resource_url: resourceUrl,
        resource_type: resourceType,
        file_type: clampString(r.file_type ?? r.fileType, 80),
        level_label: clampString(r.level_label ?? r.levelLabel ?? 'Beginner', 40),
        duration: clampString(r.duration ?? '1h 00m', 40),
        date_uploaded: dateUploaded,
        is_available: r.is_available === false || r.isAvailable === false ? false : true,
        unavailable_reason: clampString(r.unavailable_reason ?? r.unavailableReason, 300),
        lessons,
        publication_status: publicationStatus,
      };

      const slug = sanitizeSlug(r.slug);
      if (slug) baseRecord.slug = slug;

      const result = hasId
        ? await adminClient
            .from('learning_resources')
            .update(baseRecord)
            .eq('id', String(r.id).trim())
            .select()
            .single()
        : await adminClient
            .from('learning_resources')
            .insert({ ...baseRecord, created_by: user.id })
            .select()
            .single();

      if (result.error) {
        console.error('upsert_learning_resource failed', { code: result.error.code });
        return jsonResponse({ error: 'Unable to save learning resource' }, 400, cors.headers);
      }
      return jsonResponse({ resource: result.data }, 200, cors.headers);
    }

    if (action === 'delete_learning_resource') {
      if (!isUuid(payload.id)) {
        return jsonResponse({ error: 'Valid resource id is required' }, 400, cors.headers);
      }
      const { error } = await adminClient
        .from('learning_resources')
        .delete()
        .eq('id', payload.id.trim());
      if (error) {
        console.error('delete_learning_resource failed', { code: error.code });
        return jsonResponse({ error: 'Unable to delete learning resource' }, 400, cors.headers);
      }
      return jsonResponse({ deleted: true }, 200, cors.headers);
    }

    // ------------------------------------------------------------------------
    // Announcements (notification fan-out handled automatically by DB trigger)
    // ------------------------------------------------------------------------
    if (action === 'create_announcement') {
      const a = (payload.announcement && typeof payload.announcement === 'object'
        ? payload.announcement
        : {}) as Record<string, unknown>;

      const title = clampString(a.title, 160);
      const summary = clampString(a.summary ?? a.message, 600);
      if (title.length < 3 || summary.length < 5) {
        return jsonResponse({ error: 'Title and summary are required' }, 400, cors.headers);
      }

      const rawTab = clampString(a.target_tab ?? a.actionTab ?? 'scholarships', 30);
      const targetTab = ANNOUNCEMENT_TABS.has(rawTab) ? rawTab : 'scholarships';
      const rawStatus = clampString(a.publication_status ?? a.publicationStatus ?? 'published', 20);
      const publicationStatus = ANNOUNCEMENT_STATUSES.has(rawStatus) ? rawStatus : 'published';
      const imageUrl = validateMediaUrl(a.image_url ?? a.imageUrl, SCHOLARSHIP_MEDIA_PREFIXES);
      if (imageUrl === null) {
        return jsonResponse({ error: 'Invalid announcement image URL' }, 400, cors.headers);
      }

      const { data, error } = await adminClient
        .from('announcements')
        .insert({
          title,
          summary,
          image_url: imageUrl,
          target_tab: targetTab,
          publication_status: publicationStatus,
          created_by: user.id,
        })
        .select()
        .single();
      if (error) {
        console.error('create_announcement failed', { code: error.code });
        return jsonResponse({ error: 'Unable to create announcement' }, 400, cors.headers);
      }
      return jsonResponse({ announcement: data }, 200, cors.headers);
    }

    if (action === 'delete_announcement') {
      if (!isUuid(payload.id)) {
        return jsonResponse({ error: 'Valid announcement id is required' }, 400, cors.headers);
      }
      const { error } = await adminClient.from('announcements').delete().eq('id', payload.id.trim());
      if (error) {
        console.error('delete_announcement failed', { code: error.code });
        return jsonResponse({ error: 'Unable to delete announcement' }, 400, cors.headers);
      }
      return jsonResponse({ deleted: true }, 200, cors.headers);
    }

    // ------------------------------------------------------------------------
    // Scholarship applications (list & review)
    // ------------------------------------------------------------------------
    if (action === 'list_applications') {
      const { page, pageSize, from, to } = parsePagination(payload.page, payload.pageSize, 50, 100);
      const statusFilter = clampString(payload.status, 30);

      let query = adminClient
        .from('applications')
        .select(
          'id, user_id, scholarship_id, application_status, statement, document_url, submitted_at, updated_at',
          { count: 'exact' }
        )
        .order('submitted_at', { ascending: false })
        .range(from, to);

      if (statusFilter && APPLICATION_STATUSES.has(statusFilter)) {
        query = query.eq('application_status', statusFilter);
      }

      const { data: apps, count, error } = await query;
      if (error) {
        console.error('list_applications failed', { code: error.code });
        return jsonResponse({ error: 'Unable to load applications' }, 400, cors.headers);
      }

      const rows = apps ?? [];
      const userIds = Array.from(new Set(rows.map((a) => String(a.user_id))));
      const scholarshipIds = Array.from(new Set(rows.map((a) => String(a.scholarship_id))));

      const [profilesRes, scholarshipsRes] = await Promise.all([
        userIds.length > 0
          ? adminClient.from('profiles').select('id, full_name, email').in('id', userIds)
          : Promise.resolve({ data: [], error: null }),
        scholarshipIds.length > 0
          ? adminClient.from('scholarships').select('id, title').in('id', scholarshipIds)
          : Promise.resolve({ data: [], error: null }),
      ]);

      const profileMap = new Map(
        (profilesRes.data ?? []).map((p) => [String(p.id), p as { full_name: string; email: string }])
      );
      const scholarshipMap = new Map(
        (scholarshipsRes.data ?? []).map((s) => [String(s.id), String((s as { title: string }).title)])
      );

      const enriched = rows.map((a) => {
        const applicant = profileMap.get(String(a.user_id));
        return {
          ...a,
          scholarship_title: scholarshipMap.get(String(a.scholarship_id)) ?? 'Scholarship',
          applicant_name: applicant?.full_name ?? 'Student',
          applicant_email: applicant?.email ?? '',
        };
      });

      return jsonResponse(
        {
          applications: enriched,
          totalCount: count ?? enriched.length,
          page,
          pageSize,
        },
        200,
        cors.headers
      );
    }

    if (action === 'update_application_status') {
      const appId = payload.id ?? payload.applicationId ?? payload.application_id;
      const status = clampString(payload.application_status ?? payload.applicationStatus ?? payload.status, 30);
      if (!isUuid(appId)) {
        return jsonResponse({ error: 'Valid application id is required' }, 400, cors.headers);
      }
      if (!APPLICATION_STATUSES.has(status)) {
        return jsonResponse({ error: 'Invalid application status' }, 400, cors.headers);
      }

      const { data, error } = await adminClient
        .from('applications')
        .update({ application_status: status })
        .eq('id', appId.trim())
        .select('id, application_status, updated_at')
        .maybeSingle();

      if (error || !data) {
        console.error('update_application_status failed', { code: error?.code });
        return jsonResponse({ error: 'Unable to update application status' }, 400, cors.headers);
      }

      return jsonResponse({ application: data }, 200, cors.headers);
    }

    // ------------------------------------------------------------------------
    // Broadcast notification via set-based SQL RPC (no 1,000-row cap)
    // ------------------------------------------------------------------------
    if (action === 'broadcast_notification') {
      const title = clampString(payload.title, 140);
      const message = clampString(payload.message, 500);
      const rawCategory = clampString(payload.category ?? 'announcement', 30);
      const category = NOTIFICATION_CATEGORIES.has(rawCategory) ? rawCategory : 'announcement';

      if (title.length < 2 || message.length < 2) {
        return jsonResponse({ error: 'Title and message are required' }, 400, cors.headers);
      }

      const { data: sentCount, error } = await adminClient.rpc('broadcast_active_notification', {
        p_title: title,
        p_message: message,
        p_category: category,
      });

      if (error) {
        console.error('broadcast_notification RPC failed', { code: error.code });
        return jsonResponse({ error: 'Unable to send notification broadcast' }, 400, cors.headers);
      }

      return jsonResponse({ sentCount: Number(sentCount ?? 0) }, 200, cors.headers);
    }

    return jsonResponse({ error: 'Unsupported action' }, 400, cors.headers);
  } catch (err) {
    console.error('Unhandled admin-actions error', {
      action,
      name: err instanceof Error ? err.name : 'UnknownError',
    });
    return jsonResponse({ error: 'Internal server error' }, 500, cors.headers);
  }
});
