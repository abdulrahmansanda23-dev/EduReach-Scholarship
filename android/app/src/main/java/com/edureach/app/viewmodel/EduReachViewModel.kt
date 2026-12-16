package com.edureach.app.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.edureach.app.data.EduReachRepository
import com.edureach.app.model.*
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class EduReachUiState(
    val isAuthenticated: Boolean = false,
    val isDemoMode: Boolean = false,
    val requiresEmailVerification: Boolean = false,
    val pendingVerificationEmail: String = "",
    val profile: StudentProfile = StudentProfile(
        uid = "demo-student",
        fullName = "Abdulrahman Sanda Adamu",
        email = "abdulrahmansanda23@gmail.com",
        institution = "Partner University",
        department = "Faculty of Computing",
        courseOfStudy = "B.Sc. Computer Science",
        academicLevel = AcademicLevel.UNDERGRADUATE,
        stateOfOrigin = "Zamfara State",
        role = UserRole.STUDENT
    ),
    val scholarships: List<Scholarship> = emptyList(),
    val savedScholarshipIds: Set<String> = setOf("sch-aa-yari-zamfara"),
    val learningResources: List<LearningResource> = emptyList(),
    val savedResourceIds: Set<String> = setOf("res-intro-cs"),
    val completedLessons: Map<String, Set<String>> = mapOf("res-intro-cs" to setOf("cs-1")),
    val notifications: List<StudentNotification> = listOf(
        StudentNotification(
            id = "n1",
            title = "Scholarship Deadline Reminder",
            message = "AA Yari Scholarship closes March 15, 2027.",
            category = "scholarship",
            read = false,
            timeLabel = "2h ago"
        )
    ),
    val announcements: List<Announcement> = emptyList(),
    val adminStats: AdminDashboardStats = AdminDashboardStats(),
    val adminStudents: List<StudentProfile> = emptyList(),
    val searchQuery: String = "",
    val selectedCategory: String = "All",
    val statusMessage: String? = null,
    val errorMessage: String? = null,
    val isLoading: Boolean = false
)

