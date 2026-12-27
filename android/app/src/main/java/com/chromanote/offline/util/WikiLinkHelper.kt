package com.chromanote.offline.util

import android.text.SpannableStringBuilder
import android.text.Spanned
import android.text.TextPaint
import android.text.style.ClickableSpan
import android.text.style.URLSpan
import android.util.Patterns
import android.view.View
import java.util.regex.Pattern

object WikiLinkHelper {

    private val WIKI_LINK_PATTERN: Pattern = Pattern.compile("\\[\\[([^\\[\\]]+)]]")

    /**
     * Converts raw note text into a Spannable supporting both standard clickable URLs
     * and internal [[Note Title]] Wiki Links.
     */
    fun buildInteractiveText(
        raw: String,
        linkColor: Int,
        onWikiLinkClick: (String) -> Unit
    ): SpannableStringBuilder {
        val ssb = SpannableStringBuilder(raw)

        // Highlight standard URLs
        val urlMatcher = Patterns.WEB_URL.matcher(raw)
        while (urlMatcher.find()) {
            val start = urlMatcher.start()
            val end = urlMatcher.end()
            val url = urlMatcher.group() ?: continue
            val normalized = if (url.startsWith("http://") || url.startsWith("https://")) url else "https://$url"
            ssb.setSpan(URLSpan(normalized), start, end, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
        }

        // Highlight internal [[Wiki Links]]
        val wikiMatcher = WIKI_LINK_PATTERN.matcher(raw)
        while (wikiMatcher.find()) {
            val start = wikiMatcher.start()
            val end = wikiMatcher.end()
            val targetTitle = wikiMatcher.group(1)?.trim() ?: continue
            if (targetTitle.isEmpty()) continue
            ssb.setSpan(
                object : ClickableSpan() {
                    override fun onClick(widget: View) {
                        onWikiLinkClick(targetTitle)
                    }

                    override fun updateDrawState(ds: TextPaint) {
                        super.updateDrawState(ds)
                        ds.color = linkColor
                        ds.isUnderlineText = true
                        ds.isFakeBoldText = true
                    }
                },
                start,
                end,
                Spanned.SPAN_EXCLUSIVE_EXCLUSIVE
            )
        }

        return ssb
    }
}
