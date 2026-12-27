package com.chromanote.offline.ui

import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.util.AttributeSet
import androidx.appcompat.widget.AppCompatEditText

/**
 * Custom EditText drawing ruled notebook lines aligned cleanly to each text baseline.
 */
class LinedEditText @JvmOverloads constructor(
    context: Context,
    attrs: AttributeSet? = null,
    defStyleAttr: Int = androidx.appcompat.R.attr.editTextStyle
) : AppCompatEditText(context, attrs, defStyleAttr) {

    private val linePaint = Paint().apply {
        style = Paint.Style.STROKE
        strokeWidth = 1.5f
        color = 0x26000000
    }

    fun setLineColor(color: Int) {
        linePaint.color = color
        invalidate()
    }

    override fun onDraw(canvas: Canvas) {
        val lh = lineHeight.coerceAtLeast(1)
        val count = maxOf(lineCount, (height - paddingTop - paddingBottom) / lh)
        val startX = paddingLeft.toFloat()
        val endX = (width - paddingRight).toFloat()

        val firstBaseline = getLineBounds(0, null).toFloat()
        for (i in 0 until count + 2) {
            val y = firstBaseline + (i * lh) + (lineSpacingExtra * 0.25f) + 6f
            canvas.drawLine(startX, y, endX, y, linePaint)
        }
        super.onDraw(canvas)
    }
}
