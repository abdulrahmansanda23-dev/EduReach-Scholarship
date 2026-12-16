package com.edureach.app.data

import com.edureach.app.model.*
import io.github.jan.tennert.supabase.auth.auth
import io.github.jan.tennert.supabase.auth.OtpType
import io.github.jan.tennert.supabase.auth.providers.builtin.Email
import io.github.jan.tennert.supabase.functions.functions
import io.github.jan.tennert.supabase.postgrest.postgrest
import io.github.jan.tennert.supabase.postgrest.query.Order
import io.github.jan.tennert.supabase.storage.storage
import io.ktor.client.call.body
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.decodeFromJsonElement
import kotlinx.serialization.json.put

data class WorkspacePayload(
    val profile: StudentProfile,
    val scholarships: List<Scholarship>,
    val learningResources: List<LearningResource>,
    val announcements: List<Announcement>,
    val savedScholarshipIds: Set<String>,
    val savedResourceIds: Set<String>,
    val completedLessons: Map<String, Set<String>>,
    val notifications: List<StudentNotification>
)

data class AdminOverviewPayload(
    val stats: AdminDashboardStats,
    val students: List<StudentProfile>
)

class EduReachRepository {
    private val json = Json { ignoreUnknownKeys = true }

    val isSupabaseConfigured: Boolean
        get() = SupabaseClientProvider.isConfigured

    val currentUserId: String?
        get() = if (isSupabaseConfigured) SupabaseClientProvider.client.auth.currentUserOrNull()?.id else null

    suspend fun signIn(email: String, password: String): Result<Unit> = runCatching {
        check(isSupabaseConfigured) { "Configure SUPABASE_URL and SUPABASE_ANON_KEY in android/local.properties." }
        SupabaseClientProvider.client.auth.signInWith(Email) {
            this.email = email.trim()
            this.password = password
        }
    }

    suspend fun register(
        fullName: String,
        email: String,
        password: String,
        phoneNumber: String = "",
        institution: String,
        department: String,
        courseOfStudy: String,
        academicLevel: AcademicLevel,
        stateOfOrigin: String
    ): Result<Boolean> = runCatching {
        check(isSupabaseConfigured) { "Configure SUPABASE_URL and SUPABASE_ANON_KEY in android/local.properties." }
        val auth = SupabaseClientProvider.client.auth
        auth.signUpWith(Email) {
            this.email = email.trim()
            this.password = password
            data = buildJsonObject {
                put("full_name", fullName.trim().take(100))
                put("phone_number", phoneNumber.trim().take(30))
                put("institution", institution.trim().take(140))
                put("department", department.trim().take(120))
                put("course_of_study", courseOfStudy.trim().take(120))
                put("academic_level", academicLevel.label)
                put("state_of_origin", stateOfOrigin.trim().take(80))
            }
        }
        // Returns true if user needs to confirm email before an active session exists
        auth.currentSessionOrNull() == null
    }

    suspend fun resendVerification(email: String): Result<Unit> = runCatching {
        check(isSupabaseConfigured) { "Supabase is not configured." }
        SupabaseClientProvider.client.auth.resendEmail(OtpType.Email.SIGNUP, email.trim())
    }

    suspend fun sendPasswordReset(email: String): Result<Unit> = runCatching {
        check(isSupabaseConfigured) { "Supabase is not configured." }
        SupabaseClientProvider.client.auth.resetPasswordForEmail(email.trim())
    }

    suspend fun signOut() {
        if (isSupabaseConfigured) {
            runCatching { SupabaseClientProvider.client.auth.signOut() }
        }
    }

    suspend fun deleteAccount(): Result<Unit> = runCatching {
        check(isSupabaseConfigured) { "Supabase is not configured." }
        SupabaseClientProvider.client.functions.invoke("delete-account")
        SupabaseClientProvider.client.auth.signOut()
    }

