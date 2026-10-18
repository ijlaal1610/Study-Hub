package com.nios.studyhub.ui.notes

import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import androidx.core.content.ContextCompat
import androidx.fragment.app.Fragment
import androidx.fragment.app.activityViewModels
import androidx.navigation.fragment.findNavController
import androidx.navigation.fragment.navArgs
import com.nios.studyhub.R
import com.nios.studyhub.api.ApiClient
import com.nios.studyhub.databinding.FragmentNotesReaderBinding
import com.nios.studyhub.util.Prefs
import com.nios.studyhub.viewmodel.SharedViewModel
import io.noties.markwon.Markwon
import io.noties.markwon.ext.strikethrough.StrikethroughPlugin
import io.noties.markwon.ext.tables.TablePlugin
import io.noties.markwon.html.HtmlPlugin
import io.noties.markwon.linkify.LinkifyPlugin
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class NotesReaderFragment : Fragment() {

    private var _b: FragmentNotesReaderBinding? = null
    private val b get() = _b!!
    private val vm: SharedViewModel by activityViewModels()
    private val args: NotesReaderFragmentArgs by navArgs()

    override fun onCreateView(i: LayoutInflater, c: ViewGroup?, s: Bundle?) =
        FragmentNotesReaderBinding.inflate(i, c, false).also { _b = it }.root

    override fun onViewCreated(view: View, s: Bundle?) {
        super.onViewCreated(view, s)

        b.tvLessonTitle.text = "Lesson ${args.lessonNumber}: ${args.lessonName}"
        b.tvSubjectName.text = args.subjectName

        b.btnBack.setOnClickListener { findNavController().popBackStack() }

        updateCompleteButton()
        b.btnComplete.setOnClickListener {
            vm.toggleComplete(args.subjectKey, args.lessonNumber)
            updateCompleteButton()
        }

        // Show practice button only if lesson has QA or MCQ
        if (args.hasQA || args.hasMCQ) {
            b.btnPractice.visibility = View.VISIBLE
            b.btnPractice.setOnClickListener {
                val action = NotesReaderFragmentDirections.actionReaderToPractice(
                    subjectKey  = args.subjectKey,
                    subjectName = args.subjectName,
                    lessonId    = args.lessonId,
                    lessonNumber = args.lessonNumber,
                    lessonName  = args.lessonName,
                    noteFile    = args.noteFile,
                    hasQA       = args.hasQA,
                    hasMCQ      = args.hasMCQ
                )
                findNavController().navigate(action)
            }
        } else {
            b.btnPractice.visibility = View.GONE
        }

        loadNotes()
    }

    private fun updateCompleteButton() {
        val done = vm.isLessonComplete(args.subjectKey, args.lessonNumber)
        b.btnComplete.text = if (done) "✓ Completed" else "Mark complete"
        b.btnComplete.backgroundTintList = ContextCompat.getColorStateList(
            requireContext(),
            if (done) R.color.accent else R.color.surface
        )
        b.btnComplete.setTextColor(
            ContextCompat.getColor(requireContext(), if (done) R.color.surface else R.color.on_surface)
        )
    }

    private fun loadNotes() {
        b.progressBar.visibility = View.VISIBLE
        b.tvNotes.visibility     = View.GONE
        b.tvError.visibility     = View.GONE

        val markwon = Markwon.builder(requireContext())
            .usePlugin(StrikethroughPlugin.create())
            .usePlugin(TablePlugin.create(requireContext()))
            .usePlugin(LinkifyPlugin.create())
            .usePlugin(HtmlPlugin.create())
            .build()

        val serverUrl = Prefs(requireContext()).serverUrl ?: return

        viewLifecycleOwner.lifecycleScope.launch(Dispatchers.IO) {
            try {
                val body = ApiClient.get(serverUrl)
                    .getNotes(args.subjectKey, args.noteFile)
                    .string()

                withContext(Dispatchers.Main) {
                    if (_b == null) return@withContext
                    b.progressBar.visibility = View.GONE
                    b.tvNotes.visibility     = View.VISIBLE
                    markwon.setMarkdown(b.tvNotes, body)
                }
            } catch (e: Exception) {
                withContext(Dispatchers.Main) {
                    if (_b == null) return@withContext
                    b.progressBar.visibility = View.GONE
                    b.tvError.visibility     = View.VISIBLE
                    b.tvError.text           = "Could not load notes: ${e.message}"
                }
            }
        }
    }

    override fun onDestroyView() { super.onDestroyView(); _b = null }
}
