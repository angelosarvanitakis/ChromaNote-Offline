package com.chromanote.offline.data

import android.graphics.Color

enum class NoteColor(
    val key: String,
    val bgLightHex: String,
    val bgDarkHex: String,
    val headerHex: String,
    val textLightHex: String,
    val textDarkHex: String,
    val sortOrder: Int
) {
    YELLOW("yellow", "#FFF3A8", "#4B421A", "#E8C840", "#2A2411", "#FFF8D4", 0),
    ORANGE("orange", "#FFD9B3", "#4E3019", "#F09B48", "#301D0C", "#FFE8D1", 1),
    RED("red", "#FFCDD2", "#4E2226", "#E57373", "#311417", "#FFE3E6", 2),
    GREEN("green", "#CDECCF", "#214225", "#66BB6A", "#142916", "#DEF4DF", 3),
    BLUE("blue", "#CCE5FF", "#1D3852", "#4FA3F7", "#102438", "#DFEEFF", 4),
    PURPLE("purple", "#E2D1FA", "#372452", "#A47BE5", "#221436", "#F0E6FF", 5),
    BLACK("black", "#242426", "#161618", "#0F0F10", "#F3F3F5", "#F3F3F5", 6),
    GREY("grey", "#E4E4E7", "#2F3033", "#A1A1AA", "#1E1E21", "#ECEDF0", 7),
    WHITE("white", "#FFFFFF", "#232325", "#D4D4D8", "#1C1B18", "#F2F2F0", 8);

    fun bgColor(isDarkTheme: Boolean): Int =
        Color.parseColor(if (isDarkTheme) bgDarkHex else bgLightHex)

    fun headerColor(): Int = Color.parseColor(headerHex)

    fun textColor(isDarkTheme: Boolean): Int =
        Color.parseColor(if (isDarkTheme || this == BLACK) textDarkHex else textLightHex)

    fun secondaryTextColor(isDarkTheme: Boolean): Int {
        val base = textColor(isDarkTheme)
        return Color.argb(175, Color.red(base), Color.green(base), Color.blue(base))
    }

    fun isDarkSurface(isDarkTheme: Boolean): Boolean = isDarkTheme || this == BLACK

    companion object {
        fun fromKey(key: String?): NoteColor =
            entries.firstOrNull { it.key.equals(key, ignoreCase = true) } ?: YELLOW
    }
}
