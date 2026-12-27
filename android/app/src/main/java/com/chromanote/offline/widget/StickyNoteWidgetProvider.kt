package com.chromanote.offline.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.os.Bundle
import android.widget.RemoteViews
import com.chromanote.offline.R
import com.chromanote.offline.data.AppDatabase
import com.chromanote.offline.data.NoteColor
import com.chromanote.offline.data.NoteRepository
import com.chromanote.offline.data.NoteType
import com.chromanote.offline.ui.ChecklistEditorActivity
import com.chromanote.offline.ui.MainActivity
import com.chromanote.offline.ui.TextNoteEditorActivity
import com.chromanote.offline.util.WidgetHelper
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class StickyNoteWidgetProvider : AppWidgetProvider() {

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        val pendingResult = goAsync()
        CoroutineScope(Dispatchers.IO).launch {
            try {
                for (widgetId in appWidgetIds) {
                    updateAppWidget(context, appWidgetManager, widgetId)
                }
            } finally {
                pendingResult.finish()
            }
        }
    }

    override fun onAppWidgetOptionsChanged(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetId: Int,
        newOptions: Bundle
    ) {
        val pendingResult = goAsync()
        CoroutineScope(Dispatchers.IO).launch {
            try {
                updateAppWidget(context, appWidgetManager, appWidgetId)
            } finally {
                pendingResult.finish()
            }
        }
    }

    override fun onDeleted(context: Context, appWidgetIds: IntArray) {
        appWidgetIds.forEach { WidgetHelper.removeWidgetBinding(context, it) }
    }

    companion object {
        suspend fun updateAppWidget(
            context: Context,
            appWidgetManager: AppWidgetManager,
            appWidgetId: Int
        ) {
            val options = appWidgetManager.getAppWidgetOptions(appWidgetId)
            val minWidth = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 110)
            val minHeight = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 110)
            val isCompact = minWidth < 120 && minHeight < 120

            val noteId = WidgetHelper.getNoteIdForWidget(context, appWidgetId)
            val repo = NoteRepository(context, AppDatabase.getInstance(context).noteDao())
            val bundle = if (noteId > 0L) repo.getNoteWithDetails(noteId) else null

            val isDark = (context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) ==
                Configuration.UI_MODE_NIGHT_YES

            val views = RemoteViews(context.packageName, R.layout.widget_sticky_note)

            if (bundle == null) {
                val fallbackColor = NoteColor.YELLOW
                views.setInt(R.id.widgetRoot, "setBackgroundColor", fallbackColor.bgColor(isDark))
                views.setInt(R.id.widgetAccentBar, "setBackgroundColor", fallbackColor.headerColor())
                views.setTextViewText(R.id.widgetTitle, context.getString(R.string.app_name))
                views.setTextColor(R.id.widgetTitle, fallbackColor.textColor(isDark))
                views.setTextViewText(
                    R.id.widgetPreview,
                    context.getString(R.string.widget_note_missing)
                )
                views.setTextColor(R.id.widgetPreview, fallbackColor.secondaryTextColor(isDark))

                val openHome = PendingIntent.getActivity(
                    context,
                    appWidgetId,
                    Intent(context, MainActivity::class.java),
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )
                views.setOnClickPendingIntent(R.id.widgetRoot, openHome)
            } else {
                val note = bundle.note
                val color = NoteColor.fromKey(note.colorKey)
                val title = note.title.ifBlank { context.getString(R.string.untitled_note) }

                views.setInt(R.id.widgetRoot, "setBackgroundColor", color.bgColor(isDark))
                views.setInt(R.id.widgetAccentBar, "setBackgroundColor", color.headerColor())
                views.setTextViewText(R.id.widgetTitle, title)
                views.setTextColor(R.id.widgetTitle, color.textColor(isDark))

                val preview = when {
                    note.isLocked -> context.getString(R.string.locked_note_preview)
                    isCompact -> ""
                    note.type == NoteType.CHECKLIST -> {
                        val maxLines = if (minHeight >= 180) 8 else 4
                        bundle.sortedItems.take(maxLines).joinToString("\n") { item ->
                            val mark = if (item.isChecked) "☑" else "☐"
                            "$mark ${item.text}"
                        }.ifBlank { context.getString(R.string.empty_checklist) }
                    }
                    else -> {
                        val maxChars = if (minWidth >= 220) 240 else 120
                        note.content.take(maxChars).ifBlank { context.getString(R.string.empty_note) }
                    }
                }

                views.setTextViewText(R.id.widgetPreview, preview)
                views.setTextColor(R.id.widgetPreview, color.secondaryTextColor(isDark))
                views.setViewVisibility(
                    R.id.widgetPreview,
                    if (isCompact && !note.isLocked) android.view.View.GONE else android.view.View.VISIBLE
                )

                val openIntent = if (note.type == NoteType.CHECKLIST) {
                    Intent(context, ChecklistEditorActivity::class.java)
                } else {
                    Intent(context, TextNoteEditorActivity::class.java)
                }.apply {
                    putExtra("extra_note_id", note.id)
                    flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
                }

                val pendingIntent = PendingIntent.getActivity(
                    context,
                    appWidgetId,
                    openIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )
                views.setOnClickPendingIntent(R.id.widgetRoot, pendingIntent)
            }

            appWidgetManager.updateAppWidget(appWidgetId, views)
        }
    }
}
