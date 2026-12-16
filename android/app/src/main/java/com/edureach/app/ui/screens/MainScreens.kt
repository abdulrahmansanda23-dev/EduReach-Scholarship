package com.edureach.app.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.edureach.app.model.*
import com.edureach.app.ui.theme.AccentBlue
import com.edureach.app.ui.theme.NavyPrimary
import com.edureach.app.ui.theme.TextSecondary
import com.edureach.app.viewmodel.EduReachUiState

@Composable
fun MainAppScaffold(
    state: EduReachUiState,
    onToggleBookmark: (Scholarship) -> Unit,
    onToggleSaveResource: (LearningResource) -> Unit,
    onSearchChange: (String) -> Unit,
    onToggleLesson: (LearningResource, String) -> Unit,
    onMarkNotificationRead: (String?) -> Unit,
    onUpdateProfile: (String, String, String, String, String, AcademicLevel, String) -> Unit,
    onAdminCreateScholarship: (String, String, String, String, String, String, String, String, String) -> Unit,
    onAdminToggleScholarshipStatus: (String, PublicationStatus) -> Unit,
    onAdminBroadcastNotification: (String, String, String) -> Unit,
    onRetrySync: () -> Unit = {},
    onDismissError: () -> Unit = {},
    onDeleteAccount: () -> Unit,
    onLogout: () -> Unit
) {
    var selectedTab by remember { mutableIntStateOf(0) }
    var selectedScholarship by remember { mutableStateOf<Scholarship?>(null) }
    var selectedResource by remember { mutableStateOf<LearningResource?>(null) }
    var showNotifications by remember { mutableStateOf(false) }
    var editingProfile by remember { mutableStateOf(false) }
    val isAdmin = state.profile.role == UserRole.ADMIN

    Scaffold(
        bottomBar = {
            if (selectedScholarship == null && selectedResource == null && !showNotifications && !editingProfile) {
                NavigationBar(containerColor = MaterialTheme.colorScheme.surface) {
                    NavigationBarItem(
                        selected = selectedTab == 0,
                        onClick = { selectedTab = 0 },
                        icon = { Icon(Icons.Default.Home, contentDescription = "Home") },
                        label = { Text("Home") }
                    )
                    NavigationBarItem(
                        selected = selectedTab == 1,
                        onClick = { selectedTab = 1 },
                        icon = { Icon(Icons.Default.EmojiEvents, contentDescription = "Scholarships") },
                        label = { Text("Scholarships") }
                    )
                    NavigationBarItem(
                        selected = selectedTab == 2,
                        onClick = { selectedTab = 2 },
                        icon = { Icon(Icons.Default.MenuBook, contentDescription = "Learning") },
                        label = { Text("Learning") }
                    )
                    NavigationBarItem(
                        selected = selectedTab == 3,
                        onClick = { selectedTab = 3 },
                        icon = { Icon(Icons.Default.Person, contentDescription = "Profile") },
                        label = { Text("Profile") }
                    )
                    if (isAdmin) {
                        NavigationBarItem(
                            selected = selectedTab == 4,
                            onClick = { selectedTab = 4 },
                            icon = { Icon(Icons.Default.AdminPanelSettings, contentDescription = "Admin") },
                            label = { Text("Admin") }
                        )
                    }
                }
            }
        }
    ) { padding ->
        Column(modifier = Modifier.fillMaxSize().padding(padding).padding(16.dp)) {
            if (state.isLoading) {
                LinearProgressIndicator(
                    modifier = Modifier.fillMaxWidth().padding(bottom = 10.dp),
                    color = AccentBlue
                )
            }
            if (state.errorMessage != null) {
                Card(
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.errorContainer),
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth().padding(bottom = 12.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(12.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            state.errorMessage,
                            color = MaterialTheme.colorScheme.onErrorContainer,
                            style = MaterialTheme.typography.bodySmall,
                            modifier = Modifier.weight(1f)
                        )
                        TextButton(onClick = onRetrySync) { Text("Retry") }
                        TextButton(onClick = onDismissError) { Text("Dismiss") }
                    }
                }
            }
            Box(modifier = Modifier.weight(1f).fillMaxWidth()) {
                when {
                selectedScholarship != null -> {
                    val item = selectedScholarship!!
                    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        TextButton(onClick = { selectedScholarship = null }) {
                            Text("Back to Scholarships")
                        }
                        Text(item.title, style = MaterialTheme.typography.headlineLarge)
                        Text("${item.provider} · ${item.amount}", color = TextSecondary)
                        Text("Deadline: ${item.deadline}", color = AccentBlue)
                        Text(item.summary, style = MaterialTheme.typography.bodyMedium)
                        Text("Eligibility Requirements", style = MaterialTheme.typography.titleMedium)
                        item.eligibility.forEach { req ->
                            Text("• $req", style = MaterialTheme.typography.bodyMedium)
                        }
                    }
                }
                selectedResource != null -> {
                    val res = selectedResource!!
                    val done = state.completedLessons[res.id] ?: emptySet()
                    val isSaved = state.savedResourceIds.contains(res.id)
                    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            TextButton(onClick = { selectedResource = null }) {
                                Text("Back to Learning")
                            }
                            TextButton(onClick = { onToggleSaveResource(res) }) {
                                Text(if (isSaved) "Saved" else "Save Resource")
                            }
                        }
                        Text(res.title, style = MaterialTheme.typography.headlineLarge)
                        Text("${res.instructor} · ${res.duration}", color = TextSecondary)
                        res.lessons.forEach { lesson ->
                            val isDone = done.contains(lesson.id)
                            Card(
                                onClick = { onToggleLesson(res, lesson.id) },
                                shape = RoundedCornerShape(14.dp),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    modifier = Modifier.padding(14.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(lesson.title, style = MaterialTheme.typography.titleMedium)
                                        Text("${lesson.type} · ${lesson.duration}", color = TextSecondary)
                                    }
                                    Icon(
                                        if (isDone) Icons.Default.CheckCircle else Icons.Default.RadioButtonUnchecked,
                                        contentDescription = "Lesson status",
                                        tint = AccentBlue
                                    )
                                }
                            }
                        }
                    }
                }
                showNotifications -> {
                    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            TextButton(onClick = { showNotifications = false }) { Text("Back") }
                            TextButton(onClick = { onMarkNotificationRead(null) }) { Text("Mark All Read") }
                        }
                        Text("Notifications", style = MaterialTheme.typography.headlineLarge)
                        LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            items(state.notifications) { notif ->
                                Card(
                                    onClick = { onMarkNotificationRead(notif.id) },
                                    shape = RoundedCornerShape(14.dp),
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Column(modifier = Modifier.padding(14.dp)) {
                                        Text("${notif.category} · ${if (notif.read) "Read" else "Unread"}", color = AccentBlue, style = MaterialTheme.typography.labelMedium)
                                        Text(notif.title, style = MaterialTheme.typography.titleMedium)
                                        Text(notif.message, color = TextSecondary)
                                    }
                                }
                            }
                        }
                    }
                }
                editingProfile -> {
                    var fullName by remember { mutableStateOf(state.profile.fullName) }
                    var phoneNumber by remember { mutableStateOf(state.profile.phoneNumber) }
                    var institution by remember { mutableStateOf(state.profile.institution) }
                    var department by remember { mutableStateOf(state.profile.department) }
                    var course by remember { mutableStateOf(state.profile.courseOfStudy) }
                    var origin by remember { mutableStateOf(state.profile.stateOfOrigin) }
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        TextButton(onClick = { editingProfile = false }) { Text("Cancel") }
                        Text("Edit Academic Profile", style = MaterialTheme.typography.headlineLarge)
                        OutlinedTextField(value = fullName, onValueChange = { fullName = it }, label = { Text("Full Name") }, modifier = Modifier.fillMaxWidth())
                        OutlinedTextField(value = phoneNumber, onValueChange = { phoneNumber = it }, label = { Text("Phone Number") }, modifier = Modifier.fillMaxWidth())
                        OutlinedTextField(value = institution, onValueChange = { institution = it }, label = { Text("Institution") }, modifier = Modifier.fillMaxWidth())
                        OutlinedTextField(value = department, onValueChange = { department = it }, label = { Text("Department") }, modifier = Modifier.fillMaxWidth())
                        OutlinedTextField(value = course, onValueChange = { course = it }, label = { Text("Course of Study") }, modifier = Modifier.fillMaxWidth())
                        OutlinedTextField(value = origin, onValueChange = { origin = it }, label = { Text("State of Origin") }, modifier = Modifier.fillMaxWidth())
                        Button(
                            onClick = {
                                onUpdateProfile(fullName, phoneNumber, institution, department, course, state.profile.academicLevel, origin)
                                editingProfile = false
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = NavyPrimary),
                            modifier = Modifier.fillMaxWidth().height(48.dp)
                        ) { Text("Save Profile Changes") }
                    }
                }
                selectedTab == 0 -> {
                    LazyColumn(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                        item {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                Text("Hello, ${state.profile.fullName.substringBefore(" ")}!", style = MaterialTheme.typography.headlineLarge)
                                IconButton(onClick = { showNotifications = true }) {
                                    Icon(Icons.Default.Notifications, contentDescription = "Notifications")
                                }
                            }
                            Spacer(modifier = Modifier.height(8.dp))
                            OutlinedTextField(
                                value = state.searchQuery,
                                onValueChange = onSearchChange,
                                label = { Text("Search scholarships & courses") },
                                modifier = Modifier.fillMaxWidth()
                            )
                        }
                        item { Text("Featured Scholarships", style = MaterialTheme.typography.titleLarge) }
                        items(state.scholarships.filter { it.featured && it.publicationStatus == PublicationStatus.PUBLISHED }) { sch ->
                            Card(
                                onClick = { selectedScholarship = sch },
                                shape = RoundedCornerShape(16.dp),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Column(modifier = Modifier.padding(16.dp)) {
                                    Text("${sch.category} · ${sch.academicLevel}", color = AccentBlue, style = MaterialTheme.typography.labelMedium)
                                    Text(sch.title, style = MaterialTheme.typography.titleMedium)
                                    Text("${sch.amount} · Due ${sch.deadline}", color = TextSecondary)
                                }
                            }
                        }
                    }
                }
                selectedTab == 1 -> {
                    val filtered = state.scholarships.filter {
                        it.publicationStatus == PublicationStatus.PUBLISHED &&
                            (state.searchQuery.isBlank() || it.title.contains(state.searchQuery, ignoreCase = true))
                    }
                    LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        item { Text("Scholarships", style = MaterialTheme.typography.headlineLarge) }
                        items(filtered) { sch ->
                            val isSaved = state.savedScholarshipIds.contains(sch.id)
                            Card(
                                onClick = { selectedScholarship = sch },
                                shape = RoundedCornerShape(16.dp),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(modifier = Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(sch.title, style = MaterialTheme.typography.titleMedium)
                                        Text("${sch.provider} · ${sch.deadline}", color = TextSecondary)
                                    }
                                    IconButton(onClick = { onToggleBookmark(sch) }) {
                                        Icon(
                                            if (isSaved) Icons.Default.Bookmark else Icons.Default.BookmarkBorder,
                                            contentDescription = "Save scholarship",
                                            tint = AccentBlue
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
                selectedTab == 2 -> {
                    LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        item { Text("Learning Resources", style = MaterialTheme.typography.headlineLarge) }
                        items(state.learningResources.filter { it.publicationStatus == PublicationStatus.PUBLISHED }) { res ->
                            val isSaved = state.savedResourceIds.contains(res.id)
                            Card(
                                onClick = { selectedResource = res },
                                shape = RoundedCornerShape(16.dp),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(modifier = Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text("${res.format} · ${res.duration}", color = AccentBlue, style = MaterialTheme.typography.labelMedium)
                                        Text(res.title, style = MaterialTheme.typography.titleMedium)
                                        Text(res.description, color = TextSecondary)
                                    }
                                    IconButton(onClick = { onToggleSaveResource(res) }) {
                                        Icon(
                                            if (isSaved) Icons.Default.Bookmark else Icons.Default.BookmarkBorder,
                                            contentDescription = "Save resource",
                                            tint = AccentBlue
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
                selectedTab == 4 && isAdmin -> {
                    AdminDashboardScreen(
                        state = state,
                        onCreateScholarship = onAdminCreateScholarship,
                        onToggleScholarshipStatus = onAdminToggleScholarshipStatus,
                        onBroadcastNotification = onAdminBroadcastNotification
                    )
                }
                else -> {
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text("My Profile", style = MaterialTheme.typography.headlineLarge)
                        Text(state.profile.fullName, style = MaterialTheme.typography.titleLarge)
                        Text(state.profile.email, color = TextSecondary)
                        if (state.profile.phoneNumber.isNotBlank()) {
                            Text(state.profile.phoneNumber, color = TextSecondary)
                        }
                        Text("${state.profile.institution} · ${state.profile.department}")
                        Text("${state.profile.courseOfStudy} · ${state.profile.academicLevel.label} · ${state.profile.stateOfOrigin}")
                        Spacer(modifier = Modifier.height(8.dp))
                        Button(
                            onClick = { editingProfile = true },
                            colors = ButtonDefaults.buttonColors(containerColor = AccentBlue),
                            modifier = Modifier.fillMaxWidth().height(46.dp)
                        ) { Text("Edit Profile") }
                        OutlinedButton(
                            onClick = { showNotifications = true },
                            modifier = Modifier.fillMaxWidth().height(46.dp)
                        ) { Text("Notifications (${state.notifications.count { !it.read }} unread)") }
                        Button(
                            onClick = onLogout,
                            colors = ButtonDefaults.buttonColors(containerColor = NavyPrimary),
                            modifier = Modifier.fillMaxWidth().height(48.dp)
                        ) { Text("Logout") }
                        TextButton(
                            onClick = onDeleteAccount,
                            modifier = Modifier.align(Alignment.CenterHorizontally)
                        ) { Text("Delete Account", color = MaterialTheme.colorScheme.error) }
                    }
                }
            }
            }
        }
    }
}
