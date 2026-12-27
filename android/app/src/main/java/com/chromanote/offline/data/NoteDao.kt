package com.chromanote.offline.data

import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Transaction
import androidx.room.Update
import kotlinx.coroutines.flow.Flow

@Dao
interface NoteDao {

    @Transaction
    @Query("SELECT * FROM notes WHERE folder = :folder ORDER BY isPinned DESC, updatedAt DESC")
    fun observeNotesByFolder(folder: String): Flow<List<NoteWithDetails>>

    @Transaction
    @Query("SELECT * FROM notes WHERE folder != :trashFolder ORDER BY isPinned DESC, updatedAt DESC")
    suspend fun getAllNonTrashNotes(trashFolder: String = NoteFolder.TRASH): List<NoteWithDetails>

    @Transaction
    @Query("SELECT * FROM notes ORDER BY updatedAt DESC")
    suspend fun getAllNotesSnapshot(): List<NoteWithDetails>

    @Transaction
    @Query("SELECT * FROM notes WHERE id = :id LIMIT 1")
    suspend fun getNoteWithDetails(id: Long): NoteWithDetails?

    @Transaction
    @Query("SELECT * FROM notes WHERE LOWER(TRIM(title)) = LOWER(TRIM(:title)) AND folder != :trashFolder LIMIT 1")
    suspend fun findNoteByTitle(title: String, trashFolder: String = NoteFolder.TRASH): NoteWithDetails?

    @Transaction
    @Query("SELECT * FROM notes WHERE calendarDate = :date AND folder = :activeFolder ORDER BY isPinned DESC, updatedAt DESC")
    suspend fun getNotesForDate(date: String, activeFolder: String = NoteFolder.ACTIVE): List<NoteWithDetails>

    @Query("SELECT DISTINCT calendarDate FROM notes WHERE calendarDate IS NOT NULL AND folder = :activeFolder")
    suspend fun getDatesWithNotes(activeFolder: String = NoteFolder.ACTIVE): List<String>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertNote(note: NoteEntity): Long

    @Update
    suspend fun updateNote(note: NoteEntity)

    @Delete
    suspend fun deleteNote(note: NoteEntity)

    @Query("DELETE FROM notes WHERE folder = :folder")
    suspend fun emptyFolder(folder: String)

    @Query("UPDATE notes SET folder = :folder, updatedAt = :updatedAt WHERE id = :id")
    suspend fun moveNoteToFolder(id: Long, folder: String, updatedAt: Long = System.currentTimeMillis())

    @Query("UPDATE notes SET isPinned = :pinned, updatedAt = :updatedAt WHERE id = :id")
    suspend fun setPinned(id: Long, pinned: Boolean, updatedAt: Long = System.currentTimeMillis())

    @Query("UPDATE notes SET isLocked = :locked, updatedAt = :updatedAt WHERE id = :id")
    suspend fun setLocked(id: Long, locked: Boolean, updatedAt: Long = System.currentTimeMillis())

    @Query("UPDATE notes SET colorKey = :colorKey, updatedAt = :updatedAt WHERE id = :id")
    suspend fun setColor(id: Long, colorKey: String, updatedAt: Long = System.currentTimeMillis())

    // Checklist items
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertChecklistItems(items: List<ChecklistItemEntity>)

    @Query("DELETE FROM checklist_items WHERE noteId = :noteId")
    suspend fun deleteChecklistItemsForNote(noteId: Long)

    @Query("UPDATE checklist_items SET isChecked = :checked WHERE id = :itemId")
    suspend fun setChecklistItemChecked(itemId: Long, checked: Boolean)

    @Transaction
    suspend fun replaceChecklistItems(noteId: Long, items: List<ChecklistItemEntity>) {
        deleteChecklistItemsForNote(noteId)
        val normalized = items.mapIndexed { idx, item ->
            item.copy(id = 0, noteId = noteId, sortOrder = idx)
        }
        if (normalized.isNotEmpty()) {
            insertChecklistItems(normalized)
        }
    }

    // Reminders
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertReminder(reminder: ReminderEntity): Long

    @Query("DELETE FROM reminders WHERE noteId = :noteId")
    suspend fun deleteRemindersForNote(noteId: Long)

    @Query("SELECT * FROM reminders WHERE isEnabled = 1")
    suspend fun getAllEnabledReminders(): List<ReminderEntity>

    @Query("SELECT * FROM reminders WHERE id = :id LIMIT 1")
    suspend fun getReminderById(id: Long): ReminderEntity?

    @Update
    suspend fun updateReminder(reminder: ReminderEntity)

    // Settings
    @Query("SELECT value FROM app_settings WHERE key = :key LIMIT 1")
    suspend fun getSetting(key: String): String?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun putSetting(setting: AppSettingEntity)

    @Query("DELETE FROM app_settings WHERE key = :key")
    suspend fun deleteSetting(key: String)

    @Query("SELECT * FROM app_settings")
    suspend fun getAllSettings(): List<AppSettingEntity>

    @Query("DELETE FROM notes")
    suspend fun deleteAllNotes()

    @Query("DELETE FROM app_settings")
    suspend fun deleteAllSettings()
}
