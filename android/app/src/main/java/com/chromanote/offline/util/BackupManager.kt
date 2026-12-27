package com.chromanote.offline.util

import android.content.Context
import android.net.Uri
import com.chromanote.offline.data.AppSettingEntity
import com.chromanote.offline.data.ChecklistItemEntity
import com.chromanote.offline.data.NoteColor
import com.chromanote.offline.data.NoteEntity
import com.chromanote.offline.data.NoteFolder
import com.chromanote.offline.data.NoteRepository
import com.chromanote.offline.data.NoteType
import com.chromanote.offline.data.NoteWithDetails
import com.chromanote.offline.data.ReminderEntity
import com.chromanote.offline.data.RepeatMode
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject

object BackupManager {

    private const val FORMAT_VERSION = 1

    suspend fun exportToUri(
        context: Context,
        uri: Uri,
        repository: NoteRepository
    ): Result<Int> = withContext(Dispatchers.IO) {
        runCatching {
            val notes = repository.getAllNotesSnapshot()
            val settings = repository.getAllSettings()

            val root = JSONObject().apply {
                put("app", "ChromaNoteOffline")
                put("version", FORMAT_VERSION)
                put("exportedAt", System.currentTimeMillis())

                val notesArray = JSONArray()
                for (bundle in notes) {
                    val n = bundle.note
                    val obj = JSONObject().apply {
                        put("title", n.title)
                        put("content", n.content)
                        put("type", n.type)
                        put("colorKey", n.colorKey)
                        put("isPinned", n.isPinned)
                        put("isLocked", n.isLocked)
                        put("folder", n.folder)
                        if (n.calendarDate != null) put("calendarDate", n.calendarDate)
                        put("createdAt", n.createdAt)
                        put("updatedAt", n.updatedAt)

                        val itemsArr = JSONArray()
                        bundle.sortedItems.forEach { item ->
                            itemsArr.put(
                                JSONObject().apply {
                                    put("text", item.text)
                                    put("isChecked", item.isChecked)
                                    put("sortOrder", item.sortOrder)
                                }
                            )
                        }
                        put("items", itemsArr)

                        val remArr = JSONArray()
                        bundle.reminders.forEach { r ->
                            remArr.put(
                                JSONObject().apply {
                                    put("triggerAtMillis", r.triggerAtMillis)
                                    put("isAllDay", r.isAllDay)
                                    put("repeatMode", r.repeatMode)
                                    put("isEnabled", r.isEnabled)
                                }
                            )
                        }
                        put("reminders", remArr)
                    }
                    notesArray.put(obj)
                }
                put("notes", notesArray)

                val settingsObj = JSONObject()
                settings.forEach { settingsObj.put(it.key, it.value) }
                put("settings", settingsObj)
            }

            context.contentResolver.openOutputStream(uri)?.use { stream ->
                stream.write(root.toString(2).toByteArray(Charsets.UTF_8))
                stream.flush()
            } ?: error("Unable to open destination file stream")

            notes.size
        }
    }

    suspend fun importFromUri(
        context: Context,
        uri: Uri,
        repository: NoteRepository
    ): Result<Int> = withContext(Dispatchers.IO) {
        runCatching {
            val jsonText = context.contentResolver.openInputStream(uri)?.bufferedReader(Charsets.UTF_8)?.use {
                it.readText()
            } ?: error("Unable to read backup file")

            val root = JSONObject(jsonText)
            val notesArray = root.optJSONArray("notes") ?: error("Invalid backup: missing notes array")

            val importedNotes = mutableListOf<NoteWithDetails>()
            for (i in 0 until notesArray.length()) {
                val obj = notesArray.getJSONObject(i)
                val note = NoteEntity(
                    title = obj.optString("title", ""),
                    content = obj.optString("content", ""),
                    type = obj.optString("type", NoteType.TEXT),
                    colorKey = NoteColor.fromKey(obj.optString("colorKey", NoteColor.YELLOW.key)).key,
                    isPinned = obj.optBoolean("isPinned", false),
                    isLocked = obj.optBoolean("isLocked", false),
                    folder = obj.optString("folder", NoteFolder.ACTIVE),
                    calendarDate = if (obj.has("calendarDate") && !obj.isNull("calendarDate")) {
                        obj.optString("calendarDate")
                    } else null,
                    createdAt = obj.optLong("createdAt", System.currentTimeMillis()),
                    updatedAt = obj.optLong("updatedAt", System.currentTimeMillis())
                )

                val items = mutableListOf<ChecklistItemEntity>()
                val itemsArr = obj.optJSONArray("items")
                if (itemsArr != null) {
                    for (j in 0 until itemsArr.length()) {
                        val io = itemsArr.getJSONObject(j)
                        items.add(
                            ChecklistItemEntity(
                                noteId = 0,
                                text = io.optString("text", ""),
                                isChecked = io.optBoolean("isChecked", false),
                                sortOrder = io.optInt("sortOrder", j)
                            )
                        )
                    }
                }

                val reminders = mutableListOf<ReminderEntity>()
                val remArr = obj.optJSONArray("reminders")
                if (remArr != null) {
                    for (k in 0 until remArr.length()) {
                        val ro = remArr.getJSONObject(k)
                        reminders.add(
                            ReminderEntity(
                                noteId = 0,
                                triggerAtMillis = ro.optLong("triggerAtMillis", 0L),
                                isAllDay = ro.optBoolean("isAllDay", false),
                                repeatMode = ro.optString("repeatMode", RepeatMode.NONE),
                                isEnabled = ro.optBoolean("isEnabled", true)
                            )
                        )
                    }
                }

                importedNotes.add(NoteWithDetails(note, items, reminders))
            }

            val settings = mutableListOf<AppSettingEntity>()
            val settingsObj = root.optJSONObject("settings")
            if (settingsObj != null) {
                val keys = settingsObj.keys()
                while (keys.hasNext()) {
                    val key = keys.next()
                    settings.add(AppSettingEntity(key, settingsObj.optString(key, "")))
                }
            }

            repository.replaceAllFromBackup(importedNotes, settings)
            importedNotes.size
        }
    }
}
