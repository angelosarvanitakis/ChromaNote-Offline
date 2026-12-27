package com.chromanote.offline.ui

import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.text.method.LinkMovementMethod
import android.view.Menu
import android.view.MenuItem
import android.view.View
import android.widget.LinearLayout
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import com.chromanote.offline.R
import com.chromanote.offline.data.NoteColor
import com.chromanote.offline.data.NoteEntity
import com.chromanote.offline.data.NoteFolder
import com.chromanote.offline.data.NoteRepository
import com.chromanote.offline.data.NoteType
import com.chromanote.offline.data.ReminderEntity
import com.chromanote.offline.data.SettingsKeys
import com.chromanote.offline.databinding.ActivityTextNoteEditorBinding
import com.chromanote.offline.util.WikiLinkHelper
import kotlinx.coroutines.launch

class TextNoteEditorActivity : AppCompatActivity() {

    private lateinit var binding: ActivityTextNoteEditorBinding
    private lateinit var repository: NoteRepository

    private var noteId: Long = 0L
    private var currentNote = NoteEntity(type = NoteType.TEXT)
    private var currentReminder: ReminderEntity? = null
    private var isViewMode = false
    private var skipAutoSave = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityTextNoteEditorBinding.inflate(layoutInflater)
        setContentView(binding.root)
        setSupportActionBar(binding.toolbar)
        supportActionBar?.setDisplayHomeAsUpEnabled(true)

