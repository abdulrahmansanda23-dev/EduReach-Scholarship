package com.edureach.app.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

val NavyPrimary = Color(0xFF142B52)
val WhiteSurface = Color(0xFFFFFFFF)
val AccentBlue = Color(0xFF3D52D5)
val SkyBlue = Color(0xFF4A90E2)
val AppBackground = Color(0xFFF5F7FA)
val TextPrimary = Color(0xFF202B3C)
val TextSecondary = Color(0xFF7B8794)

private val EduReachLightColorScheme = lightColorScheme(
    primary = NavyPrimary,
    onPrimary = WhiteSurface,
    secondary = AccentBlue,
    onSecondary = WhiteSurface,
    background = AppBackground,
    onBackground = TextPrimary,
    surface = WhiteSurface,
    onSurface = TextPrimary,
    onSurfaceVariant = TextSecondary
)

private val EduReachTypography = Typography(
    headlineLarge = TextStyle(
        fontWeight = FontWeight.Bold,
        fontSize = 26.sp,
        lineHeight = 32.sp,
        color = NavyPrimary
    ),
    titleLarge = TextStyle(
        fontWeight = FontWeight.SemiBold,
        fontSize = 20.sp,
        lineHeight = 26.sp,
        color = NavyPrimary
    ),
    titleMedium = TextStyle(
        fontWeight = FontWeight.SemiBold,
        fontSize = 16.sp,
        lineHeight = 22.sp,
        color = TextPrimary
    ),
    bodyMedium = TextStyle(
        fontWeight = FontWeight.Normal,
        fontSize = 14.sp,
        lineHeight = 20.sp,
        color = TextPrimary
    ),
    labelMedium = TextStyle(
        fontWeight = FontWeight.Medium,
        fontSize = 12.sp,
        lineHeight = 16.sp,
        color = TextSecondary
    )
)

@Composable
fun EduReachTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = EduReachLightColorScheme,
        typography = EduReachTypography,
        content = content
    )
}
