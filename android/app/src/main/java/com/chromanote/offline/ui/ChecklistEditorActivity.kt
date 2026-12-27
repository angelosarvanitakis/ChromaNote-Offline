package com.chromanote.offline.ui

import android.content.res.Configuration
import android.graphics.Paint
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.view.LayoutInflater
import android.view.Menu
import android.view.MenuItem
import android.view.View
import android.view.ViewGroup
import android.widget.ImageButton
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.ItemTouchHelper
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.chromanote.offline.R
import com.chromanote.offline.data.ChecklistItemEntity
import com.chromanote.offline.data.NoteColor
import com.chromanote.offline.data.NoteEntity
import com.chromanote.offline.data.NoteFolder
import com.chromanote.offline.data.NoteRepository
import com.chromanote.offline.data.NoteType
import com.chromanote.offline.data.ReminderEntity
import com.chromanote.offline.data.SettingsKeys
import com.chromanote.offline.databinding.ActivityChecklistEditorBinding
import kotlinx.coroutines.launch
import java.util.Collections

class ChecklistEditorActivity : AppCompatActivity() {

    private lateinit var binding: ActivityChecklistEditorBinding
    private lateinit var repository: NoteRepository
    private lateinit var adapter: ChecklistAdapter

    private var noteId: Long = 0L
    private var currentNote = NoteEntity(type = NoteType.CHECKLIST)
    private var currentReminder: ReminderEntity? = null
    private val items = mutableListOf<ChecklistItemEntity>()
    private var isEditMode = true
    private var skipAutoSave = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityChecklistEditorBinding.inflate(layoutInflater)
        setContentView(binding.root)
        setSupportActionBar(binding.toolbar)
        supportActionBar?.setDisplayHomeAsUpEnabled(true)

        repository = (application as ChromaNoteApp).repository
        noteId = intent.getLongExtra("extra_note_id", 0L)
        val initialDate = intent.getStringExtra("extra_calendar_date")

        adapter = ChecklistAdapter()
        binding.recyclerItems.layoutManager = LinearLayoutManager(this)
        binding.recyclerItems.adapter = adapter

        val touchHelper = ItemTouchHelper(object : ItemTouchHelper.SimpleCallback(
            ItemTouchHelper.UP or ItemTouchHelper.DOWN, 0
        ) {
            override fun isLongPressDragEnabled(): Boolean = isEditMode

            override fun onMove(
                rv: RecyclerView,
                vh: RecyclerView.ViewHolder,
                target: RecyclerView.ViewHolder
            ): Boolean {
                val from = vh.bindingAdapterPosition
                val to = target.bindingAdapterPosition
                if (from == RecyclerView.NO_POSITION || to == RecyclerView.NO_POSITION) return false
                Collections.swap(items, from, to)
                adapter.notifyItemMoved(from, to)
                return true
            }

            override fun onSwiped(vh: RecyclerView.ViewHolder, direction: Int) {}
        })
        touchHelper.attachToRecyclerView(binding.recyclerItems)

        binding.btnAddItem.setOnClickListener {
            val text = binding.editNewItem.text?.toString().orEmpty().trim()
            if (text.isNotEmpty()) {
                items.add(ChecklistItemEntity(noteId = noteId, text = text, sortOrder = items.size))
                binding.editNewItem.setText("")
                adapter.notifyItemInserted(items.size - 1)
                updateTitleStrike()
            }
        }

