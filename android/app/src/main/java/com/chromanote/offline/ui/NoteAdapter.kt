package com.chromanote.offline.ui

import android.graphics.Paint
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.ImageView
import android.widget.TextView
import androidx.cardview.widget.CardView
import androidx.recyclerview.widget.DiffUtil
import androidx.recyclerview.widget.ListAdapter
import androidx.recyclerview.widget.RecyclerView
import com.chromanote.offline.R
import com.chromanote.offline.data.NoteColor
import com.chromanote.offline.data.NoteType
import com.chromanote.offline.data.NoteWithDetails
import com.chromanote.offline.data.ViewMode
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class NoteAdapter(
    private var viewMode: ViewMode,
    private var isDarkTheme: Boolean,
    private val onNoteClick: (NoteWithDetails) -> Unit,
    private val onNoteLongClick: (NoteWithDetails) -> Unit
) : ListAdapter<NoteWithDetails, NoteAdapter.NoteHolder>(DiffCallback) {

    fun updateViewMode(mode: ViewMode) {
        if (viewMode != mode) {
            viewMode = mode
            notifyDataSetChanged()
        }
    }

    fun updateTheme(isDark: Boolean) {
        if (isDarkTheme != isDark) {
            isDarkTheme = isDark
            notifyDataSetChanged()
        }
    }

    class NoteHolder(view: View) : RecyclerView.ViewHolder(view) {
        val card: CardView = view.findViewById(R.id.noteCard)
        val colorStrip: View = view.findViewById(R.id.colorStrip)
        val title: TextView = view.findViewById(R.id.noteTitle)
        val preview: TextView = view.findViewById(R.id.notePreview)
        val meta: TextView = view.findViewById(R.id.noteMeta)
        val pinIcon: ImageView = view.findViewById(R.id.iconPin)
        val lockIcon: ImageView = view.findViewById(R.id.iconLock)
        val reminderIcon: ImageView = view.findViewById(R.id.iconReminder)
    }

    override fun getItemViewType(position: Int): Int = viewMode.ordinal

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): NoteHolder {
        val layout = when (ViewMode.entries[viewType]) {
            ViewMode.GRID -> R.layout.item_note_grid
            ViewMode.DETAILS -> R.layout.item_note_details
            ViewMode.LIST -> R.layout.item_note_list
        }
        val view = LayoutInflater.from(parent.context).inflate(layout, parent, false)
        return NoteHolder(view)
    }

    override fun onBindViewHolder(holder: NoteHolder, position: Int) {
        val bundle = getItem(position)
        val note = bundle.note
        val color = NoteColor.fromKey(note.colorKey)
        val ctx = holder.itemView.context

        holder.card.setCardBackgroundColor(color.bgColor(isDarkTheme))
        holder.colorStrip.setBackgroundColor(color.headerColor())

        val displayTitle = note.title.ifBlank { ctx.getString(R.string.untitled_note) }
        holder.title.text = displayTitle
        holder.title.setTextColor(color.textColor(isDarkTheme))

        // Strikethrough note title when all items in a checklist are checked
        holder.title.paintFlags = if (bundle.allChecklistCompleted) {
            holder.title.paintFlags or Paint.STRIKE_THRU_TEXT_FLAG
        } else {
            holder.title.paintFlags and Paint.STRIKE_THRU_TEXT_FLAG.inv()
        }

        val previewText = when {
            note.isLocked -> ctx.getString(R.string.locked_note_preview)
            note.type == NoteType.CHECKLIST -> {
                val done = bundle.items.count { it.isChecked }
                val total = bundle.items.size
                if (viewMode == ViewMode.LIST) {
                    ctx.getString(R.string.checklist_progress, done, total)
                } else {
                    bundle.sortedItems.take(4).joinToString("\n") {
                        "${if (it.isChecked) "☑" else "☐"} ${it.text}"
                    }.ifBlank { ctx.getString(R.string.empty_checklist) }
                }
            }
            else -> note.content.replace("\n", if (viewMode == ViewMode.LIST) " " else "\n").trim()
        }
        holder.preview.text = previewText
        holder.preview.setTextColor(color.secondaryTextColor(isDarkTheme))
        holder.preview.visibility = if (previewText.isEmpty() && viewMode == ViewMode.LIST) View.GONE else View.VISIBLE

        val fmt = SimpleDateFormat("dd MMM, HH:mm", Locale.getDefault())
        holder.meta.text = fmt.format(Date(note.updatedAt))
        holder.meta.setTextColor(color.secondaryTextColor(isDarkTheme))

        val iconTint = color.secondaryTextColor(isDarkTheme)
        holder.pinIcon.visibility = if (note.isPinned) View.VISIBLE else View.GONE
        holder.pinIcon.setColorFilter(iconTint)
        holder.lockIcon.visibility = if (note.isLocked) View.VISIBLE else View.GONE
        holder.lockIcon.setColorFilter(iconTint)
        holder.reminderIcon.visibility = if (bundle.activeReminder != null) View.VISIBLE else View.GONE
        holder.reminderIcon.setColorFilter(iconTint)

        holder.itemView.setOnClickListener { onNoteClick(bundle) }
        holder.itemView.setOnLongClickListener {
            onNoteLongClick(bundle)
            true
        }
    }

    companion object {
        private val DiffCallback = object : DiffUtil.ItemCallback<NoteWithDetails>() {
            override fun areItemsTheSame(old: NoteWithDetails, new: NoteWithDetails): Boolean =
                old.note.id == new.note.id

            override fun areContentsTheSame(old: NoteWithDetails, new: NoteWithDetails): Boolean =
                old == new
        }
    }
}
