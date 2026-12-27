package com.chromanote.offline.receiver

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import com.chromanote.offline.data.AppDatabase
import com.chromanote.offline.data.NoteFolder
import com.chromanote.offline.data.NoteRepository
import com.chromanote.offline.util.ReminderScheduler
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != Intent.ACTION_BOOT_COMPLETED &&
            intent.action != Intent.ACTION_MY_PACKAGE_REPLACED
        ) return

        val pendingResult = goAsync()
        CoroutineScope(Dispatchers.IO).launch {
            try {
                ReminderScheduler.createNotificationChannel(context)
                val repo = NoteRepository(context, AppDatabase.getInstance(context).noteDao())
                val now = System.currentTimeMillis()
                val reminders = repo.getAllEnabledReminders()
                for (rem in reminders) {
                    if (rem.triggerAtMillis <= now) continue
                    val bundle = repo.getNoteWithDetails(rem.noteId) ?: continue
                    if (bundle.note.folder != NoteFolder.ACTIVE) continue
                    ReminderScheduler.schedule(
                        context,
                        rem,
                        bundle.note.title,
                        bundle.note.isLocked
                    )
                }
            } finally {
                pendingResult.finish()
            }
        }
    }
}
