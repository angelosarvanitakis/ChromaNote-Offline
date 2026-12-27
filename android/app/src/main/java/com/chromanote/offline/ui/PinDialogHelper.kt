package com.chromanote.offline.ui

import android.content.Context
import android.text.InputType
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.Toast
import com.chromanote.offline.R
import com.chromanote.offline.util.SecurityUtils
import com.google.android.material.dialog.MaterialAlertDialogBuilder

object PinDialogHelper {

    fun promptVerifyPin(
        context: Context,
        storedHash: String,
        onVerified: () -> Unit
    ) {
        val input = createPinInput(context)
        MaterialAlertDialogBuilder(context)
            .setTitle(R.string.enter_pin_title)
            .setView(wrapInput(context, input))
            .setPositiveButton(R.string.unlock) { _, _ ->
                val entered = input.text?.toString().orEmpty()
                if (SecurityUtils.verifyPin(entered, storedHash)) {
                    onVerified()
                } else {
                    Toast.makeText(context, R.string.incorrect_pin, Toast.LENGTH_SHORT).show()
                }
            }
            .setNegativeButton(R.string.cancel, null)
            .show()
    }

    fun promptSetPin(
        context: Context,
        onPinSet: (hash: String) -> Unit
    ) {
        val first = createPinInput(context, context.getString(R.string.new_pin_hint))
        val confirm = createPinInput(context, context.getString(R.string.confirm_pin_hint))
        val container = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(48, 24, 48, 8)
            addView(first)
            addView(confirm)
        }
        MaterialAlertDialogBuilder(context)
            .setTitle(R.string.set_master_pin)
            .setMessage(R.string.master_pin_desc)
            .setView(container)
            .setPositiveButton(R.string.save) { _, _ ->
                val p1 = first.text?.toString().orEmpty().trim()
                val p2 = confirm.text?.toString().orEmpty().trim()
                when {
                    p1.length < 4 -> Toast.makeText(context, R.string.pin_too_short, Toast.LENGTH_SHORT).show()
                    p1 != p2 -> Toast.makeText(context, R.string.pin_mismatch, Toast.LENGTH_SHORT).show()
                    else -> onPinSet(SecurityUtils.sha256(p1))
                }
            }
            .setNegativeButton(R.string.cancel, null)
            .show()
    }

    private fun createPinInput(context: Context, hintText: String? = null): EditText =
        EditText(context).apply {
            inputType = InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_VARIATION_PASSWORD
            hint = hintText ?: context.getString(R.string.pin_hint)
        }

    private fun wrapInput(context: Context, input: EditText): LinearLayout =
        LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(48, 24, 48, 8)
            addView(input)
        }
}
