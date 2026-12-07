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
import com.edureach.app.model.LearningResource
import com.edureach.app.model.Scholarship
import com.edureach.app.ui.theme.AccentBlue
import com.edureach.app.ui.theme.NavyPrimary
import com.edureach.app.ui.theme.TextSecondary
import com.edureach.app.viewmodel.EduReachUiState

@Composable
fun MainAppScaffold(
    state: EduReachUiState,
    onToggleBookmark: (Scholarship) -> Unit,
    onSearchChange: (String) -> Unit,
    onToggleLesson: (String, String) -> Unit,
    onLogout: () -> Unit
) {
    var selectedTab by remember { mutableIntStateOf(0) }
    var selectedScholarship by remember { mutableStateOf<Scholarship?>(null) }
    var selectedResource by remember { mutableStateOf<LearningResource?>(null) }

    Scaffold(
        bottomBar = {
            if (selectedScholarship == null && selectedResource == null) {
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
                }
            }
        }
    ) { padding ->
        Box(modifier = Modifier.fillMaxSize().padding(padding).padding(16.dp)) {
            when {
                selectedScholarship != null -> {
                    val item = selectedScholarship!!
                    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        TextButton(onClick = { selectedScholarship = null }) {
                            Text("Back to Scholarships")
                        }
                        Text(item.title, style = MaterialTheme.typography.headlineLarge)
                        Text("${item.provider} · ${item.amount}", color = TextSecondary)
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
                    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        TextButton(onClick = { selectedResource = null }) {
                            Text("Back to Learning")
                        }
                        Text(res.title, style = MaterialTheme.typography.headlineLarge)
                        Text("${res.instructor} · ${res.duration}", color = TextSecondary)
                        res.lessons.forEach { lesson ->
                            val isDone = done.contains(lesson.id)
                            Card(
                                onClick = { onToggleLesson(res.id, lesson.id) },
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
                selectedTab == 0 -> {
                    LazyColumn(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                        item {
                            Text("Welcome back, ${state.profile.fullName.substringBefore(" ")}", style = MaterialTheme.typography.headlineLarge)
                            Spacer(modifier = Modifier.height(8.dp))
                            OutlinedTextField(
                                value = state.searchQuery,
                                onValueChange = onSearchChange,
                                label = { Text("Search scholarships & courses") },
                                modifier = Modifier.fillMaxWidth()
                            )
                        }
                        item { Text("Featured Scholarships", style = MaterialTheme.typography.titleLarge) }
                        items(state.scholarships.filter { it.featured }) { sch ->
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
                        state.searchQuery.isBlank() || it.title.contains(state.searchQuery, ignoreCase = true)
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
                        item { Text("Learning Hub", style = MaterialTheme.typography.headlineLarge) }
                        items(state.learningResources) { res ->
                            Card(
                                onClick = { selectedResource = res },
                                shape = RoundedCornerShape(16.dp),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Column(modifier = Modifier.padding(16.dp)) {
                                    Text("${res.format} · ${res.duration}", color = AccentBlue, style = MaterialTheme.typography.labelMedium)
                                    Text(res.title, style = MaterialTheme.typography.titleMedium)
                                    Text(res.description, color = TextSecondary)
                                }
                            }
                        }
                    }
                }
                else -> {
                    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text("Student Profile", style = MaterialTheme.typography.headlineLarge)
                        Text(state.profile.fullName, style = MaterialTheme.typography.titleLarge)
                        Text(state.profile.email, color = TextSecondary)
                        Text("${state.profile.institution} · ${state.profile.courseOfStudy}")
                        Spacer(modifier = Modifier.height(16.dp))
                        Button(
                            onClick = onLogout,
                            colors = ButtonDefaults.buttonColors(containerColor = NavyPrimary),
                            modifier = Modifier.fillMaxWidth().height(48.dp)
                        ) {
                            Text("Logout")
                        }
                    }
                }
            }
        }
    }
}
