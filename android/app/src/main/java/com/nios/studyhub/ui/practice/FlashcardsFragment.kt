package com.nios.studyhub.ui.practice

import android.animation.Animator
import android.animation.AnimatorListenerAdapter
import android.animation.ObjectAnimator
import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import androidx.core.os.bundleOf
import androidx.fragment.app.Fragment
import com.nios.studyhub.api.ApiClient
import com.nios.studyhub.api.models.Flashcard
import com.nios.studyhub.databinding.FragmentFlashcardsBinding
import com.nios.studyhub.util.ContentParser
import com.nios.studyhub.util.Prefs
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class FlashcardsFragment : Fragment() {

    private var _b: FragmentFlashcardsBinding? = null
    private val b get() = _b!!

    private var cards: List<Flashcard> = emptyList()
    private var currentIndex = 0
    private var isShowingBack = false

    override fun onCreateView(i: LayoutInflater, c: ViewGroup?, s: Bundle?) =
        FragmentFlashcardsBinding.inflate(i, c, false).also { _b = it }.root

    override fun onViewCreated(view: View, s: Bundle?) {
        super.onViewCreated(view, s)

        val subjectKey = arguments?.getString(ARG_SUBJECT_KEY) ?: return
        val noteFile   = arguments?.getString(ARG_NOTE_FILE)   ?: return
        val serverUrl  = Prefs(requireContext()).serverUrl      ?: return

        b.cardFront.setOnClickListener { flip() }
        b.cardBack.setOnClickListener  { flip() }
        b.btnPrev.setOnClickListener   { navigate(-1) }
        b.btnNext.setOnClickListener   { navigate(+1) }

        loadCards(serverUrl, subjectKey, noteFile)
    }

    private fun loadCards(serverUrl: String, subjectKey: String, noteFile: String) {
        b.progressBar.visibility = View.VISIBLE
        b.cardFront.visibility   = View.GONE
        b.layoutNav.visibility   = View.GONE

        CoroutineScope(Dispatchers.IO).launch {
            try {
                val markdown = ApiClient.get(serverUrl).getNotes(subjectKey, noteFile).string()
                val parsed   = ContentParser.parseFlashcards(markdown)
                withContext(Dispatchers.Main) {
                    if (_b == null) return@withContext
                    b.progressBar.visibility = View.GONE
                    cards = parsed
                    if (cards.isEmpty()) {
                        b.tvEmpty.visibility = View.VISIBLE
                    } else {
                        showCard(0)
                        b.layoutNav.visibility = View.VISIBLE
                    }
                }
            } catch (e: Exception) {
                withContext(Dispatchers.Main) {
                    if (_b == null) return@withContext
                    b.progressBar.visibility = View.GONE
                    b.tvEmpty.text = "Failed to load: ${e.message}"
                    b.tvEmpty.visibility = View.VISIBLE
                }
            }
        }
    }

    private fun showCard(index: Int) {
        currentIndex  = index
        isShowingBack = false
        val card = cards[index]

        b.tvFaceLabel.text = "TERM  ${index + 1} / ${cards.size}"
        b.tvFront.text     = card.term
        b.tvBack.text      = card.definition

        b.cardFront.rotationY = 0f
        b.cardBack.rotationY  = 180f
        b.cardFront.visibility = View.VISIBLE
        b.cardBack.visibility  = View.VISIBLE
        b.tvTapHint.text = "Tap card to flip"

        b.btnPrev.isEnabled = index > 0
        b.btnNext.isEnabled = index < cards.size - 1
        b.tvCounter.text    = "${index + 1} / ${cards.size}"
    }

    private fun flip() {
        val fromFront = !isShowingBack
        isShowingBack = !isShowingBack
        b.tvTapHint.text = if (isShowingBack) "Tap to see term" else "Tap card to flip"
        b.tvFaceLabel.text = if (isShowingBack) "DEFINITION" else "TERM  ${currentIndex + 1} / ${cards.size}"

        val outView = if (fromFront) b.cardFront else b.cardBack
        val inView  = if (fromFront) b.cardBack  else b.cardFront

        val outStart = if (fromFront) 0f else 180f
        val outEnd   = if (fromFront) 90f else 270f
        val inStart  = if (fromFront) -90f else 90f
        val inEnd    = if (fromFront) 0f else 180f

        outView.cameraDistance = 8000f * resources.displayMetrics.density
        inView.cameraDistance  = 8000f * resources.displayMetrics.density

        val flipOut = ObjectAnimator.ofFloat(outView, "rotationY", outStart, outEnd).apply {
            duration = 180
        }
        val flipIn = ObjectAnimator.ofFloat(inView, "rotationY", inStart, inEnd).apply {
            duration = 180
        }

        flipOut.addListener(object : AnimatorListenerAdapter() {
            override fun onAnimationEnd(a: Animator) {
                flipIn.start()
            }
        })
        flipOut.start()
    }

    private fun navigate(delta: Int) {
        val next = currentIndex + delta
        if (next in cards.indices) showCard(next)
    }

    override fun onDestroyView() { super.onDestroyView(); _b = null }

    companion object {
        private const val ARG_SUBJECT_KEY = "subjectKey"
        private const val ARG_NOTE_FILE   = "noteFile"

        fun newInstance(args: PracticeFragmentArgs) = FlashcardsFragment().apply {
            arguments = bundleOf(
                ARG_SUBJECT_KEY to args.subjectKey,
                ARG_NOTE_FILE   to args.noteFile
            )
        }
    }
}
