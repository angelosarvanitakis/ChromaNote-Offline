package com.chromanote.offline.ui

import android.app.Application
import com.chromanote.offline.data.AppDatabase
import com.chromanote.offline.data.NoteRepository
import com.chromanote.offline.data.SettingsKeys
import com.chromanote.offline.util.LocaleHelper
import com.chromanote.offline.util.ReminderScheduler
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class ChromaNoteApp : Application() {
    lateinit var repository: NoteRepository
        private set

    override fun onCreate() {
        super.onCreate()
        val database = AppDatabase.getInstance(this)
        repository = NoteRepository(this, database.noteDao())
        ReminderScheduler.createNotificationChannel(this)

        CoroutineScope(Dispatchers.IO).launch {
            val savedTheme = repository.getSetting(SettingsKeys.THEME_MODE) ?: "system"
            CoroutineScope(Dispatchers.Main).launch {
                LocaleHelper.applyTheme(savedTheme)
            }
        }
    }
}
