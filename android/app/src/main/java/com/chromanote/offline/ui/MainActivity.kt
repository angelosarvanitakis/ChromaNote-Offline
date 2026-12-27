package com.chromanote.offline.ui

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.view.Menu
import android.view.MenuItem
import android.view.View
import android.widget.LinearLayout
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.appcompat.widget.SearchView
import androidx.core.content.ContextCompat
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.StaggeredGridLayoutManager
import com.chromanote.offline.R
import com.chromanote.offline.data.NoteColor
import com.chromanote.offline.data.NoteFolder
import com.chromanote.offline.data.NoteRepository
import com.chromanote.offline.data.NoteType
import com.chromanote.offline.data.NoteWithDetails
import com.chromanote.offline.data.SettingsKeys
import com.chromanote.offline.data.SortMode
import com.chromanote.offline.data.ViewMode
import com.chromanote.offline.databinding.ActivityMainBinding
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.launch

class MainActivity : AppCompatActivity() {

    private lateinit var binding: ActivityMainBinding
    private lateinit var repository: NoteRepository
    private lateinit var adapter: NoteAdapter

    private var currentFolder = NoteFolder.ACTIVE
    private var currentSort = SortMode.MODIFIED_DESC
    private var currentView = ViewMode.LIST
    private var activeColorFilter: String? = null
    private var searchQuery: String = ""
    private var allNotes: List<NoteWithDetails> = emptyList()
    private var observeJob: Job? = null

    private val requestNotifPermission =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { /* handled gracefully */ }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityMainBinding.inflate(layoutInflater)
        setContentView(binding.root)
        setSupportActionBar(binding.toolbar)

        repository = (application as ChromaNoteApp).repository
        val isDark = isDarkThemeActive()

        adapter = NoteAdapter(
            viewMode = currentView,
            isDarkTheme = isDark,
            onNoteClick = { openNoteWithLockCheck(it) },
            onNoteLongClick = { showNoteActions(it) }
        )

        binding.recyclerNotes.adapter = adapter
        applyLayoutManager()
        buildColorFilterBar()
        setupFab()
        setupFolderNavigation()
        maybeAskNotificationPermission()

        lifecycleScope.launch {
            currentSort = SortMode.fromKey(repository.getSetting(SettingsKeys.SORT_MODE))
            currentView = ViewMode.fromKey(repository.getSetting(SettingsKeys.VIEW_MODE))
            adapter.updateViewMode(currentView)
            applyLayoutManager()
        }

