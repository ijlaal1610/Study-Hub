package com.nios.studyhub.ui.practice

import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import androidx.core.content.ContextCompat
import androidx.core.os.bundleOf
import androidx.fragment.app.Fragment
import androidx.fragment.app.activityViewModels
import com.nios.studyhub.R
import com.nios.studyhub.api.ApiClient
import com.nios.studyhub.api.models.MCQQuestion
import com.nios.studyhub.databinding.FragmentQuizBinding
import com.nios.studyhub.databinding.ItemQuizOptionBinding
import com.nios.studyhub.util.ContentParser
import com.nios.studyhub.util.Prefs
import com.nios.studyhub.viewmodel.SharedViewModel
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class QuizFragment : Fragment() {

    private var _b: FragmentQuizBinding? = null
    private val b get() = _b!!
    private val vm: SharedViewModel by activityViewModels()

    private var questions: List<MCQQuestion> = emptyList()
    private var currentIndex = 0
    private var score = 0
    private val reviewItems = mutableListOf<Triple<String, String, Boolean>>() // question, picked, isRight

    private var subjectKey   = ""
    private var lessonNumber = 0

    override fun onCreateView(i: LayoutInflater, c: ViewGroup?, s: Bundle?) =
        FragmentQuizBinding.inflate(i, c, false).also { _b = it }.root

    override fun onViewCreated(view: View, s: Bundle?) {
        super.onViewCreated(view, s)

        subjectKey   = arguments?.getString(ARG_SUBJECT_KEY) ?: return
        lessonNumber = arguments?.getInt(ARG_LESSON_NUMBER) ?: return
        val noteFile = arguments?.getString(ARG_NOTE_FILE)   ?: return
        val mcqFile  = ContentParser.mcqFilename(noteFile)
        val serverUrl = Prefs(requireContext()).serverUrl ?: return

        b.btnStartQuiz.setOnClickListener { loadAndStart(serverUrl, subjectKey, mcqFile) }
        b.btnRetake.setOnClickListener    { startQuiz() }

        // Show best score if available
        val best = vm.currentProgress()?.quizScores?.get(subjectKey)?.get(lessonNumber.toString())
        if (best != null) {
            b.tvBestScore.text = "Best: ${best.correct}/${best.total}"
            b.tvBestScore.visibility = View.VISIBLE
        }
    }

    private fun loadAndStart(serverUrl: String, subjectKey: String, mcqFile: String) {
        b.layoutIntro.visibility = View.GONE
        b.progressBar.visibility = View.VISIBLE

        CoroutineScope(Dispatchers.IO).launch {
            try {
                val raw = ApiClient.get(serverUrl).getMCQ(subjectKey, mcqFile).string()
                val parsed = ContentParser.parseMCQ(raw)
                withContext(Dispatchers.Main) {
                    if (_b == null) return@withContext
                    b.progressBar.visibility = View.GONE
                    questions = parsed
                    if (questions.isEmpty()) {
                        b.layoutIntro.visibility = View.VISIBLE
                        b.tvIntroSub.text = "No MCQ questions found in this lesson."
                    } else {
                        startQuiz()
                    }
                }
            } catch (e: Exception) {
                withContext(Dispatchers.Main) {
                    if (_b == null) return@withContext
                    b.progressBar.visibility = View.GONE
                    b.layoutIntro.visibility = View.VISIBLE
                    b.tvIntroSub.text = "Failed to load quiz: ${e.message}"
                }
            }
        }
    }

    private fun startQuiz() {
        currentIndex = 0
        score = 0
        reviewItems.clear()
        b.layoutResults.visibility = View.GONE
        b.layoutQuestion.visibility = View.VISIBLE
        showQuestion()
    }

    private fun showQuestion() {
        val q     = questions[currentIndex]
        val total = questions.size

        b.tvProgress.text = "Question ${currentIndex + 1} of $total  ·  Score: $score"
        b.progressQuiz.max      = total
        b.progressQuiz.progress = currentIndex

        b.tvQuestion.text = q.question
        b.tvExplanation.visibility = View.GONE
        b.btnNext.visibility       = View.GONE

        b.optionsContainer.removeAllViews()
        q.options.forEach { option ->
            val ob = ItemQuizOptionBinding.inflate(layoutInflater, b.optionsContainer, false)
            ob.tvLetter.text = option.letter
            ob.tvText.text   = option.text
            ob.root.setOnClickListener { handleAnswer(option.letter, q) }
            b.optionsContainer.addView(ob.root)
        }
    }

    private fun handleAnswer(picked: String, q: MCQQuestion) {
        val correct = picked == q.answerLetter
        if (correct) score++
        reviewItems += Triple(q.question, picked, correct)

        // Colour the options
        for (i in 0 until b.optionsContainer.childCount) {
            val child  = b.optionsContainer.getChildAt(i)
            val ob     = ItemQuizOptionBinding.bind(child)
            val letter = q.options[i].letter
            ob.root.isEnabled = false
            when {
                letter == q.answerLetter ->
                    ob.root.setCardBackgroundColor(ContextCompat.getColor(requireContext(), R.color.correct_bg))
                letter == picked && !correct ->
                    ob.root.setCardBackgroundColor(ContextCompat.getColor(requireContext(), R.color.wrong_bg))
            }
        }

        if (q.explanation.isNotBlank()) {
            b.tvExplanation.text       = q.explanation
            b.tvExplanation.visibility = View.VISIBLE
        }

        b.btnNext.visibility = View.VISIBLE
        b.btnNext.text = if (currentIndex + 1 < questions.size) "Next →" else "See Results"
        b.btnNext.setOnClickListener {
            if (currentIndex + 1 < questions.size) { currentIndex++; showQuestion() }
            else showResults()
        }
    }

    private fun showResults() {
        b.layoutQuestion.visibility = View.GONE
        b.layoutResults.visibility  = View.VISIBLE

        val total = questions.size
        val pct   = if (total > 0) score * 100 / total else 0
        b.tvScoreHeadline.text = "$score / $total  ($pct%)"

        val emoji = when {
            pct >= 80 -> "🎉 Excellent!"
            pct >= 60 -> "👍 Good job!"
            pct >= 40 -> "📖 Keep revising"
            else      -> "💪 Try again"
        }
        b.tvScoreEmoji.text = emoji

        b.reviewContainer.removeAllViews()
        reviewItems.forEachIndexed { i, (question, picked, right) ->
            val tv = android.widget.TextView(requireContext()).apply {
                val icon   = if (right) "✓" else "✗"
                val colour = if (right) R.color.accent else R.color.danger
                text       = "$icon  Q${i + 1}. $question\n    Your answer: $picked"
                setTextColor(ContextCompat.getColor(requireContext(), colour))
                textSize = 13f
                setPadding(0, 8, 0, 8)
            }
            b.reviewContainer.addView(tv)
        }

        vm.saveQuizScore(subjectKey, lessonNumber, score, total)
    }

    override fun onDestroyView() { super.onDestroyView(); _b = null }

    companion object {
        private const val ARG_SUBJECT_KEY   = "subjectKey"
        private const val ARG_LESSON_NUMBER = "lessonNumber"
        private const val ARG_NOTE_FILE     = "noteFile"

        fun newInstance(args: PracticeFragmentArgs) = QuizFragment().apply {
            arguments = bundleOf(
                ARG_SUBJECT_KEY   to args.subjectKey,
                ARG_LESSON_NUMBER to args.lessonNumber,
                ARG_NOTE_FILE     to args.noteFile
            )
        }
    }
}