    suspend fun fetchWorkspace(): Result<WorkspacePayload> = runCatching {
        check(isSupabaseConfigured) { "Supabase is not configured." }
        val client = SupabaseClientProvider.client
        val userId = currentUserId ?: error("Not authenticated")

        val profileDto = client.postgrest["profiles"]
            .select { filter { eq("id", userId) } }
            .decodeSingle<ProfileDto>()

        val roles = client.postgrest["user_roles"]
            .select { filter { eq("user_id", userId) } }
            .decodeList<UserRoleDto>()
        val role = if (roles.any { it.role == "admin" }) UserRole.ADMIN else UserRole.STUDENT

        val scholarships = client.postgrest["scholarships"]
            .select {
                if (role != UserRole.ADMIN) filter { eq("publication_status", "published") }
                order("application_deadline", Order.ASCENDING)
            }
            .decodeList<ScholarshipDto>()
            .map {
                Scholarship(
                    id = it.id,
                    title = it.title,
                    provider = it.sponsor,
                    category = it.category,
                    fundingType = it.fundingType,
                    amount = it.amount,
                    openingDate = it.openingDate,
                    deadline = it.applicationDeadline,
                    academicLevel = it.eligibilityLevel,
                    country = it.location,
                    summary = it.description,
                    eligibility = it.eligibilityRequirements,
                    officialUrl = it.applicationUrl,
                    imageUrl = it.imageUrl ?: "",
                    publicationStatus = PublicationStatus.fromValue(it.publicationStatus),
                    featured = it.featured
                )
            }

        val resources = client.postgrest["learning_resources"]
            .select {
                if (role != UserRole.ADMIN) filter { eq("publication_status", "published") }
                order("created_at", Order.DESCENDING)
            }
            .decodeList<LearningResourceDto>()
            .map {
                LearningResource(
                    id = it.id,
                    title = it.title,
                    category = it.category,
                    format = it.resourceType,
                    levelLabel = it.levelLabel,
                    duration = it.duration,
                    instructor = it.instructor,
                    description = it.description,
                    thumbnailUrl = it.thumbnailUrl ?: "",
                    resourceUrl = it.resourceUrl ?: "",
                    publicationStatus = PublicationStatus.fromValue(it.publicationStatus),
                    lessons = it.lessons
                )
            }

        val savedIds = client.postgrest["saved_scholarships"]
            .select { filter { eq("user_id", userId) } }
            .decodeList<SavedScholarshipDto>()
            .map { it.scholarshipId }
            .toSet()

        val savedResources = client.postgrest["saved_resources"]
            .select { filter { eq("user_id", userId) } }
            .decodeList<SavedResourceDto>()
            .map { it.resourceId }
            .toSet()

        val progressRows = client.postgrest["learning_progress"]
            .select { filter { eq("user_id", userId) } }
            .decodeList<LearningProgressDto>()
        val completedMap = progressRows.associate { it.resourceId to it.completedLessonIds.toSet() }

        val notifications = client.postgrest["notifications"]
            .select {
                filter { eq("user_id", userId) }
                order("created_at", Order.DESCENDING)
            }
            .decodeList<NotificationDto>()
            .map {
                StudentNotification(
                    id = it.id,
                    title = it.title,
                    message = it.message,
                    category = it.category,
                    read = it.isRead,
                    timeLabel = it.createdAt.take(10)
                )
            }

        val announcements = client.postgrest["announcements"]
            .select {
                filter { eq("publication_status", "published") }
                order("published_at", Order.DESCENDING)
            }
            .decodeList<AnnouncementDto>()
            .map {
                Announcement(
                    id = it.id,
                    title = it.title,
                    summary = it.summary,
                    targetTab = it.targetTab,
                    publishedAt = it.publishedAt.take(10)
                )
            }

        WorkspacePayload(
            profile = profileDto.toModel(role),
            scholarships = scholarships,
            learningResources = resources,
            announcements = announcements,
            savedScholarshipIds = savedIds,
            savedResourceIds = savedResources,
            completedLessons = completedMap,
            notifications = notifications
        )
    }

