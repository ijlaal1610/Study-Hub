package com.nios.studyhub.util

import com.nios.studyhub.api.models.*

object ContentParser {

    // ── filename derivation ─────────────────────────────────────────────────

    fun qaFilename(noteFile: String)  = noteFile.replace(Regex("Notes\\.md$", RegexOption.IGNORE_CASE), "QA.md")
    fun mcqFilename(noteFile: String) = noteFile.replace(Regex("Notes\\.md$", RegexOption.IGNORE_CASE), "MCQ.md")

    // ── Flashcards ──────────────────────────────────────────────────────────
    // Scans for **bold terms** in the notes markdown.
    // If followed by : or — and text on the same line, that becomes the definition.

    fun parseFlashcards(markdown: String): List<Flashcard> {
        val pattern = Regex("""\*\*([^*\n]{2,60})\*\*(?:\s*[:\u2014\-]\s*([^\n]{0,260}))?""")
        val seen = mutableSetOf<String>()
        return pattern.findAll(markdown).mapNotNull { m ->
            val term = m.groupValues[1].trim()
            if (term.isBlank() || term.lowercase() in seen) return@mapNotNull null
            seen += term.lowercase()
            val def = m.groupValues[2].trim()
                .ifBlank { "Recall from your notes — no inline definition found." }
            Flashcard(term, def)
        }.toList()
    }

    // ── Q&A ─────────────────────────────────────────────────────────────────
    // Format:
    //   ## Q1. Question text?
    //   **Answer:** Full answer on one or more lines.

    fun parseQA(markdown: String): List<QAPair> {
        return markdown.split(Regex("\n(?=##\\s)"))
            .mapNotNull { block ->
                val qMatch = Regex("""^##\s*Q?\d*\.?\s*(.+)""").find(block)
                    ?: return@mapNotNull null
                val question = qMatch.groupValues[1].trim()
                val aMatch = Regex("""\*\*Answer:?\*\*\s*([\s\S]+)""", RegexOption.IGNORE_CASE)
                    .find(block) ?: return@mapNotNull null
                val answer = aMatch.groupValues[1].trim().replace(Regex("\n+"), " ")
                QAPair(question, answer)
            }
    }

    // ── MCQ ─────────────────────────────────────────────────────────────────
    // Format:
    //   ## Q1. Question?
    //   A) option
    //   B) option
    //   C) option
    //   D) option
    //   **Answer:** C
    //   **Explanation:** optional

    fun parseMCQ(markdown: String): List<MCQQuestion> {
        return markdown.split(Regex("\n(?=##\\s)"))
            .mapNotNull { block ->
                val qMatch = Regex("""^##\s*Q?\d*\.?\s*(.+)""").find(block)
                    ?: return@mapNotNull null
                val question = qMatch.groupValues[1].trim()

                val options = Regex("""^([A-D])\)\s*(.+)$""", RegexOption.MULTILINE)
                    .findAll(block)
                    .map { MCQOption(it.groupValues[1], it.groupValues[2].trim()) }
                    .toList()
                if (options.isEmpty()) return@mapNotNull null

                val answerMatch = Regex("""\*\*Answer:?\*\*\s*([A-D])""", RegexOption.IGNORE_CASE)
                    .find(block) ?: return@mapNotNull null
                val answerLetter = answerMatch.groupValues[1].uppercase()

                val explanation = Regex(
                    """\*\*Explanation:?\*\*\s*([\s\S]+?)(?=\n##|\s*$)""",
                    RegexOption.IGNORE_CASE
                ).find(block)?.groupValues?.get(1)?.trim()?.replace(Regex("\n+"), " ") ?: ""

                MCQQuestion(question, options, answerLetter, explanation)
            }
    }

    // ── Today's date string ──────────────────────────────────────────────────

    fun todayString(): String {
        val cal = java.util.Calendar.getInstance()
        return "%04d-%02d-%02d".format(
            cal.get(java.util.Calendar.YEAR),
            cal.get(java.util.Calendar.MONTH) + 1,
            cal.get(java.util.Calendar.DAY_OF_MONTH)
        )
    }
}
