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
    val profile: StudentProfile = StudentProfile(
        uid = "demo-student",
        fullName = "Abdulrahman Sanda Adamu",
        email = "abdulrahmansanda23@gmail.com",
        institution = "Partner University",
        courseOfStudy = "B.Sc. Computer Science",
        academicLevel = AcademicLevel.UNDERGRADUATE
    ),
    val scholarships: List<Scholarship> = emptyList(),
    val savedScholarshipIds: Set<String> = setOf("sch-aa-yari-zamfara"),
    val learningResources: List<LearningResource> = emptyList(),
    val completedLessons: Map<String, Set<String>> = emptyMap(),
    val notifications: List<StudentNotification> = listOf(
        StudentNotification(
            id = "n1",
            title = "Scholarship Deadline Reminder",
            message = "Global STEM Scholars Fellowship closes March 15, 2027.",
            category = "scholarship",
            read = false,
            timeLabel = "2h ago"
        )
    ),
    val searchQuery: String = "",
    val selectedCategory: String = "All",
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

    fun login(email: String, password: String) {
        if (!email.contains("@") || password.length < 6) {
            _uiState.update { it.copy(errorMessage = "Enter a valid email and password (6+ characters).") }
            return
        }
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, errorMessage = null) }
            repository.signIn(email, password)
                .onSuccess { _uiState.update { it.copy(isAuthenticated = true, isLoading = false) } }
                .onFailure { err -> _uiState.update { it.copy(isLoading = false, errorMessage = err.message) } }
        }
    }

    fun register(fullName: String, email: String, password: String, confirmPassword: String) {
        if (fullName.trim().length < 2 || !email.contains("@") || password.length < 8 || password != confirmPassword) {
            _uiState.update { it.copy(errorMessage = "Verify your name, email, and matching 8+ character password.") }
            return
        }
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, errorMessage = null) }
            repository.register(fullName, email, password)
                .onSuccess {
                    _uiState.update {
                        it.copy(
                            isAuthenticated = true,
                            isLoading = false,
                            profile = it.profile.copy(fullName = fullName.trim(), email = email.trim())
                        )
                    }
                }
                .onFailure { err -> _uiState.update { it.copy(isLoading = false, errorMessage = err.message) } }
        }
    }

    fun continueDemoSession() {
        _uiState.update { it.copy(isAuthenticated = true, errorMessage = null) }
    }

    fun toggleBookmark(scholarship: Scholarship) {
        val current = _uiState.value.savedScholarshipIds
        val wasSaved = current.contains(scholarship.id)
        val updated = if (wasSaved) current - scholarship.id else current + scholarship.id
        _uiState.update { it.copy(savedScholarshipIds = updated) }
        viewModelScope.launch {
            repository.toggleSavedScholarship(scholarship, wasSaved)
        }
    }

    fun toggleLessonComplete(resourceId: String, lessonId: String) {
        _uiState.update { state ->
            val currentSet = state.completedLessons[resourceId] ?: emptySet()
            val nextSet = if (currentSet.contains(lessonId)) currentSet - lessonId else currentSet + lessonId
            state.copy(completedLessons = state.completedLessons + (resourceId to nextSet))
        }
    }

    fun updateSearchQuery(query: String) {
        _uiState.update { it.copy(searchQuery = query) }
    }

    fun updateCategory(category: String) {
        _uiState.update { it.copy(selectedCategory = category) }
    }

    fun updateProfile(fullName: String, institution: String, courseOfStudy: String, level: AcademicLevel) {
        val updated = _uiState.value.profile.copy(
            fullName = fullName.trim(),
            institution = institution.trim(),
            courseOfStudy = courseOfStudy.trim(),
            academicLevel = level
        )
        _uiState.update { it.copy(profile = updated) }
        viewModelScope.launch { repository.updateProfile(updated) }
    }

    fun logout() {
        repository.signOut()
        _uiState.update { it.copy(isAuthenticated = false) }
    }
}
