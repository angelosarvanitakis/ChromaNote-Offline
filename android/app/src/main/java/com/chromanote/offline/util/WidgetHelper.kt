package com.chromanote.offline.util

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import com.chromanote.offline.widget.StickyNoteWidgetProvider

object WidgetHelper {
    private const val PREFS_NAME = "chromanote_widget_prefs"
    private const val KEY_PREFIX = "widget_note_"

    fun bindWidgetToNote(context: Context, appWidgetId: Int, noteId: Long) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putLong(KEY_PREFIX + appWidgetId, noteId)
            .apply()
    }

    fun getNoteIdForWidget(context: Context, appWidgetId: Int): Long =
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getLong(KEY_PREFIX + appWidgetId, -1L)

    fun removeWidgetBinding(context: Context, appWidgetId: Int) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .remove(KEY_PREFIX + appWidgetId)
            .apply()
    }

    fun refreshWidgetsForNote(context: Context, noteId: Long) {
        val manager = AppWidgetManager.getInstance(context)
        val ids = manager.getAppWidgetIds(ComponentName(context, StickyNoteWidgetProvider::class.java))
        val matching = ids.filter { getNoteIdForWidget(context, it) == noteId }.toIntArray()
        if (matching.isNotEmpty()) {
            sendUpdateBroadcast(context, matching)
        }
    }

    fun refreshAllWidgets(context: Context) {
        val manager = AppWidgetManager.getInstance(context)
        val ids = manager.getAppWidgetIds(ComponentName(context, StickyNoteWidgetProvider::class.java))
        if (ids.isNotEmpty()) {
            sendUpdateBroadcast(context, ids)
        }
    }

    private fun sendUpdateBroadcast(context: Context, appWidgetIds: IntArray) {
        val intent = Intent(context, StickyNoteWidgetProvider::class.java).apply {
            action = AppWidgetManager.ACTION_APPWIDGET_UPDATE
            putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, appWidgetIds)
        }
        context.sendBroadcast(intent)
    }
}