    suspend fun updateProfile(profile: StudentProfile): Result<Unit> = runCatching {
        val uid = currentUserId ?: return@runCatching
        SupabaseClientProvider.client.postgrest["profiles"].update(
            buildJsonObject {
                put("full_name", profile.fullName.trim().take(100))
                put("phone_number", profile.phoneNumber.trim().take(30))
                put("institution", profile.institution.trim().take(140))
                put("department", profile.department.trim().take(120))
                put("course_of_study", profile.courseOfStudy.trim().take(120))
                put("academic_level", profile.academicLevel.label)
                put("state_of_origin", profile.stateOfOrigin.trim().take(80))
                put("notifications_enabled", profile.notificationsEnabled)
            }
        ) {
            filter { eq("id", uid) }
        }
    }

    suspend fun uploadAvatar(bytes: ByteArray, extension: String = "jpg"): Result<String> = runCatching {
        val uid = currentUserId ?: error("Not authenticated")
        val cleanExt = extension.lowercase().take(5).ifBlank { "jpg" }
        val path = "$uid/avatar-${System.currentTimeMillis()}.$cleanExt"
        val bucket = SupabaseClientProvider.client.storage.from("avatars")
        bucket.upload(path, bytes) { upsert = true }
        val publicUrl = bucket.publicUrl(path)
        SupabaseClientProvider.client.postgrest["profiles"].update(
            buildJsonObject { put("avatar_url", publicUrl) }
        ) { filter { eq("id", uid) } }
        publicUrl
    }

    suspend fun toggleSavedScholarship(scholarship: Scholarship, isCurrentlySaved: Boolean): Result<Unit> = runCatching {
        val uid = currentUserId ?: return@runCatching
        val table = SupabaseClientProvider.client.postgrest["saved_scholarships"]
        if (isCurrentlySaved) {
            table.delete {
                filter {
                    eq("user_id", uid)
                    eq("scholarship_id", scholarship.id)
                }
            }
        } else {
            table.upsert(
                buildJsonObject {
                    put("user_id", uid)
                    put("scholarship_id", scholarship.id)
                }
            ) { onConflict = "user_id,scholarship_id" }
        }
    }

    suspend fun toggleSavedResource(resourceId: String, isCurrentlySaved: Boolean): Result<Unit> = runCatching {
        val uid = currentUserId ?: return@runCatching
        val table = SupabaseClientProvider.client.postgrest["saved_resources"]
        if (isCurrentlySaved) {
            table.delete {
                filter {
                    eq("user_id", uid)
                    eq("resource_id", resourceId)
                }
            }
        } else {
            table.upsert(
                buildJsonObject {
                    put("user_id", uid)
                    put("resource_id", resourceId)
                }
            ) { onConflict = "user_id,resource_id" }
        }
    }

    suspend fun upsertLearningProgress(
        resourceId: String,
        completedLessons: Set<String>,
        totalLessons: Int,
        isSaved: Boolean
    ): Result<Unit> = runCatching {
        val uid = currentUserId ?: return@runCatching
        val pct = if (totalLessons <= 0) 0 else ((completedLessons.size * 100) / totalLessons).coerceIn(0, 100)
        val status = when {
            pct <= 0 -> "not_started"
            pct >= 100 -> "completed"
            else -> "in_progress"
        }
        SupabaseClientProvider.client.postgrest["learning_progress"].upsert(
            buildJsonObject {
                put("user_id", uid)
                put("resource_id", resourceId)
                put("progress_percentage", pct)
                put("completion_status", status)
                put("completed_lesson_ids", buildJsonArray { completedLessons.forEach { add(JsonPrimitive(it)) } })
                put("is_saved", isSaved)
            }
        ) { onConflict = "user_id,resource_id" }
    }

    suspend fun markNotificationRead(notificationId: String?): Result<Unit> = runCatching {
        val uid = currentUserId ?: return@runCatching
        SupabaseClientProvider.client.postgrest["notifications"].update(
            buildJsonObject { put("is_read", true) }
        ) {
            filter {
                eq("user_id", uid)
                if (notificationId != null) eq("id", notificationId)
            }
        }
    }

