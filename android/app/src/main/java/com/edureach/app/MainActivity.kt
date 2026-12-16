package com.edureach.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.runtime.*
import androidx.lifecycle.viewmodel.compose.viewModel
import com.edureach.app.data.SupabaseClientProvider
import com.edureach.app.ui.screens.*
import com.edureach.app.ui.theme.EduReachTheme
import com.edureach.app.viewmodel.EduReachViewModel

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            EduReachTheme {
                val vm: EduReachViewModel = viewModel()
                val state by vm.uiState.collectAsState()
                var stage by remember { mutableStateOf("splash") }

                when {
                    state.isAuthenticated -> MainAppScaffold(
                        state = state,
                        onToggleBookmark = vm::toggleBookmark,
                        onToggleSaveResource = vm::toggleSaveResource,
                        onSearchChange = vm::updateSearchQuery,
                        onToggleLesson = vm::toggleLessonComplete,
                        onMarkNotificationRead = vm::markNotificationRead,
                        onUpdateProfile = vm::updateProfile,
                        onAdminCreateScholarship = vm::adminCreateScholarship,
                        onAdminToggleScholarshipStatus = vm::adminToggleScholarshipStatus,
                        onAdminBroadcastNotification = vm::adminBroadcastNotification,
                        onRetrySync = vm::refreshWorkspace,
                        onDismissError = vm::clearError,
                        onDeleteAccount = {
                            vm.deleteAccount()
                            stage = "auth"
                        },
                        onLogout = {
                            vm.logout()
                            stage = "auth"
                        }
                    )
                    stage == "splash" -> SplashScreen(onFinished = { stage = "onboarding" })
                    stage == "onboarding" -> OnboardingScreen(onComplete = { stage = "auth" })
                    else -> AuthScreen(
                        errorMessage = state.errorMessage,
                        statusMessage = state.statusMessage,
                        requiresEmailVerification = state.requiresEmailVerification,
                        isSupabaseConfigured = SupabaseClientProvider.isConfigured,
                        onLogin = vm::login,
                        onRegister = vm::register,
                        onResendVerification = vm::resendVerification,
                        onSendPasswordReset = vm::sendPasswordReset,
                        onDemoMode = vm::continueDemoSession
                    )
                }
            }
        }
    }
}
