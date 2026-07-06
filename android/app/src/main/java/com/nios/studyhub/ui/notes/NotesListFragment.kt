package com.nios.studyhub.ui.notes

import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.AdapterView
import android.widget.ArrayAdapter
import androidx.fragment.app.Fragment
import androidx.fragment.app.activityViewModels
import androidx.navigation.fragment.findNavController
import androidx.navigation.fragment.navArgs
import androidx.recyclerview.widget.DividerItemDecoration
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.nios.studyhub.api.models.Lesson
import com.nios.studyhub.api.models.Subject
import com.nios.studyhub.databinding.FragmentNotesListBinding
import com.nios.studyhub.databinding.ItemLessonBinding
import com.nios.studyhub.viewmodel.SharedViewModel
import com.nios.studyhub.viewmodel.UiState

class NotesListFragment : Fragment() {

    private var _b: FragmentNotesListBinding? = null
    private val b get() = _b!!
    private val vm: SharedViewModel by activityViewModels()
    private val args: NotesListFragmentArgs by navArgs()

    private var subjects: List<Subject> = emptyList()
    private var selectedSubjectIndex = 0

    override fun onCreateView(i: LayoutInflater, c: ViewGroup?, s: Bundle?) =
        FragmentNotesListBinding.inflate(i, c, false).also { _b = it }.root

    override fun onViewCreated(view: View, s: Bundle?) {
        super.onViewCreated(view, s)

        vm.subjects.observe(viewLifecycleOwner) { state ->
            if (state !is UiState.Success) return@observe
            subjects = state.data
            val names = subjects.map { it.name }
            val adapter = ArrayAdapter(requireContext(), android.R.layout.simple_spinner_item, names)
            adapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item)
            b.spinnerSubject.adapter = adapter

            // If arriving from Dashboard card tap, pre-select that subject
            if (args.subjectId != -1) {
                val idx = subjects.indexOfFirst { it.id == args.subjectId }
                if (idx >= 0) b.spinnerSubject.setSelection(idx)
            }

            b.spinnerSubject.onItemSelectedListener = object : AdapterView.OnItemSelectedListener {
                override fun onItemSelected(p: AdapterView<*>?, v: View?, pos: Int, id: Long) {
                    selectedSubjectIndex = pos
                    populateLessons(subjects[pos])
                }
                override fun onNothingSelected(p: AdapterView<*>?) {}
            }

            if (subjects.isNotEmpty()) populateLessons(subjects[selectedSubjectIndex])
        }
    }

    private fun populateLessons(subject: Subject) {
        val progress = vm.currentProgress()
        b.rvLessons.layoutManager = LinearLayoutManager(requireContext())
        b.rvLessons.addItemDecoration(DividerItemDecoration(requireContext(), DividerItemDecoration.VERTICAL))
        b.rvLessons.adapter = LessonAdapter(subject, progress?.completedLessons?.get(subject.key) ?: emptyList()) { lesson ->
            val action = NotesListFragmentDirections.actionNotesListToReader(
                subjectKey = subject.key,
                subjectName = subject.name,
                lessonId = lesson.id,
                lessonNumber = lesson.number,
                lessonName = lesson.name,
                noteFile = lesson.noteFile,
                hasQA = lesson.hasQA,
                hasMCQ = lesson.hasMCQ
            )
            findNavController().navigate(action)
        }
    }

    override fun onDestroyView() { super.onDestroyView(); _b = null }
}

// ── inline adapter (simple enough to keep here) ──────────────────────────────

private class LessonAdapter(
    private val subject: Subject,
    private val completed: List<Int>,
    private val onClick: (Lesson) -> Unit
) : RecyclerView.Adapter<LessonAdapter.VH>() {

    inner class VH(val b: ItemLessonBinding) : RecyclerView.ViewHolder(b.root)

    override fun onCreateViewHolder(p: ViewGroup, t: Int) =
        VH(ItemLessonBinding.inflate(LayoutInflater.from(p.context), p, false))

    override fun getItemCount() = subject.lessons.size

    override fun onBindViewHolder(h: VH, pos: Int) {
        val lesson = subject.lessons[pos]
        h.b.tvLessonNumber.text = "L${lesson.number}"
        h.b.tvLessonName.text   = lesson.name
        h.b.ivCheck.visibility  = if (lesson.number in completed) View.VISIBLE else View.INVISIBLE
        h.b.chipQA.visibility   = if (lesson.hasQA)  View.VISIBLE else View.GONE
        h.b.chipMCQ.visibility  = if (lesson.hasMCQ) View.VISIBLE else View.GONE
        h.itemView.setOnClickListener { onClick(lesson) }
    }
}