    suspend fun fetchAdminOverview(): Result<AdminOverviewPayload> = runCatching {
        val functions = SupabaseClientProvider.client.functions
        val statsJson = functions.invoke(
            "admin-actions",
            body = buildJsonObject { put("action", "get_stats") }
        ).body<JsonObject>()
        val statsDto = json.decodeFromJsonElement<AdminStatsDto>(statsJson)

        val studentsJson = functions.invoke(
            "admin-actions",
            body = buildJsonObject { put("action", "list_students") }
        ).body<JsonObject>()
        val studentsList = json.decodeFromJsonElement<List<ProfileDto>>(studentsJson["students"]!!)
            .map { it.toModel(UserRole.STUDENT) }

        AdminOverviewPayload(
            stats = AdminDashboardStats(
                totalStudents = statsDto.totalStudents,
                totalScholarships = statsDto.totalScholarships,
                publishedScholarships = statsDto.publishedScholarships,
                totalResources = statsDto.totalResources,
                publishedResources = statsDto.publishedResources,
                totalAnnouncements = statsDto.totalAnnouncements
            ),
            students = studentsList
        )
    }

    suspend fun adminToggleScholarshipStatus(id: String, status: PublicationStatus): Result<Unit> = runCatching {
        SupabaseClientProvider.client.functions.invoke(
            "admin-actions",
            body = buildJsonObject {
                put("action", "toggle_scholarship_status")
                put("id", id)
                put("publication_status", status.value)
            }
        )
    }

    suspend fun adminCreateScholarship(
        title: String,
        sponsor: String,
        category: String,
        level: String,
        amount: String,
        location: String,
        deadline: String,
        url: String,
        summary: String
    ): Result<Unit> = runCatching {
        SupabaseClientProvider.client.functions.invoke(
            "admin-actions",
            body = buildJsonObject {
                put("action", "upsert_scholarship")
                put("scholarship", buildJsonObject {
                    put("title", title.trim())
                    put("sponsor", sponsor.trim())
                    put("category", category.trim())
                    put("eligibility_level", level.trim())
                    put("amount", amount.trim())
                    put("location", location.trim())
                    put("application_deadline", deadline.trim())
                    put("application_url", url.trim())
                    put("description", summary.trim())
                    put("publication_status", "published")
                    put("featured", false)
                })
            }
        )
    }

    suspend fun adminBroadcastNotification(title: String, message: String, category: String): Result<Unit> = runCatching {
        SupabaseClientProvider.client.functions.invoke(
            "admin-actions",
            body = buildJsonObject {
                put("action", "broadcast_notification")
                put("title", title.trim())
                put("message", message.trim())
                put("category", category)
            }
        )
    }

    suspend fun adminDeleteScholarship(id: String): Result<Unit> = runCatching {
        SupabaseClientProvider.client.functions.invoke(
            "admin-actions",
            body = buildJsonObject {
                put("action", "delete_scholarship")
                put("id", id)
            }
        )
    }

    suspend fun adminCreateAnnouncement(title: String, summary: String, targetTab: String): Result<Unit> = runCatching {
        SupabaseClientProvider.client.functions.invoke(
            "admin-actions",
            body = buildJsonObject {
                put("action", "create_announcement")
                put("announcement", buildJsonObject {
                    put("title", title.trim())
                    put("summary", summary.trim())
                    put("target_tab", targetTab)
                })
            }
        )
    }

    private fun ProfileDto.toModel(role: UserRole): StudentProfile = StudentProfile(
        uid = id,
        fullName = fullName,
        email = email,
        phoneNumber = phoneNumber ?: "",
        avatarUrl = avatarUrl ?: "",
        institution = institution,
        department = department,
        courseOfStudy = courseOfStudy,
        academicLevel = AcademicLevel.fromLabel(academicLevel),
        stateOfOrigin = stateOfOrigin,
        notificationsEnabled = notificationsEnabled,
        role = role,
        createdAt = createdAt,
        updatedAt = updatedAt
    )

