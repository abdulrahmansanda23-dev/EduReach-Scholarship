package com.edureach.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.School
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import com.edureach.app.model.AcademicLevel
import com.edureach.app.ui.theme.AccentBlue
import com.edureach.app.ui.theme.NavyPrimary
import com.edureach.app.ui.theme.TextSecondary
import kotlinx.coroutines.delay

@Composable
fun SplashScreen(onFinished: () -> Unit) {
    LaunchedEffect(Unit) {
        delay(1400)
        onFinished()
    }
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(NavyPrimary)
            .padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        Icon(
            imageVector = Icons.Default.School,
            contentDescription = "EduReach Logo",
            tint = AccentBlue,
            modifier = Modifier.size(64.dp)
        )
        Spacer(modifier = Modifier.height(16.dp))
        Text("EduReach", style = MaterialTheme.typography.headlineLarge, color = Color.White)
        Spacer(modifier = Modifier.height(8.dp))
        Text(
            "Learn · Access · Achieve",
            style = MaterialTheme.typography.bodyMedium,
            color = Color(0xFFE2E8F0)
        )
    }
}

@Composable
fun OnboardingScreen(onComplete: () -> Unit) {
    val slides = listOf(
        "Welcome to EduReach!" to "Your gateway to scholarships, learning resources and education opportunities.",
        "Discover opportunities." to "Find Scholarships, programs and opportunities tailored for you.",
        "Learn, Grow and succeed." to "Access quality learning resources, develop new skills and prepare yourself for a brighter future."
    )
    var step by remember { mutableIntStateOf(0) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(24.dp),
        verticalArrangement = Arrangement.SpaceBetween
    ) {
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
            TextButton(onClick = onComplete) {
                Text("Skip", color = TextSecondary)
            }
        }
        Column(modifier = Modifier.fillMaxWidth()) {
            Text(
                "Step ${step + 1} of ${slides.size}",
                style = MaterialTheme.typography.labelMedium,
                color = AccentBlue
            )
            Spacer(modifier = Modifier.height(12.dp))
            Text(slides[step].first, style = MaterialTheme.typography.headlineLarge)
            Spacer(modifier = Modifier.height(12.dp))
            Text(slides[step].second, style = MaterialTheme.typography.bodyMedium, color = TextSecondary)
        }
        Button(
            onClick = { if (step < slides.lastIndex) step++ else onComplete() },
            modifier = Modifier.fillMaxWidth().height(50.dp),
            shape = RoundedCornerShape(14.dp),
            colors = ButtonDefaults.buttonColors(containerColor = AccentBlue)
        ) {
            Text(if (step == 0) "Get Started" else "Next", fontWeight = FontWeight.SemiBold)
        }
    }
}

private enum class AuthSubMode { LOGIN, REGISTER, FORGOT }

