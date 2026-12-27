package com.chromanote.offline.widget

import android.appwidget.AppWidgetManager
import android.content.Intent
import android.content.res.Configuration
import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.chromanote.offline.R
import com.chromanote.offline.data.NoteColor
import com.chromanote.offline.data.NoteType
import com.chromanote.offline.data.NoteWithDetails
import com.chromanote.offline.databinding.ActivityWidgetConfigBinding
import com.chromanote.offline.ui.ChromaNoteApp
import com.chromanote.offline.util.WidgetHelper
import kotlinx.coroutines.launch

class WidgetConfigActivity : AppCompatActivity() {

    private lateinit var binding: ActivityWidgetConfigBinding
    private var appWidgetId = AppWidgetManager.INVALID_APPWIDGET_ID

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setResult(RESULT_CANCELED)

        binding = ActivityWidgetConfigBinding.inflate(layoutInflater)
        setContentView(binding.root)

        appWidgetId = intent?.extras?.getInt(
            AppWidgetManager.EXTRA_APPWIDGET_ID,
            AppWidgetManager.INVALID_APPWIDGET_ID
        ) ?: AppWidgetManager.INVALID_APPWIDGET_ID

        if (appWidgetId == AppWidgetManager.INVALID_APPWIDGET_ID) {
            finish()
            return
        }

        binding.toolbar.setNavigationOnClickListener { finish() }
        binding.recyclerWidgetNotes.layoutManager = LinearLayoutManager(this)

        val repo = (application as ChromaNoteApp).repository
        val isDark = (resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) ==
            Configuration.UI_MODE_NIGHT_YES

        lifecycleScope.launch {
            val notes = repo.getAllNonTrashNotes()
            binding.emptyText.visibility = if (notes.isEmpty()) View.VISIBLE else View.GONE
            binding.recyclerWidgetNotes.adapter = WidgetPickAdapter(notes, isDark) { selected ->
                WidgetHelper.bindWidgetToNote(this@WidgetConfigActivity, appWidgetId, selected.note.id)
                lifecycleScope.launch {
                    StickyNoteWidgetProvider.updateAppWidget(
                        this@WidgetConfigActivity,
                        AppWidgetManager.getInstance(this@WidgetConfigActivity),
                        appWidgetId
                    )
                    val resultIntent = Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId)
                    setResult(RESULT_OK, resultIntent)
                    finish()
                }
            }
        }
    }

    private class WidgetPickAdapter(
        private val items: List<NoteWithDetails>,
        private val isDark: Boolean,
        private val onClick: (NoteWithDetails) -> Unit
    ) : RecyclerView.Adapter<WidgetPickAdapter.Holder>() {

        class Holder(view: View) : RecyclerView.ViewHolder(view) {
            val container: View = view.findViewById(R.id.cardRoot)
            val title: TextView = view.findViewById(R.id.noteTitle)
            val subtitle: TextView = view.findViewById(R.id.noteSubtitle)
        }

        override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): Holder {
            val view = LayoutInflater.from(parent.context)
                .inflate(R.layout.item_widget_pick, parent, false)
            return Holder(view)
        }

        override fun onBindViewHolder(holder: Holder, position: Int) {
            val bundle = items[position]
            val note = bundle.note
            val color = NoteColor.fromKey(note.colorKey)
            holder.container.setBackgroundColor(color.bgColor(isDark))
            holder.title.text = note.title.ifBlank { holder.itemView.context.getString(R.string.untitled_note) }
            holder.title.setTextColor(color.textColor(isDark))
            holder.subtitle.text = when {
                note.isLocked -> holder.itemView.context.getString(R.string.locked_note_preview)
                note.type == NoteType.CHECKLIST -> "${bundle.items.count { it.isChecked }}/${bundle.items.size}"
                else -> note.content.replace("\n", " ").take(80)
            }
            holder.subtitle.setTextColor(color.secondaryTextColor(isDark))
            holder.container.setOnClickListener { onClick(bundle) }
        }

        override fun getItemCount(): Int = items.size
    }
}