        observeCurrentFolder()
    }

    override fun onResume() {
        super.onResume()
        adapter.updateTheme(isDarkThemeActive())
    }

    private fun isDarkThemeActive(): Boolean =
        (resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES

    private fun maybeAskNotificationPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED
            ) {
                requestNotifPermission.launch(Manifest.permission.POST_NOTIFICATIONS)
            }
        }
    }

    private fun observeCurrentFolder() {
        observeJob?.cancel()
        observeJob = lifecycleScope.launch {
            repository.observeNotes(currentFolder).collectLatest { list ->
                allNotes = list
                renderFilteredList()
            }
        }
    }

    private fun renderFilteredList() {
        val q = searchQuery.trim().lowercase()
        val filtered = allNotes.filter { bundle ->
            val matchesColor = activeColorFilter == null || bundle.note.colorKey == activeColorFilter
            val matchesQuery = q.isEmpty() ||
                bundle.note.title.lowercase().contains(q) ||
                bundle.note.content.lowercase().contains(q) ||
                bundle.items.any { it.text.lowercase().contains(q) }
            matchesColor && matchesQuery
        }

        val sorted = when (currentSort) {
            SortMode.MODIFIED_DESC -> filtered.sortedWith(
                compareByDescending<NoteWithDetails> { it.note.isPinned }
                    .thenByDescending { it.note.updatedAt }
            )
            SortMode.CREATED_DESC -> filtered.sortedWith(
                compareByDescending<NoteWithDetails> { it.note.isPinned }
                    .thenByDescending { it.note.createdAt }
            )
            SortMode.ALPHA_ASC -> filtered.sortedWith(
                compareByDescending<NoteWithDetails> { it.note.isPinned }
                    .thenBy { it.note.title.lowercase() }
            )
            SortMode.COLOR -> filtered.sortedWith(
                compareByDescending<NoteWithDetails> { it.note.isPinned }
                    .thenBy { NoteColor.fromKey(it.note.colorKey).sortOrder }
                    .thenByDescending { it.note.updatedAt }
            )
        }

        adapter.submitList(sorted)
        binding.emptyView.visibility = if (sorted.isEmpty()) View.VISIBLE else View.GONE
        binding.emptyView.text = when (currentFolder) {
            NoteFolder.ARCHIVED -> getString(R.string.empty_archive)
            NoteFolder.TRASH -> getString(R.string.empty_trash)
            else -> getString(R.string.empty_notes)
        }
    }

    private fun applyLayoutManager() {
        binding.recyclerNotes.layoutManager = if (currentView == ViewMode.GRID) {
            StaggeredGridLayoutManager(2, StaggeredGridLayoutManager.VERTICAL)
        } else {
            LinearLayoutManager(this)
        }
    }

    private fun buildColorFilterBar() {
        val bar = binding.colorFilterContainer
        bar.removeAllViews()

        val allDot = View(this).apply {
            layoutParams = LinearLayout.LayoutParams(72, 72).apply { setMargins(8, 8, 8, 8) }
            background = GradientDrawable().apply {
                shape = GradientDrawable.OVAL
                setColor(0xFF8E8E93.toInt())
                setStroke(if (activeColorFilter == null) 6 else 2, 0xFF1C1B18.toInt())
            }
            contentDescription = getString(R.string.all_colors)
            setOnClickListener {
                activeColorFilter = null
                buildColorFilterBar()
                renderFilteredList()
            }
        }
        bar.addView(allDot)

        for (color in NoteColor.entries) {
            val dot = View(this).apply {
                layoutParams = LinearLayout.LayoutParams(72, 72).apply { setMargins(8, 8, 8, 8) }
                background = GradientDrawable().apply {
                    shape = GradientDrawable.OVAL
                    setColor(color.headerColor())
                    setStroke(
                        if (activeColorFilter == color.key) 7 else 2,
                        if (activeColorFilter == color.key) 0xFF1C1B18.toInt() else 0x44000000
                    )
                }
                setOnClickListener {
                    activeColorFilter = if (activeColorFilter == color.key) null else color.key
                    buildColorFilterBar()
                    renderFilteredList()
                }
            }
            bar.addView(dot)
        }
    }

    private fun setupFab() {
        binding.fabAdd.setOnClickListener {
            val choices = arrayOf(
                getString(R.string.new_text_note),
                getString(R.string.new_checklist)
            )
            MaterialAlertDialogBuilder(this)
                .setTitle(R.string.create_note)
                .setItems(choices) { _, which ->
                    val target = if (which == 0) {
                        TextNoteEditorActivity::class.java
                    } else {
                        ChecklistEditorActivity::class.java
                    }
                    startActivity(Intent(this, target))
                }
                .show()
        }
    }

    private fun setupFolderNavigation() {
        binding.bottomNav.setOnItemSelectedListener { item ->
            when (item.itemId) {
                R.id.nav_notes -> {
                    currentFolder = NoteFolder.ACTIVE
                    supportActionBar?.title = getString(R.string.app_name)
                    binding.fabAdd.show()
                    observeCurrentFolder()
                    true
                }
                R.id.nav_calendar -> {
                    startActivity(Intent(this, CalendarActivity::class.java))
                    false
                }
                R.id.nav_archive -> {
                    currentFolder = NoteFolder.ARCHIVED
                    supportActionBar?.title = getString(R.string.archive)
                    binding.fabAdd.hide()
                    observeCurrentFolder()
                    true
                }
                R.id.nav_trash -> {
                    currentFolder = NoteFolder.TRASH
                    supportActionBar?.title = getString(R.string.trash)
                    binding.fabAdd.hide()
                    observeCurrentFolder()
                    true
                }
                else -> false
            }
        }
    }

    private fun openNoteWithLockCheck(bundle: NoteWithDetails) {
        if (bundle.note.isLocked && currentFolder != NoteFolder.TRASH) {
            lifecycleScope.launch {
                val hash = repository.getSetting(SettingsKeys.MASTER_PIN_HASH)
                if (hash.isNullOrBlank()) {
                    launchEditor(bundle)
                } else {
                    PinDialogHelper.promptVerifyPin(this@MainActivity, hash) {
                        launchEditor(bundle)
                    }
                }
            }
        } else {
            launchEditor(bundle)
        }
    }

    private fun launchEditor(bundle: NoteWithDetails) {
        val target = if (bundle.note.type == NoteType.CHECKLIST) {
            ChecklistEditorActivity::class.java
        } else {
            TextNoteEditorActivity::class.java
        }
        startActivity(Intent(this, target).putExtra("extra_note_id", bundle.note.id))
    }

    private fun showNoteActions(bundle: NoteWithDetails) {
        val note = bundle.note
        val options = mutableListOf<String>()
        val actions = mutableListOf<() -> Unit>()

        if (currentFolder == NoteFolder.TRASH) {
            options.add(getString(R.string.restore))
            actions.add { lifecycleScope.launch { repository.restoreNote(note.id) } }
            options.add(getString(R.string.delete_permanently))
            actions.add { lifecycleScope.launch { repository.deletePermanently(note) } }
        } else {
            options.add(getString(if (note.isPinned) R.string.unpin else R.string.pin_to_top))
            actions.add { lifecycleScope.launch { repository.setPinned(note.id, !note.isPinned) } }
            options.add(getString(if (currentFolder == NoteFolder.ARCHIVED) R.string.unarchive else R.string.archive))
            actions.add {
                lifecycleScope.launch {
                    if (currentFolder == NoteFolder.ARCHIVED) repository.restoreNote(note.id)
                    else repository.archiveNote(note.id)
                }
            }
            options.add(getString(R.string.move_to_trash))
            actions.add { lifecycleScope.launch { repository.moveToTrash(note.id) } }
        }

        MaterialAlertDialogBuilder(this)
            .setTitle(note.title.ifBlank { getString(R.string.untitled_note) })
            .setItems(options.toTypedArray()) { _, idx -> actions[idx]() }
            .show()
    }

    override fun onCreateOptionsMenu(menu: Menu): Boolean {
        menuInflater.inflate(R.menu.menu_main, menu)
        val searchItem = menu.findItem(R.id.action_search)
        val searchView = searchItem.actionView as SearchView
        searchView.queryHint = getString(R.string.search_hint)
        searchView.setOnQueryTextListener(object : SearchView.OnQueryTextListener {
            override fun onQueryTextSubmit(query: String?): Boolean = false
            override fun onQueryTextChange(newText: String?): Boolean {
                searchQuery = newText.orEmpty()
                renderFilteredList()
                return true
            }
        })
        return true
    }

    override fun onOptionsItemSelected(item: MenuItem): Boolean {
        return when (item.itemId) {
            R.id.action_view_mode -> {
                val modes = arrayOf(
                    getString(R.string.view_list),
                    getString(R.string.view_grid),
                    getString(R.string.view_details)
                )
                MaterialAlertDialogBuilder(this)
                    .setTitle(R.string.view_mode)
                    .setSingleChoiceItems(modes, currentView.ordinal) { dialog, which ->
                        currentView = ViewMode.entries[which]
                        lifecycleScope.launch { repository.putSetting(SettingsKeys.VIEW_MODE, currentView.key) }
                        adapter.updateViewMode(currentView)
                        applyLayoutManager()
                        dialog.dismiss()
                    }.show()
                true
            }
            R.id.action_sort -> {
                val sorts = arrayOf(
                    getString(R.string.sort_modified),
                    getString(R.string.sort_created),
                    getString(R.string.sort_alpha),
                    getString(R.string.sort_color)
                )
                MaterialAlertDialogBuilder(this)
                    .setTitle(R.string.sort_by)
                    .setSingleChoiceItems(sorts, currentSort.ordinal) { dialog, which ->
                        currentSort = SortMode.entries[which]
                        lifecycleScope.launch { repository.putSetting(SettingsKeys.SORT_MODE, currentSort.key) }
                        renderFilteredList()
                        dialog.dismiss()
                    }.show()
                true
            }
            R.id.action_settings -> {
                startActivity(Intent(this, SettingsActivity::class.java))
                true
            }
            else -> super.onOptionsItemSelected(item)
        }
    }
}
