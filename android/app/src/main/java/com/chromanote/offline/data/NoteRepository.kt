package com.chromanote.offline.data

import android.content.Context
import com.chromanote.offline.util.ReminderScheduler
import com.chromanote.offline.util.WidgetHelper
import kotlinx.coroutines.flow.Flow

object SettingsKeys {
    const val MASTER_PIN_HASH = "master_pin_hash"
    const val VIEW_MODE = "view_mode"
    const val SORT_MODE = "sort_mode"
    const val THEME_MODE = "theme_mode" // system, light, dark
    const val LANGUAGE_TAG = "language_tag" // en, el
}

class NoteRepository(
    private val context: Context,
    private val dao: NoteDao
) {
    fun observeNotes(folder: String): Flow<List<NoteWithDetails>> =
        dao.observeNotesByFolder(folder)

    suspend fun getAllNonTrashNotes(): List<NoteWithDetails> = dao.getAllNonTrashNotes()

    suspend fun getAllNotesSnapshot(): List<NoteWithDetails> = dao.getAllNotesSnapshot()

    suspend fun getNoteWithDetails(id: Long): NoteWithDetails? = dao.getNoteWithDetails(id)

    suspend fun findOrCreateByTitle(title: String): Long {
        val existing = dao.findNoteByTitle(title)
        if (existing != null) return existing.note.id
        val newId = dao.insertNote(
            NoteEntity(
                title = title.trim(),
                content = "",
                type = NoteType.TEXT,
                colorKey = NoteColor.YELLOW.key
            )
        )
        WidgetHelper.refreshAllWidgets(context)
        return newId
    }

    suspend fun saveTextNote(note: NoteEntity): Long {
        val stamped = note.copy(updatedAt = System.currentTimeMillis())
        val id = if (note.id == 0L) {
            dao.insertNote(stamped)
        } else {
            dao.updateNote(stamped)
            note.id
        }
        WidgetHelper.refreshWidgetsForNote(context, id)
        return id
    }

    suspend fun saveChecklistNote(note: NoteEntity, items: List<ChecklistItemEntity>): Long {
        val stamped = note.copy(type = NoteType.CHECKLIST, updatedAt = System.currentTimeMillis())
        val id = if (note.id == 0L) {
            dao.insertNote(stamped)
        } else {
            dao.updateNote(stamped)
            note.id
        }
        dao.replaceChecklistItems(id, items)
        WidgetHelper.refreshWidgetsForNote(context, id)
        return id
    }

    suspend fun toggleChecklistItem(noteId: Long, itemId: Long, checked: Boolean) {
        dao.setChecklistItemChecked(itemId, checked)
        dao.getNoteWithDetails(noteId)?.let {
            dao.updateNote(it.note.copy(updatedAt = System.currentTimeMillis()))
        }
        WidgetHelper.refreshWidgetsForNote(context, noteId)
    }

    suspend fun setPinned(id: Long, pinned: Boolean) {
        dao.setPinned(id, pinned)
        WidgetHelper.refreshWidgetsForNote(context, id)
    }

    suspend fun setLocked(id: Long, locked: Boolean) {
        dao.setLocked(id, locked)
        WidgetHelper.refreshWidgetsForNote(context, id)
    }

    suspend fun setColor(id: Long, colorKey: String) {
        dao.setColor(id, colorKey)
        WidgetHelper.refreshWidgetsForNote(context, id)
    }

    suspend fun moveToTrash(id: Long) {
        dao.moveNoteToFolder(id, NoteFolder.TRASH)
        ReminderScheduler.cancelForNote(context, id)
        dao.deleteRemindersForNote(id)
        WidgetHelper.refreshWidgetsForNote(context, id)
    }

    suspend fun archiveNote(id: Long) {
        dao.moveNoteToFolder(id, NoteFolder.ARCHIVED)
        WidgetHelper.refreshWidgetsForNote(context, id)
    }

    suspend fun restoreNote(id: Long) {
        dao.moveNoteToFolder(id, NoteFolder.ACTIVE)
        WidgetHelper.refreshWidgetsForNote(context, id)
    }

    suspend fun deletePermanently(note: NoteEntity) {
        ReminderScheduler.cancelForNote(context, note.id)
        dao.deleteNote(note)
        WidgetHelper.refreshAllWidgets(context)
    }

    suspend fun emptyTrash() {
        dao.emptyFolder(NoteFolder.TRASH)
        WidgetHelper.refreshAllWidgets(context)
    }

    suspend fun setReminder(
        noteId: Long,
        triggerAtMillis: Long,
        isAllDay: Boolean,
        repeatMode: String
    ): ReminderEntity {
        ReminderScheduler.cancelForNote(context, noteId)
        dao.deleteRemindersForNote(noteId)
        val entity = ReminderEntity(
            noteId = noteId,
            triggerAtMillis = triggerAtMillis,
            isAllDay = isAllDay,
            repeatMode = repeatMode,
            isEnabled = true
        )
        val id = dao.insertReminder(entity)
        val saved = entity.copy(id = id)
        val note = dao.getNoteWithDetails(noteId)?.note
        if (note != null) {
            ReminderScheduler.schedule(context, saved, note.title, note.isLocked)
        }
        return saved
    }

    suspend fun removeReminder(noteId: Long) {
        ReminderScheduler.cancelForNote(context, noteId)
        dao.deleteRemindersForNote(noteId)
    }

    suspend fun getAllEnabledReminders(): List<ReminderEntity> = dao.getAllEnabledReminders()

    suspend fun getReminderById(id: Long): ReminderEntity? = dao.getReminderById(id)

    suspend fun updateReminder(reminder: ReminderEntity) = dao.updateReminder(reminder)

    suspend fun getNotesForDate(date: String): List<NoteWithDetails> = dao.getNotesForDate(date)

    suspend fun getDatesWithNotes(): Set<String> = dao.getDatesWithNotes().toSet()

    suspend fun getSetting(key: String): String? = dao.getSetting(key)

    suspend fun putSetting(key: String, value: String) =
        dao.putSetting(AppSettingEntity(key, value))

    suspend fun deleteSetting(key: String) = dao.deleteSetting(key)

    suspend fun getAllSettings(): List<AppSettingEntity> = dao.getAllSettings()

    suspend fun replaceAllFromBackup(
        notes: List<NoteWithDetails>,
        settings: List<AppSettingEntity>
    ) {
        dao.deleteAllNotes()
        dao.deleteAllSettings()
        for (bundle in notes) {
            val newId = dao.insertNote(bundle.note.copy(id = 0))
            if (bundle.items.isNotEmpty()) {
                dao.insertChecklistItems(
                    bundle.items.mapIndexed { i, it -> it.copy(id = 0, noteId = newId, sortOrder = i) }
                )
            }
            for (rem in bundle.reminders) {
                val remId = dao.insertReminder(rem.copy(id = 0, noteId = newId))
                if (rem.isEnabled && rem.triggerAtMillis > System.currentTimeMillis() && bundle.note.folder == NoteFolder.ACTIVE) {
                    ReminderScheduler.schedule(
                        context,
                        rem.copy(id = remId, noteId = newId),
                        bundle.note.title,
                        bundle.note.isLocked
                    )
                }
            }
        }
        settings.forEach { dao.putSetting(it) }
        WidgetHelper.refreshAllWidgets(context)
    }
}