class EduReachViewModel(
    private val repository: EduReachRepository = EduReachRepository()
) : ViewModel() {

    private val _uiState = MutableStateFlow(
        EduReachUiState(
            isAuthenticated = repository.currentUserId != null,
            scholarships = repository.getDemoScholarships(),
            learningResources = repository.getDemoLearningResources()
        )
    )
    val uiState: StateFlow<EduReachUiState> = _uiState.asStateFlow()

    init {
        if (repository.currentUserId != null) {
            refreshWorkspace()
        }
    }

    fun refreshWorkspace() {
        if (!repository.isSupabaseConfigured || repository.currentUserId == null) return
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true) }
            repository.fetchWorkspace()
                .onSuccess { ws ->
                    _uiState.update {
                        it.copy(
                            isAuthenticated = true,
                            isDemoMode = false,
                            profile = ws.profile,
                            scholarships = ws.scholarships,
                            learningResources = ws.learningResources,
                            announcements = ws.announcements,
                            savedScholarshipIds = ws.savedScholarshipIds,
                            savedResourceIds = ws.savedResourceIds,
                            completedLessons = ws.completedLessons,
                            notifications = ws.notifications,
                            isLoading = false,
                            errorMessage = null
                        )
                    }
                    if (ws.profile.role == UserRole.ADMIN) {
                        loadAdminDashboard()
                    }
                }
                .onFailure { err ->
                    _uiState.update { it.copy(isLoading = false, errorMessage = err.message ?: "Unable to sync workspace.") }
                }
        }
    }

    fun clearError() {
        _uiState.update { it.copy(errorMessage = null) }
    }

    fun login(email: String, password: String) {
        if (!email.contains("@") || password.length < 6) {
            _uiState.update { it.copy(errorMessage = "Enter a valid email and password (6+ characters).") }
            return
        }
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, errorMessage = null, statusMessage = null) }
            repository.signIn(email, password)
                .onSuccess { refreshWorkspace() }
                .onFailure { err -> _uiState.update { it.copy(isLoading = false, errorMessage = err.message) } }
        }
    }

    fun register(
        fullName: String,
        email: String,
        phoneNumber: String,
        institution: String,
        department: String,
        courseOfStudy: String,
        academicLevel: AcademicLevel,
        stateOfOrigin: String,
        password: String,
        confirmPassword: String
    ) {
        if (fullName.trim().length < 2 || !email.contains("@") || password.length < 8 || password != confirmPassword) {
            _uiState.update { it.copy(errorMessage = "Verify your name, email, and matching 8+ character password.") }
            return
        }
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, errorMessage = null, statusMessage = null) }
            repository.register(
                fullName = fullName,
                email = email,
                password = password,
                phoneNumber = phoneNumber,
                institution = institution,
                department = department,
                courseOfStudy = courseOfStudy,
                academicLevel = academicLevel,
                stateOfOrigin = stateOfOrigin
            ).onSuccess { needsVerification ->
                if (needsVerification) {
                    _uiState.update {
                        it.copy(
                            isLoading = false,
                            requiresEmailVerification = true,
                            pendingVerificationEmail = email.trim(),
                            statusMessage = "Check your email inbox to verify your account before signing in."
                        )
                    }
                } else {
                    refreshWorkspace()
                }
            }.onFailure { err ->
                _uiState.update { it.copy(isLoading = false, errorMessage = err.message) }
            }
        }
    }

    fun resendVerification() {
        val email = _uiState.value.pendingVerificationEmail
        if (email.isBlank()) return
        viewModelScope.launch {
            repository.resendVerification(email)
                .onSuccess { _uiState.update { it.copy(statusMessage = "Verification email resent.") } }
                .onFailure { err -> _uiState.update { it.copy(errorMessage = err.message) } }
        }
    }

    fun sendPasswordReset(email: String) {
        if (!email.contains("@")) {
            _uiState.update { it.copy(errorMessage = "Enter a valid email address.") }
            return
        }
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, errorMessage = null) }
            repository.sendPasswordReset(email)
                .onSuccess {
                    _uiState.update {
                        it.copy(
                            isLoading = false,
                            statusMessage = "Password reset link sent to ${email.trim()}."
                        )
                    }
                }
                .onFailure { err -> _uiState.update { it.copy(isLoading = false, errorMessage = err.message) } }
        }
    }

    fun continueDemoSession(asAdmin: Boolean = false) {
        val role = if (!repository.isSupabaseConfigured && asAdmin) UserRole.ADMIN else UserRole.STUDENT
        _uiState.update {
            it.copy(
                isAuthenticated = true,
                isDemoMode = true,
                errorMessage = null,
                profile = it.profile.copy(role = role),
                adminStats = AdminDashboardStats(
                    totalStudents = 1,
                    totalScholarships = it.scholarships.size,
                    publishedScholarships = it.scholarships.count { s -> s.publicationStatus == PublicationStatus.PUBLISHED },
                    totalResources = it.learningResources.size,
                    publishedResources = it.learningResources.count { r -> r.publicationStatus == PublicationStatus.PUBLISHED },
                    totalAnnouncements = it.announcements.size
                ),
                adminStudents = listOf(it.profile)
            )
        }
    }

    fun toggleBookmark(scholarship: Scholarship) {
        val current = _uiState.value.savedScholarshipIds
        val wasSaved = current.contains(scholarship.id)
        val updated = if (wasSaved) current - scholarship.id else current + scholarship.id
        _uiState.update { it.copy(savedScholarshipIds = updated, errorMessage = null) }
        viewModelScope.launch {
            repository.toggleSavedScholarship(scholarship, wasSaved).onFailure { err ->
                _uiState.update {
                    it.copy(
                        savedScholarshipIds = current,
                        errorMessage = err.message ?: "Unable to update saved scholarship."
                    )
                }
            }
        }
    }

    fun toggleSaveResource(resource: LearningResource) {
        val current = _uiState.value.savedResourceIds
        val wasSaved = current.contains(resource.id)
        val updated = if (wasSaved) current - resource.id else current + resource.id
        _uiState.update { it.copy(savedResourceIds = updated, errorMessage = null) }
        viewModelScope.launch {
            repository.toggleSavedResource(resource.id, wasSaved).onFailure { err ->
                _uiState.update {
                    it.copy(
                        savedResourceIds = current,
                        errorMessage = err.message ?: "Unable to update saved resource."
                    )
                }
            }
        }
    }

    fun toggleLessonComplete(resource: LearningResource, lessonId: String) {
        val currentSet = _uiState.value.completedLessons[resource.id] ?: emptySet()
        val nextSet = if (currentSet.contains(lessonId)) currentSet - lessonId else currentSet + lessonId
        _uiState.update { state ->
            state.copy(completedLessons = state.completedLessons + (resource.id to nextSet))
        }
        val isSaved = _uiState.value.savedResourceIds.contains(resource.id)
        viewModelScope.launch {
            repository.upsertLearningProgress(resource.id, nextSet, resource.lessons.size, isSaved)
                .onFailure { err ->
                    _uiState.update {
                        it.copy(errorMessage = err.message ?: "Unable to save lesson progress.")
                    }
                }
        }
    }

    fun markNotificationRead(notificationId: String?) {
        _uiState.update { state ->
            state.copy(
                notifications = state.notifications.map { n ->
                    if (notificationId == null || n.id == notificationId) n.copy(read = true) else n
                }
            )
        }
        viewModelScope.launch { repository.markNotificationRead(notificationId) }
    }

    fun updateSearchQuery(query: String) {
        _uiState.update { it.copy(searchQuery = query) }
    }

    fun updateCategory(category: String) {
        _uiState.update { it.copy(selectedCategory = category) }
    }

    fun updateProfile(
        fullName: String,
        phoneNumber: String,
        institution: String,
        department: String,
        courseOfStudy: String,
        level: AcademicLevel,
        stateOfOrigin: String
    ) {
        val previous = _uiState.value.profile
        val updated = previous.copy(
            fullName = fullName.trim(),
            phoneNumber = phoneNumber.trim(),
            institution = institution.trim(),
            department = department.trim(),
            courseOfStudy = courseOfStudy.trim(),
            academicLevel = level,
            stateOfOrigin = stateOfOrigin.trim()
        )
        _uiState.update { it.copy(profile = updated, statusMessage = "Profile updated.", errorMessage = null) }
        viewModelScope.launch {
            repository.updateProfile(updated).onFailure { err ->
                _uiState.update {
                    it.copy(
                        profile = previous,
                        errorMessage = err.message ?: "Unable to save profile."
                    )
                }
            }
        }
    }

    fun uploadAvatar(bytes: ByteArray, extension: String) {
        viewModelScope.launch {
            repository.uploadAvatar(bytes, extension)
                .onSuccess { url ->
                    _uiState.update { it.copy(profile = it.profile.copy(avatarUrl = url), statusMessage = "Avatar uploaded.") }
                }
                .onFailure { err -> _uiState.update { it.copy(errorMessage = err.message) } }
        }
    }

    fun loadAdminDashboard() {
        if (_uiState.value.profile.role != UserRole.ADMIN) return
        if (!repository.isSupabaseConfigured) return
        viewModelScope.launch {
            repository.fetchAdminOverview()
                .onSuccess { overview ->
                    _uiState.update {
                        it.copy(adminStats = overview.stats, adminStudents = overview.students)
                    }
                }
                .onFailure { err -> _uiState.update { it.copy(errorMessage = err.message) } }
        }
    }

    fun adminToggleScholarshipStatus(id: String, nextStatus: PublicationStatus) {
        if (_uiState.value.profile.role != UserRole.ADMIN) return
        _uiState.update { state ->
            state.copy(
                scholarships = state.scholarships.map {
                    if (it.id == id) it.copy(publicationStatus = nextStatus) else it
                }
            )
        }
        if (!repository.isSupabaseConfigured) return
        viewModelScope.launch {
            repository.adminToggleScholarshipStatus(id, nextStatus)
                .onSuccess { refreshWorkspace() }
                .onFailure { err -> _uiState.update { it.copy(errorMessage = err.message) } }
        }
    }

    fun adminCreateScholarship(
        title: String,
        sponsor: String,
        category: String,
        level: String,
        amount: String,
        location: String,
        deadline: String,
        url: String,
        summary: String
    ) {
        if (_uiState.value.profile.role != UserRole.ADMIN) return
        if (!repository.isSupabaseConfigured) {
            val item = Scholarship(
                id = "sch-${System.currentTimeMillis()}",
                title = title.trim(),
                provider = sponsor.trim(),
                category = category.trim(),
                fundingType = "Full Tuition + Stipend",
                amount = amount.trim(),
                deadline = deadline.trim(),
                academicLevel = level.trim(),
                country = location.trim(),
                summary = summary.trim(),
                eligibility = emptyList(),
                officialUrl = url.trim(),
                publicationStatus = PublicationStatus.PUBLISHED
            )
            _uiState.update { it.copy(scholarships = listOf(item) + it.scholarships, statusMessage = "Scholarship added.") }
            return
        }
        viewModelScope.launch {
            repository.adminCreateScholarship(title, sponsor, category, level, amount, location, deadline, url, summary)
                .onSuccess { refreshWorkspace() }
                .onFailure { err -> _uiState.update { it.copy(errorMessage = err.message) } }
        }
    }

    fun adminBroadcastNotification(title: String, message: String, category: String) {
        if (_uiState.value.profile.role != UserRole.ADMIN) return
        if (!repository.isSupabaseConfigured) {
            val newNotif = StudentNotification(
                id = "notif-${System.currentTimeMillis()}",
                title = title.trim(),
                message = message.trim(),
                category = category,
                read = false,
                timeLabel = "Just now"
            )
            _uiState.update { it.copy(notifications = listOf(newNotif) + it.notifications, statusMessage = "Notification dispatched.") }
            return
        }
        viewModelScope.launch {
            repository.adminBroadcastNotification(title, message, category)
                .onSuccess {
                    _uiState.update { it.copy(statusMessage = "Notification dispatched.") }
                    refreshWorkspace()
                }
                .onFailure { err -> _uiState.update { it.copy(errorMessage = err.message) } }
        }
    }

    fun deleteAccount() {
        viewModelScope.launch {
            repository.deleteAccount()
                .onSuccess {
                    _uiState.update {
                        EduReachUiState(
                            isAuthenticated = false,
                            scholarships = repository.getDemoScholarships(),
                            learningResources = repository.getDemoLearningResources()
                        )
                    }
                }
                .onFailure { err -> _uiState.update { it.copy(errorMessage = err.message) } }
        }
    }

    fun logout() {
        viewModelScope.launch { repository.signOut() }
        _uiState.update {
            it.copy(
                isAuthenticated = false,
                isDemoMode = false,
                requiresEmailVerification = false,
                profile = it.profile.copy(role = UserRole.STUDENT)
            )
        }
    }
}
