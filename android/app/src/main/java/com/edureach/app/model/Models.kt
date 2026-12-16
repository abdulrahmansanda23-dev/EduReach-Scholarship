package com.edureach.app.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

enum class AcademicLevel(val label: String) {
    HIGH_SCHOOL("High School"),
    UNDERGRADUATE("Undergraduate"),
    POSTGRADUATE("Postgraduate"),
    DOCTORAL("Doctoral");

    companion object {
        fun fromLabel(label: String?): AcademicLevel =
            entries.firstOrNull { it.label.equals(label, ignoreCase = true) } ?: UNDERGRADUATE
    }
}

enum class UserRole(val value: String) {
    STUDENT("student"),
    ADMIN("admin");

    companion object {
        fun fromValue(value: String?): UserRole =
            if (value.equals("admin", ignoreCase = true)) ADMIN else STUDENT
    }
}

enum class PublicationStatus(val value: String) {
    DRAFT("draft"),
    PUBLISHED("published"),
    ARCHIVED("archived");

    companion object {
        fun fromValue(value: String?): PublicationStatus =
            entries.firstOrNull { it.value.equals(value, ignoreCase = true) } ?: PUBLISHED
    }
}

data class StudentProfile(
    val uid: String = "",
    val fullName: String = "",
    val email: String = "",
    val phoneNumber: String = "",
    val avatarUrl: String = "",
    val institution: String = "",
    val department: String = "",
    val courseOfStudy: String = "",
    val academicLevel: AcademicLevel = AcademicLevel.UNDERGRADUATE,
    val stateOfOrigin: String = "",
    val notificationsEnabled: Boolean = true,
    val role: UserRole = UserRole.STUDENT,
    val createdAt: String = "",
    val updatedAt: String = ""
)

data class Scholarship(
    val id: String,
    val title: String,
    val provider: String,
    val category: String,
    val fundingType: String,
    val amount: String,
    val openingDate: String = "",
    val deadline: String,
    val academicLevel: String,
    val country: String,
    val summary: String,
    val eligibility: List<String>,
    val officialUrl: String,
    val imageUrl: String = "",
    val publicationStatus: PublicationStatus = PublicationStatus.PUBLISHED,
    val featured: Boolean = false
)

@Serializable
data class LessonItem(
    val id: String = "",
    val title: String = "",
    val duration: String = "",
    val type: String = "reading",
    val summary: String = "",
    val content: String = ""
)

data class LearningResource(
    val id: String,
    val title: String,
    val category: String,
    val format: String,
    val levelLabel: String = "Beginner",
    val duration: String,
    val instructor: String,
    val description: String,
    val thumbnailUrl: String = "",
    val resourceUrl: String = "",
    val publicationStatus: PublicationStatus = PublicationStatus.PUBLISHED,
    val lessons: List<LessonItem>
)

data class StudentNotification(
    val id: String,
    val title: String,
    val message: String,
    val category: String,
    val read: Boolean,
    val timeLabel: String
)

data class Announcement(
    val id: String,
    val title: String,
    val summary: String,
    val targetTab: String,
    val publishedAt: String
)

data class AdminDashboardStats(
    val totalStudents: Int = 0,
    val totalScholarships: Int = 0,
    val publishedScholarships: Int = 0,
    val totalResources: Int = 0,
    val publishedResources: Int = 0,
    val totalAnnouncements: Int = 0
)

// Supabase Postgrest DTOs
@Serializable
data class ProfileDto(
    val id: String,
    @SerialName("full_name") val fullName: String,
    val email: String,
    @SerialName("phone_number") val phoneNumber: String? = "",
    @SerialName("avatar_url") val avatarUrl: String? = "",
    val institution: String = "",
    val department: String = "",
    @SerialName("course_of_study") val courseOfStudy: String = "",
    @SerialName("academic_level") val academicLevel: String = "Undergraduate",
    @SerialName("state_of_origin") val stateOfOrigin: String = "",
    @SerialName("notifications_enabled") val notificationsEnabled: Boolean = true,
    @SerialName("created_at") val createdAt: String = "",
    @SerialName("updated_at") val updatedAt: String = ""
)

@Serializable
data class UserRoleDto(
    val role: String = "student"
)

@Serializable
data class ScholarshipDto(
    val id: String,
    val title: String,
    val sponsor: String,
    val description: String,
    @SerialName("eligibility_requirements") val eligibilityRequirements: List<String> = emptyList(),
    @SerialName("eligibility_level") val eligibilityLevel: String = "Undergraduate",
    val category: String,
    @SerialName("funding_type") val fundingType: String = "Full Tuition + Stipend",
    val amount: String = "Full Tuition",
    val location: String = "Nigeria",
    @SerialName("opening_date") val openingDate: String = "",
    @SerialName("application_deadline") val applicationDeadline: String,
    @SerialName("application_url") val applicationUrl: String = "",
    @SerialName("image_url") val imageUrl: String? = "",
    @SerialName("publication_status") val publicationStatus: String = "published",
    val featured: Boolean = false
)

@Serializable
data class SavedScholarshipDto(
    @SerialName("scholarship_id") val scholarshipId: String
)

@Serializable
data class SavedResourceDto(
    @SerialName("resource_id") val resourceId: String
)

@Serializable
data class LearningResourceDto(
    val id: String,
    val title: String,
    val description: String,
    val category: String,
    val instructor: String,
    @SerialName("thumbnail_url") val thumbnailUrl: String? = "",
    @SerialName("resource_url") val resourceUrl: String? = "",
    @SerialName("resource_type") val resourceType: String = "Course",
    @SerialName("level_label") val levelLabel: String = "Beginner",
    val duration: String = "1h 00m",
    val lessons: List<LessonItem> = emptyList(),
    @SerialName("publication_status") val publicationStatus: String = "published"
)

@Serializable
data class LearningProgressDto(
    @SerialName("resource_id") val resourceId: String,
    @SerialName("progress_percentage") val progressPercentage: Int = 0,
    @SerialName("completion_status") val completionStatus: String = "not_started",
    @SerialName("completed_lesson_ids") val completedLessonIds: List<String> = emptyList(),
    @SerialName("is_saved") val isSaved: Boolean = false
)

@Serializable
data class NotificationDto(
    val id: String,
    val title: String,
    val message: String,
    val category: String,
    @SerialName("is_read") val isRead: Boolean = false,
    @SerialName("created_at") val createdAt: String = ""
)

@Serializable
data class AnnouncementDto(
    val id: String,
    val title: String,
    val summary: String,
    @SerialName("target_tab") val targetTab: String = "scholarships",
    @SerialName("published_at") val publishedAt: String = ""
)

@Serializable
data class AdminStatsDto(
    val totalStudents: Int = 0,
    val totalScholarships: Int = 0,
    val publishedScholarships: Int = 0,
    val totalResources: Int = 0,
    val publishedResources: Int = 0,
    val totalAnnouncements: Int = 0
)
