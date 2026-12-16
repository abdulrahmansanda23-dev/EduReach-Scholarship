package com.edureach.app.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.edureach.app.model.PublicationStatus
import com.edureach.app.model.UserRole
import com.edureach.app.ui.theme.AccentBlue
import com.edureach.app.ui.theme.NavyPrimary
import com.edureach.app.ui.theme.TextSecondary
import com.edureach.app.viewmodel.EduReachUiState

@Composable
fun AdminDashboardScreen(
    state: EduReachUiState,
    onCreateScholarship: (
        title: String,
        sponsor: String,
        category: String,
        level: String,
        amount: String,
        location: String,
        deadline: String,
        url: String,
        summary: String
    ) -> Unit,
    onToggleScholarshipStatus: (String, PublicationStatus) -> Unit,
    onBroadcastNotification: (String, String, String) -> Unit
) {
    if (state.profile.role != UserRole.ADMIN) {
        Text("Administrator permission required.", color = MaterialTheme.colorScheme.error)
        return
    }

    var section by remember { mutableIntStateOf(0) }
    var schTitle by remember { mutableStateOf("") }
    var schSponsor by remember { mutableStateOf("") }
    var schDeadline by remember { mutableStateOf("2027-06-30") }
    var schSummary by remember { mutableStateOf("") }
    var notifTitle by remember { mutableStateOf("") }
    var notifBody by remember { mutableStateOf("") }

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("Administrator Dashboard", style = MaterialTheme.typography.headlineLarge)

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf("Stats", "Students", "Scholarships", "Notify").forEachIndexed { idx, label ->
                FilterChip(
                    selected = section == idx,
                    onClick = { section = idx },
                    label = { Text(label) }
                )
            }
        }

        state.statusMessage?.let { Text(it, color = AccentBlue) }
        state.errorMessage?.let { Text(it, color = MaterialTheme.colorScheme.error) }

        when (section) {
            0 -> {
                Card(shape = RoundedCornerShape(16.dp), modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text("Registered Students: ${state.adminStats.totalStudents}")
                        Text("Published Scholarships: ${state.adminStats.publishedScholarships} / ${state.adminStats.totalScholarships}")
                        Text("Learning Modules: ${state.adminStats.publishedResources} / ${state.adminStats.totalResources}")
                        Text("Announcements: ${state.adminStats.totalAnnouncements}")
                    }
                }
            }
            1 -> {
                LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(state.adminStudents) { st ->
                        Card(shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(14.dp)) {
                                Text(st.fullName, style = MaterialTheme.typography.titleMedium)
                                Text("${st.email} · ${st.institution}", color = TextSecondary)
                                Text("${st.department} · ${st.academicLevel.label} · ${st.stateOfOrigin}", color = AccentBlue)
                            }
                        }
                    }
                }
            }
            2 -> {
                LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    item {
                        Card(shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text("Add Scholarship", style = MaterialTheme.typography.titleMedium)
                                OutlinedTextField(value = schTitle, onValueChange = { schTitle = it }, label = { Text("Title") }, modifier = Modifier.fillMaxWidth())
                                OutlinedTextField(value = schSponsor, onValueChange = { schSponsor = it }, label = { Text("Sponsor") }, modifier = Modifier.fillMaxWidth())
                                OutlinedTextField(value = schDeadline, onValueChange = { schDeadline = it }, label = { Text("Deadline (YYYY-MM-DD)") }, modifier = Modifier.fillMaxWidth())
                                OutlinedTextField(value = schSummary, onValueChange = { schSummary = it }, label = { Text("Description") }, modifier = Modifier.fillMaxWidth())
                                Button(
                                    onClick = {
                                        if (schTitle.isNotBlank() && schSponsor.isNotBlank() && schSummary.length >= 10) {
                                            onCreateScholarship(
                                                schTitle,
                                                schSponsor,
                                                "STEM",
                                                "Undergraduate",
                                                "Full Tuition + Stipend",
                                                "Nigeria",
                                                schDeadline,
                                                "https://www.unesco.org/en/education",
                                                schSummary
                                            )
                                            schTitle = ""
                                            schSponsor = ""
                                            schSummary = ""
                                        }
                                    },
                                    colors = ButtonDefaults.buttonColors(containerColor = NavyPrimary),
                                    modifier = Modifier.fillMaxWidth()
                                ) { Text("Save Scholarship") }
                            }
                        }
                    }
                    items(state.scholarships) { sch ->
                        val isPub = sch.publicationStatus == PublicationStatus.PUBLISHED
                        Card(shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth()) {
                            Row(
                                modifier = Modifier.padding(14.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(sch.title, style = MaterialTheme.typography.titleMedium)
                                    Text("${sch.publicationStatus.value} · Due ${sch.deadline}", color = TextSecondary)
                                }
                                TextButton(onClick = {
                                    onToggleScholarshipStatus(
                                        sch.id,
                                        if (isPub) PublicationStatus.DRAFT else PublicationStatus.PUBLISHED
                                    )
                                }) {
                                    Text(if (isPub) "Unpublish" else "Publish")
                                }
                            }
                        }
                    }
                }
            }
            else -> {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = notifTitle, onValueChange = { notifTitle = it }, label = { Text("Notification Title") }, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = notifBody, onValueChange = { notifBody = it }, label = { Text("Message") }, modifier = Modifier.fillMaxWidth())
                    Button(
                        onClick = {
                            if (notifTitle.isNotBlank() && notifBody.isNotBlank()) {
                                onBroadcastNotification(notifTitle, notifBody, "announcement")
                                notifTitle = ""
                                notifBody = ""
                            }
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = NavyPrimary),
                        modifier = Modifier.fillMaxWidth()
                    ) { Text("Dispatch Student Notification") }
                }
            }
        }
    }
}