@Composable
fun AuthScreen(
    errorMessage: String?,
    statusMessage: String?,
    requiresEmailVerification: Boolean,
    isSupabaseConfigured: Boolean,
    onLogin: (String, String) -> Unit,
    onRegister: (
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
    ) -> Unit,
    onResendVerification: () -> Unit,
    onSendPasswordReset: (String) -> Unit,
    onDemoMode: (Boolean) -> Unit
) {
    var mode by remember { mutableStateOf(AuthSubMode.LOGIN) }
    var fullName by remember { mutableStateOf("") }
    var email by remember { mutableStateOf("") }
    var phoneNumber by remember { mutableStateOf("") }
    var institution by remember { mutableStateOf("Partner University") }
    var department by remember { mutableStateOf("Faculty of Computing") }
    var courseOfStudy by remember { mutableStateOf("B.Sc. Computer Science") }
    var academicLevel by remember { mutableStateOf(AcademicLevel.UNDERGRADUATE) }
    var stateOfOrigin by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var confirmPassword by remember { mutableStateOf("") }
    var passwordVisible by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(24.dp),
        verticalArrangement = Arrangement.Center
    ) {
        Text(
            when (mode) {
                AuthSubMode.REGISTER -> "Create Student Account"
                AuthSubMode.FORGOT -> "Reset Password"
                AuthSubMode.LOGIN -> "Welcome to EduReach"
            },
            style = MaterialTheme.typography.headlineLarge
        )
        Spacer(modifier = Modifier.height(16.dp))

        if (errorMessage != null) {
            Text(errorMessage, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodyMedium)
            Spacer(modifier = Modifier.height(10.dp))
        }
        if (statusMessage != null) {
            Text(statusMessage, color = AccentBlue, style = MaterialTheme.typography.bodyMedium)
            Spacer(modifier = Modifier.height(10.dp))
        }
        if (requiresEmailVerification) {
            TextButton(onClick = onResendVerification) {
                Text("Resend Verification Email")
            }
        }

        if (mode == AuthSubMode.REGISTER) {
            OutlinedTextField(
                value = fullName,
                onValueChange = { fullName = it },
                label = { Text("Full Name") },
                modifier = Modifier.fillMaxWidth()
            )
            Spacer(modifier = Modifier.height(10.dp))
            OutlinedTextField(
                value = phoneNumber,
                onValueChange = { phoneNumber = it },
                label = { Text("Phone Number (Optional)") },
                modifier = Modifier.fillMaxWidth()
            )
            Spacer(modifier = Modifier.height(10.dp))
            OutlinedTextField(
                value = institution,
                onValueChange = { institution = it },
                label = { Text("Institution") },
                modifier = Modifier.fillMaxWidth()
            )
            Spacer(modifier = Modifier.height(10.dp))
            OutlinedTextField(
                value = department,
                onValueChange = { department = it },
                label = { Text("Department") },
                modifier = Modifier.fillMaxWidth()
            )
            Spacer(modifier = Modifier.height(10.dp))
            OutlinedTextField(
                value = courseOfStudy,
                onValueChange = { courseOfStudy = it },
                label = { Text("Course of Study") },
                modifier = Modifier.fillMaxWidth()
            )
            Spacer(modifier = Modifier.height(10.dp))
            OutlinedTextField(
                value = stateOfOrigin,
                onValueChange = { stateOfOrigin = it },
                label = { Text("State of Origin") },
                modifier = Modifier.fillMaxWidth()
            )
            Spacer(modifier = Modifier.height(10.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                AcademicLevel.entries.forEach { lvl ->
                    FilterChip(
                        selected = academicLevel == lvl,
                        onClick = { academicLevel = lvl },
                        label = { Text(lvl.label) }
                    )
                }
            }
            Spacer(modifier = Modifier.height(10.dp))
        }

        OutlinedTextField(
            value = email,
            onValueChange = { email = it },
            label = { Text("Email Address") },
            modifier = Modifier.fillMaxWidth()
        )
        Spacer(modifier = Modifier.height(10.dp))

        if (mode != AuthSubMode.FORGOT) {
            OutlinedTextField(
                value = password,
                onValueChange = { password = it },
                label = { Text("Password") },
                visualTransformation = if (passwordVisible) VisualTransformation.None else PasswordVisualTransformation(),
                trailingIcon = {
                    IconButton(onClick = { passwordVisible = !passwordVisible }) {
                        Icon(
                            if (passwordVisible) Icons.Default.VisibilityOff else Icons.Default.Visibility,
                            contentDescription = "Toggle password visibility"
                        )
                    }
                },
                modifier = Modifier.fillMaxWidth()
            )
        }

        if (mode == AuthSubMode.REGISTER) {
            Spacer(modifier = Modifier.height(10.dp))
            OutlinedTextField(
                value = confirmPassword,
                onValueChange = { confirmPassword = it },
                label = { Text("Confirm Password") },
                visualTransformation = PasswordVisualTransformation(),
                modifier = Modifier.fillMaxWidth()
            )
        }

        Spacer(modifier = Modifier.height(18.dp))
        Button(
            onClick = {
                when (mode) {
                    AuthSubMode.REGISTER -> onRegister(
                        fullName,
                        email,
                        phoneNumber,
                        institution,
                        department,
                        courseOfStudy,
                        academicLevel,
                        stateOfOrigin,
                        password,
                        confirmPassword
                    )
                    AuthSubMode.FORGOT -> onSendPasswordReset(email)
                    AuthSubMode.LOGIN -> onLogin(email, password)
                }
            },
            modifier = Modifier.fillMaxWidth().height(50.dp),
            shape = RoundedCornerShape(14.dp),
            colors = ButtonDefaults.buttonColors(containerColor = NavyPrimary)
        ) {
            Text(
                when (mode) {
                    AuthSubMode.REGISTER -> "Create Account"
                    AuthSubMode.FORGOT -> "Send Reset Link"
                    AuthSubMode.LOGIN -> "Sign In"
                }
            )
        }

        if (mode == AuthSubMode.LOGIN) {
            TextButton(
                onClick = { mode = AuthSubMode.FORGOT },
                modifier = Modifier.align(Alignment.End)
            ) {
                Text("Forgot Password?")
            }
        }

        Spacer(modifier = Modifier.height(8.dp))
        OutlinedButton(
            onClick = { onDemoMode(false) },
            modifier = Modifier.fillMaxWidth().height(48.dp),
            shape = RoundedCornerShape(14.dp)
        ) {
            Text("Explore Student Workspace")
        }

        if (!isSupabaseConfigured) {
            Spacer(modifier = Modifier.height(8.dp))
            TextButton(
                onClick = { onDemoMode(true) },
                modifier = Modifier.align(Alignment.CenterHorizontally)
            ) {
                Text("Preview Administrator Dashboard")
            }
        }

        TextButton(
            onClick = {
                mode = if (mode == AuthSubMode.REGISTER) AuthSubMode.LOGIN else AuthSubMode.REGISTER
            },
            modifier = Modifier.align(Alignment.CenterHorizontally)
        ) {
            Text(if (mode == AuthSubMode.REGISTER) "Already have an account? Sign In" else "New student? Register")
        }
    }
}
