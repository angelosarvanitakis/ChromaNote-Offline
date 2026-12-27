package com.chromanote.offline.ui

import android.content.Intent
import android.content.res.Configuration
import android.os.Bundle
import android.view.View
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.LinearLayoutManager
import com.chromanote.offline.R
import com.chromanote.offline.data.NoteRepository
import com.chromanote.offline.data.NoteType
import com.chromanote.offline.data.ViewMode
import com.chromanote.offline.databinding.ActivityCalendarBinding
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale

class CalendarActivity : AppCompatActivity() {

    private lateinit var binding: ActivityCalendarBinding
    private lateinit var repository: NoteRepository
    private lateinit var adapter: NoteAdapter

    private val dateKeyFmt = SimpleDateFormat("yyyy-MM-dd", Locale.US)
    private var selectedDate: String = dateKeyFmt.format(Calendar.getInstance().time)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityCalendarBinding.inflate(layoutInflater)
        setContentView(binding.root)
        setSupportActionBar(binding.toolbar)
        supportActionBar?.setDisplayHomeAsUpEnabled(true)
        binding.toolbar.setNavigationOnClickListener { finish() }

        repository = (application as ChromaNoteApp).repository
        val isDark = (resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) ==
            Configuration.UI_MODE_NIGHT_YES

        adapter = NoteAdapter(
            viewMode = ViewMode.LIST,
            isDarkTheme = isDark,
            onNoteClick = { bundle ->
                val target = if (bundle.note.type == NoteType.CHECKLIST) {
                    ChecklistEditorActivity::class.java
                } else {
                    TextNoteEditorActivity::class.java
                }
                startActivity(Intent(this, target).putExtra("extra_note_id", bundle.note.id))
            },
            onNoteLongClick = {}
        )

        binding.recyclerDateNotes.layoutManager = LinearLayoutManager(this)
        binding.recyclerDateNotes.adapter = adapter

        binding.calendarView.setOnDateChangeListener { _, year, month, dayOfMonth ->
            val cal = Calendar.getInstance().apply { set(year, month, dayOfMonth) }
            selectedDate = dateKeyFmt.format(cal.time)
            loadNotesForSelectedDate()
        }

        binding.fabAddForDate.setOnClickListener {
            val choices = arrayOf(getString(R.string.new_text_note), getString(R.string.new_checklist))
            MaterialAlertDialogBuilder(this)
                .setTitle(selectedDate)
                .setItems(choices) { _, which ->
                    val target = if (which == 0) TextNoteEditorActivity::class.java else ChecklistEditorActivity::class.java
                    startActivity(Intent(this, target).putExtra("extra_calendar_date", selectedDate))
                }
                .show()
        }
    }

    override fun onResume() {
        super.onResume()
        loadNotesForSelectedDate()
    }

    private fun loadNotesForSelectedDate() {
        binding.selectedDateTitle.text = getString(R.string.notes_for_date, selectedDate)
        lifecycleScope.launch {
            val notes = repository.getNotesForDate(selectedDate)
            adapter.submitList(notes)
            binding.emptyDateView.visibility = if (notes.isEmpty()) View.VISIBLE else View.GONE
        }
    }
}
