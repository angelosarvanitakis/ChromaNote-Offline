package com.chromanote.offline.ui

import android.os.Bundle
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import com.chromanote.offline.R
import com.chromanote.offline.data.NoteRepository
import com.chromanote.offline.data.SettingsKeys
import com.chromanote.offline.databinding.ActivitySettingsBinding
import com.chromanote.offline.util.BackupManager
import com.chromanote.offline.util.LocaleHelper
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import kotlinx.coroutines.launch

class SettingsActivity : AppCompatActivity() {

    private lateinit var binding: ActivitySettingsBinding
    private lateinit var repository: NoteRepository

    private val exportLauncher =
        registerForActivityResult(ActivityResultContracts.CreateDocument("application/json")) { uri ->
            if (uri != null) {
                lifecycleScope.launch {
                    val result = BackupManager.exportToUri(this@SettingsActivity, uri, repository)
                    result.onSuccess { count ->
                        Toast.makeText(
                            this@SettingsActivity,
                            getString(R.string.export_success, count),
                            Toast.LENGTH_LONG
                        ).show()
                    }.onFailure { err ->
                        Toast.makeText(this@SettingsActivity, err.localizedMessage, Toast.LENGTH_LONG).show()
                    }
                }
            }
        }

    private val importLauncher =
        registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
            if (uri != null) {
                MaterialAlertDialogBuilder(this)
                    .setTitle(R.string.import_backup)
                    .setMessage(R.string.import_confirm_message)
                    .setPositiveButton(R.string.restore) { _, _ ->
                        lifecycleScope.launch {
                            val result = BackupManager.importFromUri(this@SettingsActivity, uri, repository)
                            result.onSuccess { count ->
                                Toast.makeText(
                                    this@SettingsActivity,
                                    getString(R.string.import_success, count),
                                    Toast.LENGTH_LONG
                                ).show()
                            }.onFailure { err ->
                                Toast.makeText(this@SettingsActivity, err.localizedMessage, Toast.LENGTH_LONG).show()
                            }
                        }
                    }
                    .setNegativeButton(R.string.cancel, null)
                    .show()
            }
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivitySettingsBinding.inflate(layoutInflater)
        setContentView(binding.root)
        setSupportActionBar(binding.toolbar)
        supportActionBar?.setDisplayHomeAsUpEnabled(true)
        binding.toolbar.setNavigationOnClickListener { finish() }

        repository = (application as ChromaNoteApp).repository

        refreshSummary()

        binding.rowLanguage.setOnClickListener {
            val labels = arrayOf(getString(R.string.lang_english), getString(R.string.lang_greek))
            val tags = arrayOf(LocaleHelper.LANG_ENGLISH, LocaleHelper.LANG_GREEK)
            val currentIdx = if (LocaleHelper.getCurrentLanguageTag() == LocaleHelper.LANG_GREEK) 1 else 0
            MaterialAlertDialogBuilder(this)
                .setTitle(R.string.language)
                .setSingleChoiceItems(labels, currentIdx) { dialog, which ->
                    lifecycleScope.launch { repository.putSetting(SettingsKeys.LANGUAGE_TAG, tags[which]) }
                    LocaleHelper.applyLanguage(tags[which])
                    dialog.dismiss()
                }
                .show()
        }

        binding.rowTheme.setOnClickListener {
            val labels = arrayOf(
                getString(R.string.theme_system),
                getString(R.string.theme_light),
                getString(R.string.theme_dark)
            )
            val values = arrayOf("system", "light", "dark")
            MaterialAlertDialogBuilder(this)
                .setTitle(R.string.theme)
                .setItems(labels) { _, which ->
                    lifecycleScope.launch { repository.putSetting(SettingsKeys.THEME_MODE, values[which]) }
                    LocaleHelper.applyTheme(values[which])
                    refreshSummary()
                }
                .show()
        }

        binding.rowPin.setOnClickListener {
            lifecycleScope.launch {
                val existingHash = repository.getSetting(SettingsKeys.MASTER_PIN_HASH)
                if (existingHash.isNullOrBlank()) {
                    PinDialogHelper.promptSetPin(this@SettingsActivity) { hash ->
                        lifecycleScope.launch {
                            repository.putSetting(SettingsKeys.MASTER_PIN_HASH, hash)
                            Toast.makeText(this@SettingsActivity, R.string.pin_saved, Toast.LENGTH_SHORT).show()
                            refreshSummary()
                        }
                    }
                } else {
                    val opts = arrayOf(getString(R.string.change_pin), getString(R.string.remove_pin))
                    MaterialAlertDialogBuilder(this@SettingsActivity)
                        .setTitle(R.string.master_pin)
                        .setItems(opts) { _, which ->
                            PinDialogHelper.promptVerifyPin(this@SettingsActivity, existingHash) {
                                if (which == 0) {
                                    PinDialogHelper.promptSetPin(this@SettingsActivity) { newHash ->
                                        lifecycleScope.launch {
                                            repository.putSetting(SettingsKeys.MASTER_PIN_HASH, newHash)
                                            Toast.makeText(this@SettingsActivity, R.string.pin_saved, Toast.LENGTH_SHORT).show()
                                        }
                                    }
                                } else {
                                    lifecycleScope.launch {
                                        repository.deleteSetting(SettingsKeys.MASTER_PIN_HASH)
                                        Toast.makeText(this@SettingsActivity, R.string.pin_removed, Toast.LENGTH_SHORT).show()
                                        refreshSummary()
                                    }
                                }
                            }
                        }
                        .show()
                }
            }
        }

        binding.rowExport.setOnClickListener {
            exportLauncher.launch("chromanote_backup.json")
        }

        binding.rowImport.setOnClickListener {
            importLauncher.launch(arrayOf("application/json"))
        }

        binding.rowEmptyTrash.setOnClickListener {
            MaterialAlertDialogBuilder(this)
                .setTitle(R.string.empty_trash_action)
                .setMessage(R.string.empty_trash_confirm)
                .setPositiveButton(R.string.delete_permanently) { _, _ ->
                    lifecycleScope.launch {
                        repository.emptyTrash()
                        Toast.makeText(this@SettingsActivity, R.string.trash_emptied, Toast.LENGTH_SHORT).show()
                    }
                }
                .setNegativeButton(R.string.cancel, null)
                .show()
        }
    }

    private fun refreshSummary() {
        binding.languageValue.text = if (LocaleHelper.getCurrentLanguageTag() == LocaleHelper.LANG_GREEK) {
            getString(R.string.lang_greek)
        } else {
            getString(R.string.lang_english)
        }
        lifecycleScope.launch {
            val theme = repository.getSetting(SettingsKeys.THEME_MODE) ?: "system"
            binding.themeValue.text = when (theme) {
                "light" -> getString(R.string.theme_light)
                "dark" -> getString(R.string.theme_dark)
                else -> getString(R.string.theme_system)
            }
            val hasPin = !repository.getSetting(SettingsKeys.MASTER_PIN_HASH).isNullOrBlank()
            binding.pinValue.text = getString(if (hasPin) R.string.pin_enabled else R.string.pin_disabled)
        }
    }
}
