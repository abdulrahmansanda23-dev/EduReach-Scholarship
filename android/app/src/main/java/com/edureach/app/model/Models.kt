package com.edureach.app.model

enum class AcademicLevel(val label: String) {
    HIGH_SCHOOL("High School"),
    UNDERGRADUATE("Undergraduate"),
    POSTGRADUATE("Postgraduate"),
    DOCTORAL("Doctoral")
}

data class StudentProfile(
    val uid: String = "",
    val fullName: String = "",
    val email: String = "",
    val institution: String = "",
    val courseOfStudy: String = "",
    val academicLevel: AcademicLevel = AcademicLevel.UNDERGRADUATE,
    val notificationsEnabled: Boolean = true
)

data class Scholarship(
    val id: String,
    val title: String,
    val provider: String,
    val category: String,
    val fundingType: String,
    val amount: String,
    val deadline: String,
    val academicLevel: String,
    val country: String,
    val summary: String,
    val eligibility: List<String>,
    val officialUrl: String,
    val featured: Boolean = false
)

data class LessonItem(
    val id: String,
    val title: String,
    val duration: String,
    val type: String,
    val summary: String
)

data class LearningResource(
    val id: String,
    val title: String,
    val category: String,
    val format: String,
    val duration: String,
    val instructor: String,
    val description: String,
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
