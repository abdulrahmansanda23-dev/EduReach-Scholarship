package com.edureach.app.data

import com.edureach.app.model.*
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.UserProfileChangeRequest
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import kotlinx.coroutines.tasks.await

class EduReachRepository(
    private val auth: FirebaseAuth = FirebaseAuth.getInstance(),
    private val firestore: FirebaseFirestore = FirebaseFirestore.getInstance()
) {
    val currentUserId: String? get() = auth.currentUser?.uid

    suspend fun signIn(email: String, password: String): Result<Unit> = runCatching {
        auth.signInWithEmailAndPassword(email.trim(), password).await()
    }

    suspend fun register(fullName: String, email: String, password: String): Result<Unit> = runCatching {
        val result = auth.createUserWithEmailAndPassword(email.trim(), password).await()
        val user = result.user ?: error("Registration failed")
        user.updateProfile(
            UserProfileChangeRequest.Builder().setDisplayName(fullName.trim()).build()
        ).await()

        val profileData = hashMapOf(
            "uid" to user.uid,
            "fullName" to fullName.trim().take(100),
            "email" to email.trim().take(160),
            "institution" to "Partner University",
            "courseOfStudy" to "General Studies",
            "academicLevel" to AcademicLevel.UNDERGRADUATE.label,
            "notificationsEnabled" to true,
            "createdAt" to FieldValue.serverTimestamp(),
            "updatedAt" to FieldValue.serverTimestamp()
        )
        firestore.collection("users").document(user.uid).set(profileData).await()
    }

    suspend fun sendPasswordReset(email: String): Result<Unit> = runCatching {
        auth.sendPasswordResetEmail(email.trim()).await()
    }

    fun signOut() {
        auth.signOut()
    }

    suspend fun toggleSavedScholarship(scholarship: Scholarship, isCurrentlySaved: Boolean): Result<Unit> = runCatching {
        val uid = currentUserId ?: return@runCatching
        val docRef = firestore.collection("users").document(uid)
            .collection("savedScholarships").document(scholarship.id)
        if (isCurrentlySaved) {
            docRef.delete().await()
        } else {
            docRef.set(
                mapOf(
                    "scholarshipId" to scholarship.id,
                    "userId" to uid,
                    "title" to scholarship.title.take(160),
                    "provider" to scholarship.provider.take(140),
                    "savedAt" to FieldValue.serverTimestamp()
                )
            ).await()
        }
    }

    suspend fun updateProfile(profile: StudentProfile): Result<Unit> = runCatching {
        val uid = currentUserId ?: return@runCatching
        firestore.collection("users").document(uid).update(
            mapOf(
                "fullName" to profile.fullName.take(100),
                "institution" to profile.institution.take(140),
                "courseOfStudy" to profile.courseOfStudy.take(120),
                "academicLevel" to profile.academicLevel.label,
                "notificationsEnabled" to profile.notificationsEnabled,
                "updatedAt" to FieldValue.serverTimestamp()
            )
        ).await()
    }

    fun getDemoScholarships(): List<Scholarship> = listOf(
        Scholarship(
            id = "sch-aa-yari-zamfara",
            title = "AA Yari Scholarship For Zamfara Students",
            provider = "AA Yari Educational Foundation",
            category = "Undergraduate",
            fundingType = "Full Tuition + Stipend",
            amount = "Full Tuition + Living Allowance",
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