    fun getDemoScholarships(): List<Scholarship> = listOf(
        Scholarship(
            id = "sch-aa-yari-zamfara",
            title = "AA Yari Scholarship For Zamfara Students",
            provider = "AA Yari Educational Foundation",
            category = "Undergraduate",
            fundingType = "Full Tuition + Stipend",
            amount = "Full Tuition + Living Allowance",
            openingDate = "2026-09-01",
            deadline = "2027-03-15",
            academicLevel = "Undergraduate",
            country = "Nigeria & Partner Universities",
            summary = "Supports high-achieving undergraduate students from Zamfara State with full tuition and annual upkeep.",
            eligibility = listOf(
                "Indigene of Zamfara State admitted into an accredited tertiary institution",
                "Minimum CGPA of 3.5 / 5.0",
                "Personal statement outlining academic and community impact goals"
            ),
            officialUrl = "https://www.unesco.org/en/education",
            featured = true
        ),
        Scholarship(
            id = "sch-zamfara-state-scheme",
            title = "Zamfara State Scholarship Scheme",
            provider = "Zamfara State Scholarship Board",
            category = "STEM",
            fundingType = "Tuition Waiver",
            amount = "Annual Tuition Grant",
            openingDate = "2026-08-15",
            deadline = "2027-02-28",
            academicLevel = "Undergraduate",
            country = "Nigeria",
            summary = "State-sponsored academic assistance scheme for students in public universities and colleges.",
            eligibility = listOf(
                "Full-time student enrolled in an accredited tertiary institution",
                "Verified academic transcript from previous session"
            ),
            officialUrl = "https://sdgs.un.org/goals/goal4",
            featured = true
        ),
        Scholarship(
            id = "sch-edureach-merit",
            title = "EduReach Merit Scholarship",
            provider = "EduReach SDG 4 Scholars Fund",
            category = "Leadership",
            fundingType = "Full Tuition + Stipend",
            amount = "$12,000 / year",
            openingDate = "2026-10-01",
            deadline = "2027-04-10",
            academicLevel = "Undergraduate",
            country = "Multi-Region Partner Universities",
            summary = "Awards tuition support and mentorship to students championing peer education and digital literacy.",
            eligibility = listOf(
                "Enrolled or accepted into an undergraduate or postgraduate degree program",
                "Demonstrated academic merit and peer-mentorship involvement"
            ),
            officialUrl = "https://www.unesco.org/en/education",
            featured = true
        ),
        Scholarship(
            id = "sch-daad-research",
            title = "DAAD Development Research Grant (Closed Cycle)",
            provider = "German Academic Exchange Service",
            category = "Research",
            fundingType = "Research Grant",
            amount = "EUR 1,300 / month + Travel",
            openingDate = "2025-09-01",
            deadline = "2026-01-30",
            academicLevel = "Doctoral",
            country = "Germany",
            summary = "Funds doctoral and postdoctoral research addressing SDG 4 educational technology and public infrastructure.",
            eligibility = listOf(
                "Master's degree or active PhD candidacy",
                "Research proposal aligned with education or sustainable development"
            ),
            officialUrl = "https://www.daad.de/en/",
            featured = false
        )
    )

    fun getDemoLearningResources(): List<LearningResource> = listOf(
        LearningResource(
            id = "res-intro-cs",
            title = "Introduction to Computer Science",
            category = "Computer Science",
            format = "Course",
            duration = "6h 20m",
            instructor = "Prof. Kenji Takahashi",
            description = "Foundational computer science concepts covering binary logic, algorithms, and problem solving.",
            lessons = listOf(
                LessonItem("cs-1", "Computational Thinking & Binary Foundations", "30 min", "video", "How computers represent data."),
                LessonItem("cs-2", "Variables, Control Flow & Functions", "45 min", "reading", "Writing modular functions.")
            )
        ),
        LearningResource(
            id = "res-scholarship-essay",
            title = "Winning Scholarship Essays & Personal Statements",
            category = "Scholarship Prep",
            format = "Course",
            duration = "2h 15m",
            instructor = "Dr. Nadia Mensah",
            description = "Step-by-step framework for structuring compelling personal statements and articulating SDG impact.",
            lessons = listOf(
                LessonItem("essay-1", "Understanding Reviewer Rubrics", "25 min", "video", "How committees score leadership and clarity."),
                LessonItem("essay-2", "The Situation-Action-Impact Arc", "35 min", "reading", "Drafting crisp 500-word essays.")
            )
        )
    )
}
