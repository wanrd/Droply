package com.droply.android.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

// Monochrome palette aligned with Droply macOS ThemePalette (light with black accents & pure black dark)
private val LightColors = lightColorScheme(
    primary = Color(0xFF111111),
    onPrimary = Color.White,
    primaryContainer = Color(0xFFE7E8EC),
    onPrimaryContainer = Color(0xFF111111),
    background = Color(0xFFF4F6FB),
    onBackground = Color(0xFF171A21),
    surface = Color.White,
    onSurface = Color(0xFF171A21),
    surfaceVariant = Color(0xFFF1F3F9),
    onSurfaceVariant = Color(0xFF6E7585),
    outline = Color(0xFFE3E7F0),
    error = Color(0xFFDC2626)
)

private val DarkColors = darkColorScheme(
    primary = Color(0xFFF3F3F5),
    onPrimary = Color(0xFF0A0A0C),
    primaryContainer = Color(0xFF222226),
    onPrimaryContainer = Color(0xFFF3F3F5),
    background = Color(0xFF070708),
    onBackground = Color(0xFFF4F4F5),
    surface = Color(0xFF111113),
    onSurface = Color(0xFFF4F4F5),
    surfaceVariant = Color(0xFF1A1A1D),
    onSurfaceVariant = Color(0xFF9C9CA4),
    outline = Color(0xFF27272B),
    error = Color(0xFFF87171)
)

@Composable
fun DroplyTheme(
    darkTheme: Boolean,
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = if (darkTheme) DarkColors else LightColors,
        content = content
    )
}
