package com.chromanote.offline.data

import androidx.room.Embedded
import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey
import androidx.room.Relation

object NoteType {
    const val TEXT = "TEXT"
    const val CHECKLIST = "CHECKLIST"
}

object NoteFolder {
    const val ACTIVE = "ACTIVE"
    const val ARCHIVED = "ARCHIVED"
    const val TRASH = "TRASH"
}

object RepeatMode {
    const val NONE = "NONE"
    const val DAILY = "DAILY"
    const val WEEKLY = "WEEKLY"
    const val MONTHLY = "MONTHLY"
    const val YEARLY = "YEARLY"
}

enum class SortMode(val key: String) {
    MODIFIED_DESC("modified_desc"),
    CREATED_DESC("created_desc"),
    ALPHA_ASC("alpha_asc"),
    COLOR("color");

    companion object {
        fun fromKey(key: String?): SortMode =
            entries.firstOrNull { it.key == key } ?: MODIFIED_DESC
    }
}

enum class ViewMode(val key: String) {
    LIST("list"),
    GRID("grid"),
    DETAILS("details");

    companion object {
        fun fromKey(key: String?): ViewMode =
            entries.firstOrNull { it.key == key } ?: LIST
    }
}

@Entity(
    tableName = "notes",
    indices = [
        Index(value = ["title"]),
        Index(value = ["folder"]),
        Index(value = ["calendarDate"])
    ]
)
data class NoteEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val title: String = "",
    val content: String = "",
    val type: String = NoteType.TEXT,
    val colorKey: String = NoteColor.YELLOW.key,
    val isPinned: Boolean = false,
    val isLocked: Boolean = false,
    val folder: String = NoteFolder.ACTIVE,
    val calendarDate: String? = null, // yyyy-MM-dd
    val createdAt: Long = System.currentTimeMillis(),
    val updatedAt: Long = System.currentTimeMillis()
)

@Entity(
    tableName = "checklist_items",
    foreignKeys = [
        ForeignKey(
            entity = NoteEntity::class,
            parentColumns = ["id"],
            childColumns = ["noteId"],
            onDelete = ForeignKey.CASCADE
        )
    ],
    indices = [Index(value = ["noteId"])]
)
data class ChecklistItemEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val noteId: Long,
    val text: String,
    val isChecked: Boolean = false,
    val sortOrder: Int = 0
)

@Entity(
    tableName = "reminders",
    foreignKeys = [
        ForeignKey(
            entity = NoteEntity::class,
            parentColumns = ["id"],
            childColumns = ["noteId"],
            onDelete = ForeignKey.CASCADE
        )
    ],
    indices = [Index(value = ["noteId"])]
)
data class ReminderEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val noteId: Long,
    val triggerAtMillis: Long,
    val isAllDay: Boolean = false,
    val repeatMode: String = RepeatMode.NONE,
    val isEnabled: Boolean = true
)

@Entity(tableName = "app_settings")
data class AppSettingEntity(
    @PrimaryKey val key: String,
    val value: String
)

data class NoteWithDetails(
    @Embedded val note: NoteEntity,
    @Relation(
        parentColumn = "id",
        entityColumn = "noteId"
    )
    val items: List<ChecklistItemEntity> = emptyList(),
    @Relation(
        parentColumn = "id",
        entityColumn = "noteId"
    )
    val reminders: List<ReminderEntity> = emptyList()
) {
    val sortedItems: List<ChecklistItemEntity>
        get() = items.sortedBy { it.sortOrder }

    val activeReminder: ReminderEntity?
        get() = reminders.firstOrNull { it.isEnabled }

    val allChecklistCompleted: Boolean
        get() = note.type == NoteType.CHECKLIST && items.isNotEmpty() && items.all { it.isChecked }
}
