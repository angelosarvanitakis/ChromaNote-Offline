package com.chromanote.offline.receiver

import android.Manifest
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.chromanote.offline.R
import com.chromanote.offline.data.AppDatabase
import com.chromanote.offline.data.NoteRepository
import com.chromanote.offline.data.NoteType
import com.chromanote.offline.data.RepeatMode
import com.chromanote.offline.ui.ChecklistEditorActivity
import com.chromanote.offline.ui.TextNoteEditorActivity
import com.chromanote.offline.util.ReminderScheduler
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val pendingResult = goAsync()
        val reminderId = intent.getLongExtra(ReminderScheduler.EXTRA_REMINDER_ID, -1L)
        val noteId = intent.getLongExtra(ReminderScheduler.EXTRA_NOTE_ID, -1L)
        val fallbackTitle = intent.getStringExtra(ReminderScheduler.EXTRA_NOTE_TITLE).orEmpty()
        val isLocked = intent.getBooleanExtra(ReminderScheduler.EXTRA_IS_LOCKED, false)

        CoroutineScope(Dispatchers.IO).launch {
            try {
                ReminderScheduler.createNotificationChannel(context)
                val repo = NoteRepository(context, AppDatabase.getInstance(context).noteDao())
                val bundle = if (noteId > 0) repo.getNoteWithDetails(noteId) else null
                val title = bundle?.note?.title?.ifBlank { context.getString(R.string.untitled_note) }
                    ?: fallbackTitle.ifBlank { context.getString(R.string.app_name) }
                val locked = bundle?.note?.isLocked ?: isLocked

                val openIntent = if (bundle?.note?.type == NoteType.CHECKLIST) {
                    Intent(context, ChecklistEditorActivity::class.java)
                } else {
                    Intent(context, TextNoteEditorActivity::class.java)
                }.apply {
                    putExtra("extra_note_id", noteId)
                    flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
                }

                val contentPendingIntent = PendingIntent.getActivity(
                    context,
                    noteId.toInt(),
                    openIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )

                val bodyText = if (locked) {
                    context.getString(R.string.locked_note_preview)
                } else if (bundle?.note?.type == NoteType.CHECKLIST) {
                    val done = bundle.items.count { it.isChecked }
                    context.getString(R.string.checklist_progress, done, bundle.items.size)
                } else {
                    bundle?.note?.content?.take(120) ?: context.getString(R.string.reminder_triggered)
                }

                val notification = NotificationCompat.Builder(context, ReminderScheduler.CHANNEL_ID)
                    .setSmallIcon(R.drawable.ic_notification_note)
                    .setContentTitle(title)
                    .setContentText(bodyText)
                    .setPriority(NotificationCompat.PRIORITY_HIGH)
                    .setAutoCancel(true)
                    .setContentIntent(contentPendingIntent)
                    .build()

                val canNotify = Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
                    ContextCompat.checkSelfPermission(
                        context,
                        Manifest.permission.POST_NOTIFICATIONS
                    ) == PackageManager.PERMISSION_GRANTED

                if (canNotify) {
                    NotificationManagerCompat.from(context).notify(noteId.toInt(), notification)
                }

                // Reschedule repeating reminders
                val reminder = if (reminderId > 0) repo.getReminderById(reminderId) else null
                if (reminder != null && reminder.isEnabled && reminder.repeatMode != RepeatMode.NONE) {
                    val next = ReminderScheduler.computeNextTrigger(
                        reminder.triggerAtMillis,
                        reminder.repeatMode
                    )
                    if (next != null) {
                        val updated = reminder.copy(triggerAtMillis = next)
                        repo.updateReminder(updated)
                        ReminderScheduler.schedule(context, updated, title, locked)
                    }
                }
            } finally {
                pendingResult.finish()
            }
        }
    }
}