        binding.btnToggleMode.setOnClickListener {
            isEditMode = !isEditMode
            binding.addItemBar.visibility = if (isEditMode) View.VISIBLE else View.GONE
            binding.btnToggleMode.setText(if (isEditMode) R.string.done_editing else R.string.edit_list)
            adapter.notifyDataSetChanged()
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() = saveAndFinish()
        })
        binding.toolbar.setNavigationOnClickListener { saveAndFinish() }

        if (noteId > 0L) {
            lifecycleScope.launch {
                val bundle = repository.getNoteWithDetails(noteId)
                if (bundle != null) {
                    currentNote = bundle.note
                    currentReminder = bundle.activeReminder
                    items.clear()
                    items.addAll(bundle.sortedItems)
                    binding.editTitle.setText(currentNote.title)
                    isEditMode = false
                    binding.addItemBar.visibility = View.GONE
                    binding.btnToggleMode.setText(R.string.edit_list)
                    applyNoteColor()
                    updateTitleStrike()
                    adapter.notifyDataSetChanged()
                }
            }
        } else {
            currentNote = NoteEntity(type = NoteType.CHECKLIST, calendarDate = initialDate)
            applyNoteColor()
        }
    }

    override fun onPause() {
        super.onPause()
        if (!skipAutoSave) persistCurrentAsync()
    }

    private fun isDark(): Boolean =
        (resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES

    private fun applyNoteColor() {
        val color = NoteColor.fromKey(currentNote.colorKey)
        val dark = isDark()
        binding.editorRoot.setBackgroundColor(color.bgColor(dark))
        binding.toolbar.setBackgroundColor(color.headerColor())
        binding.editTitle.setTextColor(color.textColor(dark))
        binding.editTitle.setHintTextColor(color.secondaryTextColor(dark))
        binding.editNewItem.setTextColor(color.textColor(dark))
        binding.editNewItem.setHintTextColor(color.secondaryTextColor(dark))
        adapter.notifyDataSetChanged()
    }

    private fun updateTitleStrike() {
        val allChecked = items.isNotEmpty() && items.all { it.isChecked }
        binding.editTitle.paintFlags = if (allChecked) {
            binding.editTitle.paintFlags or Paint.STRIKE_THRU_TEXT_FLAG
        } else {
            binding.editTitle.paintFlags and Paint.STRIKE_THRU_TEXT_FLAG.inv()
        }
    }

    private fun saveAndFinish() {
        skipAutoSave = true
        val title = binding.editTitle.text?.toString().orEmpty().trim()
        lifecycleScope.launch {
            if (title.isNotEmpty() || items.isNotEmpty() || noteId > 0L) {
                currentNote = currentNote.copy(title = title)
                noteId = repository.saveChecklistNote(currentNote, items)
            }
            finish()
        }
    }

    private fun persistCurrentAsync() {
        val title = binding.editTitle.text?.toString().orEmpty().trim()
        if (title.isEmpty() && items.isEmpty() && noteId == 0L) return
        currentNote = currentNote.copy(title = title)
        lifecycleScope.launch {
            noteId = repository.saveChecklistNote(currentNote, items)
            currentNote = currentNote.copy(id = noteId)
        }
    }

    private inner class ChecklistAdapter : RecyclerView.Adapter<ChecklistAdapter.ItemHolder>() {
        inner class ItemHolder(view: View) : RecyclerView.ViewHolder(view) {
            val text: TextView = view.findViewById(R.id.itemText)
            val btnUp: ImageButton = view.findViewById(R.id.btnMoveUp)
            val btnDown: ImageButton = view.findViewById(R.id.btnMoveDown)
            val btnDelete: ImageButton = view.findViewById(R.id.btnDeleteItem)
            val rowControls: View = view.findViewById(R.id.editControls)
        }

        override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): ItemHolder {
            val v = LayoutInflater.from(parent.context).inflate(R.layout.item_checklist_row, parent, false)
            return ItemHolder(v)
        }

        override fun onBindViewHolder(holder: ItemHolder, position: Int) {
            val item = items[position]
            val color = NoteColor.fromKey(currentNote.colorKey)
            val dark = isDark()

            val prefix = if (item.isChecked) "☑  " else "☐  "
            holder.text.text = "$prefix${item.text}"
            holder.text.setTextColor(if (item.isChecked) color.secondaryTextColor(dark) else color.textColor(dark))
            holder.text.paintFlags = if (item.isChecked) {
                holder.text.paintFlags or Paint.STRIKE_THRU_TEXT_FLAG
            } else {
                holder.text.paintFlags and Paint.STRIKE_THRU_TEXT_FLAG.inv()
            }

            holder.rowControls.visibility = if (isEditMode) View.VISIBLE else View.GONE

            holder.text.setOnClickListener {
                if (!isEditMode) {
                    val pos = holder.bindingAdapterPosition
                    if (pos != RecyclerView.NO_POSITION) {
                        val toggled = !items[pos].isChecked
                        items[pos] = items[pos].copy(isChecked = toggled)
                        notifyItemChanged(pos)
                        updateTitleStrike()
                        persistCurrentAsync()
                    }
                }
            }

            holder.btnUp.setOnClickListener {
                val pos = holder.bindingAdapterPosition
                if (pos > 0) {
                    Collections.swap(items, pos, pos - 1)
                    notifyItemMoved(pos, pos - 1)
                }
            }
            holder.btnDown.setOnClickListener {
                val pos = holder.bindingAdapterPosition
                if (pos < items.size - 1) {
                    Collections.swap(items, pos, pos + 1)
                    notifyItemMoved(pos, pos + 1)
                }
            }
            holder.btnDelete.setOnClickListener {
                val pos = holder.bindingAdapterPosition
                if (pos != RecyclerView.NO_POSITION) {
                    items.removeAt(pos)
                    notifyItemRemoved(pos)
                    updateTitleStrike()
                }
            }
        }

        override fun getItemCount(): Int = items.size
    }

    override fun onCreateOptionsMenu(menu: Menu): Boolean {
        menuInflater.inflate(R.menu.menu_editor, menu)
        return true
    }

    override fun onOptionsItemSelected(item: MenuItem): Boolean {
        return when (item.itemId) {
            R.id.action_color -> {
                val row = LinearLayout(this).apply {
                    orientation = LinearLayout.HORIZONTAL
                    setPadding(36, 36, 36, 36)
                }
                val dialog = com.google.android.material.dialog.MaterialAlertDialogBuilder(this)
                    .setTitle(R.string.choose_color)
                    .setView(row)
                    .create()
                for (color in NoteColor.entries) {
                    val dot = View(this).apply {
                        layoutParams = LinearLayout.LayoutParams(0, 88, 1f).apply { setMargins(6, 0, 6, 0) }
                        background = GradientDrawable().apply {
                            shape = GradientDrawable.OVAL
                            setColor(color.headerColor())
                            setStroke(if (currentNote.colorKey == color.key) 6 else 2, 0xFF1C1B18.toInt())
                        }
                        setOnClickListener {
                            currentNote = currentNote.copy(colorKey = color.key)
                            applyNoteColor()
                            if (noteId > 0L) lifecycleScope.launch { repository.setColor(noteId, color.key) }
                            dialog.dismiss()
                        }
                    }
                    row.addView(dot)
                }
                dialog.show()
                true
            }
            R.id.action_pin -> {
                currentNote = currentNote.copy(isPinned = !currentNote.isPinned)
                persistCurrentAsync()
                true
            }
            R.id.action_lock -> {
                lifecycleScope.launch {
                    val hash = repository.getSetting(SettingsKeys.MASTER_PIN_HASH)
                    if (hash.isNullOrBlank()) {
                        PinDialogHelper.promptSetPin(this@ChecklistEditorActivity) { newHash ->
                            lifecycleScope.launch {
                                repository.putSetting(SettingsKeys.MASTER_PIN_HASH, newHash)
                                currentNote = currentNote.copy(isLocked = true)
                                persistCurrentAsync()
                            }
                        }
                    } else {
                        currentNote = currentNote.copy(isLocked = !currentNote.isLocked)
                        persistCurrentAsync()
                    }
                }
                true
            }
            R.id.action_reminder -> {
                lifecycleScope.launch {
                    if (noteId == 0L) {
                        currentNote = currentNote.copy(title = binding.editTitle.text?.toString().orEmpty().trim())
                        noteId = repository.saveChecklistNote(currentNote, items)
                        currentNote = currentNote.copy(id = noteId)
                    }
                    ReminderDialogHelper.show(
                        this@ChecklistEditorActivity,
                        currentReminder,
                        onSave = { millis, allDay, repeat ->
                            lifecycleScope.launch {
                                currentReminder = repository.setReminder(noteId, millis, allDay, repeat)
                                Toast.makeText(this@ChecklistEditorActivity, R.string.reminder_saved, Toast.LENGTH_SHORT).show()
                            }
                        },
                        onClear = {
                            lifecycleScope.launch {
                                repository.removeReminder(noteId)
                                currentReminder = null
                            }
                        }
                    )
                }
                true
            }
            R.id.action_archive -> {
                skipAutoSave = true
                lifecycleScope.launch {
                    if (noteId > 0L) {
                        if (currentNote.folder == NoteFolder.ARCHIVED) repository.restoreNote(noteId)
                        else repository.archiveNote(noteId)
                    }
                    finish()
                }
                true
            }
            R.id.action_delete -> {
                skipAutoSave = true
                lifecycleScope.launch {
                    if (noteId > 0L) repository.moveToTrash(noteId)
                    finish()
                }
                true
            }
            else -> super.onOptionsItemSelected(item)
        }
    }
}
