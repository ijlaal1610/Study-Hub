package com.nios.studyhub.ui.practice

import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import androidx.core.os.bundleOf
import androidx.fragment.app.Fragment
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.nios.studyhub.api.ApiClient
import com.nios.studyhub.api.models.QAPair
import com.nios.studyhub.databinding.FragmentQaBinding
import com.nios.studyhub.databinding.ItemQaQuestionBinding
import com.nios.studyhub.util.ContentParser
import com.nios.studyhub.util.Prefs
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class QAFragment : Fragment() {

    private var _b: FragmentQaBinding? = null
    private val b get() = _b!!

    override fun onCreateView(i: LayoutInflater, c: ViewGroup?, s: Bundle?) =
        FragmentQaBinding.inflate(i, c, false).also { _b = it }.root

    override fun onViewCreated(view: View, s: Bundle?) {
        super.onViewCreated(view, s)

        val subjectKey = arguments?.getString(ARG_SUBJECT_KEY) ?: return
        val noteFile   = arguments?.getString(ARG_NOTE_FILE)   ?: return
        val qaFile     = ContentParser.qaFilename(noteFile)
        val serverUrl  = Prefs(requireContext()).serverUrl      ?: return

        b.progressBar.visibility = View.VISIBLE
        b.rvQA.layoutManager = LinearLayoutManager(requireContext())

        CoroutineScope(Dispatchers.IO).launch {
            try {
                val raw  = ApiClient.get(serverUrl).getQA(subjectKey, qaFile).string()
                val pairs = ContentParser.parseQA(raw)
                withContext(Dispatchers.Main) {
                    if (_b == null) return@withContext
                    b.progressBar.visibility = View.GONE
                    if (pairs.isEmpty()) {
                        b.tvEmpty.visibility = View.VISIBLE
                    } else {
                        b.rvQA.adapter = QAAdapter(pairs)
                    }
                }
            } catch (e: Exception) {
                withContext(Dispatchers.Main) {
                    if (_b == null) return@withContext
                    b.progressBar.visibility = View.GONE
                    b.tvEmpty.text = "Failed to load Q&A: ${e.message}"
                    b.tvEmpty.visibility = View.VISIBLE
                }
            }
        }
    }

    override fun onDestroyView() { super.onDestroyView(); _b = null }

    companion object {
        private const val ARG_SUBJECT_KEY = "subjectKey"
        private const val ARG_NOTE_FILE   = "noteFile"

        fun newInstance(args: PracticeFragmentArgs) = QAFragment().apply {
            arguments = bundleOf(
                ARG_SUBJECT_KEY to args.subjectKey,
                ARG_NOTE_FILE   to args.noteFile
            )
        }
    }
}

// ── adapter ──────────────────────────────────────────────────────────────────

private class QAAdapter(private val items: List<QAPair>) :
    RecyclerView.Adapter<QAAdapter.VH>() {

    inner class VH(val b: ItemQaQuestionBinding) : RecyclerView.ViewHolder(b.root)

    override fun onCreateViewHolder(p: ViewGroup, t: Int) =
        VH(ItemQaQuestionBinding.inflate(LayoutInflater.from(p.context), p, false))

    override fun getItemCount() = items.size

    override fun onBindViewHolder(h: VH, pos: Int) {
        val pair = items[pos]
        h.b.tvQuestionNumber.text = "Q${pos + 1}"
        h.b.tvQuestion.text       = pair.question
        h.b.etDraft.setText("")
        h.b.layoutCompare.visibility = View.GONE
        h.b.etDraft.visibility       = View.VISIBLE
        h.b.btnReveal.visibility     = View.VISIBLE

        h.b.btnReveal.setOnClickListener {
            val draft = h.b.etDraft.text.toString().trim().ifBlank { "(left blank)" }
            h.b.tvYourDraft.text         = draft
            h.b.tvModelAnswer.text       = pair.answer
            h.b.etDraft.visibility       = View.GONE
            h.b.btnReveal.visibility     = View.GONE
            h.b.layoutCompare.visibility = View.VISIBLE
        }

        h.b.btnTryAgain.setOnClickListener {
            h.b.etDraft.setText("")
            h.b.layoutCompare.visibility = View.GONE
            h.b.etDraft.visibility       = View.VISIBLE
            h.b.btnReveal.visibility     = View.VISIBLE
        }
    }
}
