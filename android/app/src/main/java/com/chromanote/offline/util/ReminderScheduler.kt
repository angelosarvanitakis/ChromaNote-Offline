package com.chromanote.offline.util

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import com.chromanote.offline.R
import com.chromanote.offline.data.ReminderEntity
import com.chromanote.offline.data.RepeatMode
import com.chromanote.offline.receiver.ReminderReceiver
import java.util.Calendar

object ReminderScheduler {

    const val CHANNEL_ID = "chromanote_reminders"
    const val EXTRA_REMINDER_ID = "extra_reminder_id"
    const val EXTRA_NOTE_ID = "extra_note_id"
    const val EXTRA_NOTE_TITLE = "extra_note_title"
    const val EXTRA_IS_LOCKED = "extra_is_locked"

    fun createNotificationChannel(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                context.getString(R.string.notification_channel_name),
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = context.getString(R.string.notification_channel_desc)
                enableVibration(true)
            }
            val nm = context.getSystemService(NotificationManager::class.java)
            nm?.createNotificationChannel(channel)
        }
    }

    fun schedule(context: Context, reminder: ReminderEntity, noteTitle: String, isLocked: Boolean) {
        val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val intent = Intent(context, ReminderReceiver::class.java).apply {
            putExtra(EXTRA_REMINDER_ID, reminder.id)
            putExtra(EXTRA_NOTE_ID, reminder.noteId)
            putExtra(EXTRA_NOTE_TITLE, noteTitle)
            putExtra(EXTRA_IS_LOCKED, isLocked)
        }
        val pendingIntent = PendingIntent.getBroadcast(
            context,
            reminder.noteId.toInt(),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val triggerAt = reminder.triggerAtMillis
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            if (alarmManager.canScheduleExactAlarms()) {
                alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pendingIntent)
            } else {
                alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pendingIntent)
            }
        } else {
            alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pendingIntent)
        }
    }

    fun cancelForNote(context: Context, noteId: Long) {
        val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val intent = Intent(context, ReminderReceiver::class.java)
        val pendingIntent = PendingIntent.getBroadcast(
            context,
            noteId.toInt(),
            intent,
            PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
        )
        if (pendingIntent != null) {
            alarmManager.cancel(pendingIntent)
            pendingIntent.cancel()
        }
    }

    fun computeNextTrigger(currentTriggerMillis: Long, repeatMode: String): Long? {
        val cal = Calendar.getInstance().apply { timeInMillis = currentTriggerMillis }
        when (repeatMode) {
            RepeatMode.DAILY -> cal.add(Calendar.DAY_OF_YEAR, 1)
            RepeatMode.WEEKLY -> cal.add(Calendar.WEEK_OF_YEAR, 1)
            RepeatMode.MONTHLY -> cal.add(Calendar.MONTH, 1)
            RepeatMode.YEARLY -> cal.add(Calendar.YEAR, 1)
            else -> return null
        }
        return cal.timeInMillis
    }
}
