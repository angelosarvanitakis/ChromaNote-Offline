package com.chromanote.offline.ui

import android.app.DatePickerDialog
import android.app.TimePickerDialog
import android.content.Context
import android.widget.ArrayAdapter
import android.widget.CheckBox
import android.widget.LinearLayout
import android.widget.Spinner
import android.widget.TextView
import com.chromanote.offline.R
import com.chromanote.offline.data.ReminderEntity
import com.chromanote.offline.data.RepeatMode
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale

object ReminderDialogHelper {

    fun show(
        context: Context,
        existing: ReminderEntity?,
        onSave: (triggerMillis: Long, isAllDay: Boolean, repeatMode: String) -> Unit,
        onClear: () -> Unit
    ) {
        val cal = Calendar.getInstance().apply {
            if (existing != null) {
                timeInMillis = existing.triggerAtMillis
            } else {
                add(Calendar.HOUR_OF_DAY, 1)
                set(Calendar.MINUTE, 0)
                set(Calendar.SECOND, 0)
            }
        }

        val dateFmt = SimpleDateFormat("EEE, dd MMM yyyy", Locale.getDefault())
        val timeFmt = SimpleDateFormat("HH:mm", Locale.getDefault())

        val dateText = TextView(context).apply {
            textSize = 16f
            setPadding(0, 16, 0, 16)
            text = dateFmt.format(cal.time)
        }
        val timeText = TextView(context).apply {
            textSize = 16f
            setPadding(0, 16, 0, 16)
            text = timeFmt.format(cal.time)
        }
        val allDayCheck = CheckBox(context).apply {
            text = context.getString(R.string.reminder_all_day)
            isChecked = existing?.isAllDay ?: false
            timeText.isEnabled = !isChecked
            setOnCheckedChangeListener { _, checked -> timeText.isEnabled = !checked }
        }

        val repeatModes = listOf(
            RepeatMode.NONE to context.getString(R.string.repeat_none),
            RepeatMode.DAILY to context.getString(R.string.repeat_daily),
            RepeatMode.WEEKLY to context.getString(R.string.repeat_weekly),
            RepeatMode.MONTHLY to context.getString(R.string.repeat_monthly),
            RepeatMode.YEARLY to context.getString(R.string.repeat_yearly)
        )
        val spinner = Spinner(context).apply {
            adapter = ArrayAdapter(
                context,
                android.R.layout.simple_spinner_dropdown_item,
                repeatModes.map { it.second }
            )
            val idx = repeatModes.indexOfFirst { it.first == existing?.repeatMode }.coerceAtLeast(0)
            setSelection(idx)
        }

        dateText.setOnClickListener {
            DatePickerDialog(
                context,
                { _, y, m, d ->
                    cal.set(y, m, d)
                    dateText.text = dateFmt.format(cal.time)
                },
                cal.get(Calendar.YEAR),
                cal.get(Calendar.MONTH),
                cal.get(Calendar.DAY_OF_MONTH)
            ).show()
        }

        timeText.setOnClickListener {
            TimePickerDialog(
                context,
                { _, h, min ->
                    cal.set(Calendar.HOUR_OF_DAY, h)
                    cal.set(Calendar.MINUTE, min)
                    timeText.text = timeFmt.format(cal.time)
                },
                cal.get(Calendar.HOUR_OF_DAY),
                cal.get(Calendar.MINUTE),
                true
            ).show()
        }

        val layout = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(48, 24, 48, 12)
            addView(dateText)
            addView(allDayCheck)
            addView(timeText)
            addView(spinner)
        }

        val builder = MaterialAlertDialogBuilder(context)
            .setTitle(R.string.set_reminder)
            .setView(layout)
            .setPositiveButton(R.string.save) { _, _ ->
                if (allDayCheck.isChecked) {
                    cal.set(Calendar.HOUR_OF_DAY, 9)
                    cal.set(Calendar.MINUTE, 0)
                }
                val selectedRepeat = repeatModes[spinner.selectedItemPosition].first
                onSave(cal.timeInMillis, allDayCheck.isChecked, selectedRepeat)
            }
            .setNegativeButton(R.string.cancel, null)

        if (existing != null) {
            builder.setNeutralButton(R.string.remove_reminder) { _, _ -> onClear() }
        }
        builder.show()
    }
}