        repository = (application as ChromaNoteApp).repository
        noteId = intent.getLongExtra("extra_note_id", 0L)
        val initialDate = intent.getStringExtra("extra_calendar_date")

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                saveAndFinish()
            }
        })

        binding.toolbar.setNavigationOnClickListener { saveAndFinish() }

        binding.btnPastePlain.setOnClickListener { pastePlainText() }
        binding.btnToggleMode.setOnClickListener {
            isViewMode = !isViewMode
            renderEditorMode()
        }

        if (noteId > 0L) {
            lifecycleScope.launch {
                val bundle = repository.getNoteWithDetails(noteId)
                if (bundle != null) {
                    currentNote = bundle.note
                    currentReminder = bundle.activeReminder
                    binding.editTitle.setText(currentNote.title)
                    binding.editContent.setText(currentNote.content)
                    applyNoteColor()
                    renderEditorMode()
                }
            }
        } else {
            currentNote = NoteEntity(
                type = NoteType.TEXT,
                calendarDate = initialDate
            )
            applyNoteColor()
            renderEditorMode()
        }
    }

    override fun onPause() {
        super.onPause()
        if (!skipAutoSave) {
            persistCurrentNoteAsync()
        }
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
        binding.editContent.setTextColor(color.textColor(dark))
        binding.editContent.setHintTextColor(color.secondaryTextColor(dark))
        binding.editContent.setLineColor(if (color.isDarkSurface(dark)) 0x28FFFFFF else 0x22000000)
        binding.textViewMode.setTextColor(color.textColor(dark))
    }

    private fun renderEditorMode() {
        if (isViewMode) {
            val raw = binding.editContent.text?.toString().orEmpty()
            val linkColor = if (NoteColor.fromKey(currentNote.colorKey).isDarkSurface(isDark())) 0xFF90CAF9.toInt() else 0xFF1565C0.toInt()
            binding.textViewMode.text = WikiLinkHelper.buildInteractiveText(raw, linkColor) { title ->
                lifecycleScope.launch {
                    val linkedId = repository.findOrCreateByTitle(title)
                    startActivity(
                        Intent(this@TextNoteEditorActivity, TextNoteEditorActivity::class.java)
                            .putExtra("extra_note_id", linkedId)
                    )
                }
            }
            binding.textViewMode.movementMethod = LinkMovementMethod.getInstance()
            binding.editContent.visibility = View.GONE
            binding.textViewMode.visibility = View.VISIBLE
            binding.btnToggleMode.setText(R.string.edit_mode)
        } else {
            binding.editContent.visibility = View.VISIBLE
            binding.textViewMode.visibility = View.GONE
            binding.btnToggleMode.setText(R.string.view_mode_links)
        }
    }

    private fun pastePlainText() {
        val clipboard = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        val clip = clipboard.primaryClip
        if (clip != null && clip.itemCount > 0) {
            val plain = clip.getItemAt(0).coerceToText(this).toString()
            val start = binding.editContent.selectionStart.coerceAtLeast(0)
            val end = binding.editContent.selectionEnd.coerceAtLeast(0)
            binding.editContent.text?.replace(minOf(start, end), maxOf(start, end), plain)
            Toast.makeText(this, R.string.pasted_plain_text, Toast.LENGTH_SHORT).show()
        }
    }

    private fun saveAndFinish() {
        skipAutoSave = true
        val title = binding.editTitle.text?.toString().orEmpty().trim()
        val content = binding.editContent.text?.toString().orEmpty()
        lifecycleScope.launch {
            if (title.isNotEmpty() || content.isNotBlank() || noteId > 0L) {
                currentNote = currentNote.copy(title = title, content = content)
                noteId = repository.saveTextNote(currentNote)
            }
            finish()
        }
    }

    private fun persistCurrentNoteAsync() {
        val title = binding.editTitle.text?.toString().orEmpty().trim()
        val content = binding.editContent.text?.toString().orEmpty()
        if (title.isEmpty() && content.isBlank() && noteId == 0L) return
        currentNote = currentNote.copy(title = title, content = content)
        lifecycleScope.launch {
            noteId = repository.saveTextNote(currentNote)
            currentNote = currentNote.copy(id = noteId)
        }
    }

    private fun showColorPicker() {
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
    }

    override fun onCreateOptionsMenu(menu: Menu): Boolean {
        menuInflater.inflate(R.menu.menu_editor, menu)
        return true
    }

    override fun onOptionsItemSelected(item: MenuItem): Boolean {
        return when (item.itemId) {
            R.id.action_color -> {
                showColorPicker()
                true
            }
            R.id.action_pin -> {
                currentNote = currentNote.copy(isPinned = !currentNote.isPinned)
                Toast.makeText(
                    this,
                    if (currentNote.isPinned) R.string.pinned else R.string.unpinned,
                    Toast.LENGTH_SHORT
                ).show()
                persistCurrentNoteAsync()
                true
            }
            R.id.action_lock -> {
                lifecycleScope.launch {
                    val hash = repository.getSetting(SettingsKeys.MASTER_PIN_HASH)
                    if (hash.isNullOrBlank()) {
                        PinDialogHelper.promptSetPin(this@TextNoteEditorActivity) { newHash ->
                            lifecycleScope.launch {
                                repository.putSetting(SettingsKeys.MASTER_PIN_HASH, newHash)
                                currentNote = currentNote.copy(isLocked = true)
                                persistCurrentNoteAsync()
                                Toast.makeText(this@TextNoteEditorActivity, R.string.note_locked, Toast.LENGTH_SHORT).show()
                            }
                        }
                    } else {
                        currentNote = currentNote.copy(isLocked = !currentNote.isLocked)
                        persistCurrentNoteAsync()
                        Toast.makeText(
                            this@TextNoteEditorActivity,
                            if (currentNote.isLocked) R.string.note_locked else R.string.note_unlocked,
                            Toast.LENGTH_SHORT
                        ).show()
                    }
                }
                true
            }
            R.id.action_reminder -> {
                lifecycleScope.launch {
                    if (noteId == 0L) {
                        currentNote = currentNote.copy(
                            title = binding.editTitle.text?.toString().orEmpty().trim(),
                            content = binding.editContent.text?.toString().orEmpty()
                        )
                        noteId = repository.saveTextNote(currentNote)
                        currentNote = currentNote.copy(id = noteId)
                    }
                    ReminderDialogHelper.show(
                        this@TextNoteEditorActivity,
                        currentReminder,
                        onSave = { millis, allDay, repeat ->
                            lifecycleScope.launch {
                                currentReminder = repository.setReminder(noteId, millis, allDay, repeat)
                                Toast.makeText(this@TextNoteEditorActivity, R.string.reminder_saved, Toast.LENGTH_SHORT).show()
                            }
                        },
                        onClear = {
                            lifecycleScope.launch {
                                repository.removeReminder(noteId)
                                currentReminder = null
                                Toast.makeText(this@TextNoteEditorActivity, R.string.reminder_removed, Toast.LENGTH_SHORT).show()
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
                        val dest = if (currentNote.folder == NoteFolder.ARCHIVED) NoteFolder.ACTIVE else NoteFolder.ARCHIVED
                        if (dest == NoteFolder.ARCHIVED) repository.archiveNote(noteId) else repository.restoreNote(noteId)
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
