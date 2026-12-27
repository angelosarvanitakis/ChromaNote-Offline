# ChromaNote Offline (Native Android — Kotlin)

100% offline-first Android notepad application inspired by ColorNote Notepad Notes. No `INTERNET` permission, no cloud sync, no login, no external APIs, and no analytics.

## Features
- **Localization**: Full English (`values/strings.xml`) and Greek (`values-el/strings.xml`) support with in-app language switcher using `AppCompatDelegate.setApplicationLocales`.
- **Room Database**: Local SQLite persistence for text notes, checklists, colors, reminders, pins, locks, trash/archive folders, and settings.
- **Core Note Types**:
  - Text Notes with custom ruled `LinedEditText`, paste as plain text, clickable URLs, and internal `[[Note Title]]` Wiki Links.
  - Checklists with Edit Mode (drag-and-drop via `ItemTouchHelper` + up/down buttons + delete) and View Mode (tap to strikethrough; auto-strikethrough title when all items are completed).
- **Home Screen Widgets**: Resizable `StickyNoteWidgetProvider` (1x1, 2x2, 4x2) with `WidgetConfigActivity`, color tinting, automatic updates on edit, and tap-to-open.
- **Organization**: 9 colors, Light & Dark themes, Pin to top, List / Grid / Details views, sorting (modified, created, alphabetically, color), quick color filter, real-time search, Trash & Archive.
- **Calendar, Reminders & Security**: Monthly calendar linked to dates, `AlarmManager` + `NotificationChannel` + `BOOT_COMPLETED` receiver, and SHA-256 Master PIN locking.
- **Offline Backup**: JSON Export/Import via Android Storage Access Framework (`ACTION_CREATE_DOCUMENT` / `ACTION_OPEN_DOCUMENT`).

## Building the APK via GitHub Actions
Push this project to a GitHub repository. The workflow at `.github/workflows/build-apk.yml` automatically:
1. Sets up JDK 17 (`temurin`).
2. Bootstraps the Gradle 8.10.2 wrapper if `gradle-wrapper.jar` is absent and runs `chmod +x gradlew`.
3. Runs `./gradlew assembleDebug --no-daemon`.
4. Uploads `app/build/outputs/apk/debug/app-debug.apk` as a downloadable artifact.
