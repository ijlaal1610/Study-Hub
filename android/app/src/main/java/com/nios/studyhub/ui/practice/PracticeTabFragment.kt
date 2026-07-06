package com.nios.studyhub.ui.practice

import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.AdapterView
import android.widget.ArrayAdapter
import androidx.fragment.app.Fragment
import androidx.fragment.app.activityViewModels
import androidx.navigation.fragment.findNavController
import com.nios.studyhub.api.models.Lesson
import com.nios.studyhub.api.models.Subject
import com.nios.studyhub.databinding.FragmentPracticeTabBinding
import com.nios.studyhub.viewmodel.SharedViewModel
import com.nios.studyhub.viewmodel.UiState

class PracticeTabFragment : Fragment() {

    private var _b: FragmentPracticeTabBinding? = null
    private val b get() = _b!!
    private val vm: SharedViewModel by activityViewModels()

    private var subjects: List<Subject> = emptyList()
    private var selectedSubject: Subject? = null
    private var selectedLesson: Lesson? = null

    override fun onCreateView(i: LayoutInflater, c: ViewGroup?, s: Bundle?) =
        FragmentPracticeTabBinding.inflate(i, c, false).also { _b = it }.root

    override fun onViewCreated(view: View, s: Bundle?) {
        super.onViewCreated(view, s)

        b.btnOpen.isEnabled = false
        b.btnOpen.setOnClickListener { openPractice() }

        vm.subjects.observe(viewLifecycleOwner) { state ->
            if (state !is UiState.Success) return@observe
            subjects = state.data
            setupSubjectSpinner()
        }
    }

    private fun setupSubjectSpinner() {
        val names = subjects.map { it.name }
        b.spinnerSubject.adapter = ArrayAdapter(
            requireContext(),
            android.R.layout.simple_spinner_item, names
        ).also { it.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item) }

        b.spinnerSubject.onItemSelectedListener = object : AdapterView.OnItemSelectedListener {
            override fun onItemSelected(p: AdapterView<*>?, v: View?, pos: Int, id: Long) {
                selectedSubject = subjects[pos]
                selectedLesson = null
                b.btnOpen.isEnabled = false
                setupLessonSpinner(subjects[pos])
            }
            override fun onNothingSelected(p: AdapterView<*>?) {}
        }
        if (subjects.isNotEmpty()) {
            selectedSubject = subjects[0]
            setupLessonSpinner(subjects[0])
        }
    }

    private fun setupLessonSpinner(subject: Subject) {
        val names = subject.lessons.map { "L${it.number}: ${it.name}" }
        b.spinnerLesson.adapter = ArrayAdapter(
            requireContext(),
            android.R.layout.simple_spinner_item, names
        ).also { it.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item) }

        b.spinnerLesson.onItemSelectedListener = object : AdapterView.OnItemSelectedListener {
            override fun onItemSelected(p: AdapterView<*>?, v: View?, pos: Int, id: Long) {
                selectedLesson = subject.lessons[pos]
                updateChips(subject.lessons[pos])
                b.btnOpen.isEnabled = true
            }
            override fun onNothingSelected(p: AdapterView<*>?) {}
        }
        if (subject.lessons.isNotEmpty()) {
            selectedLesson = subject.lessons[0]
            updateChips(subject.lessons[0])
            b.btnOpen.isEnabled = true
        }
    }

    private fun updateChips(lesson: Lesson) {
        b.chipFlashcards.visibility = View.VISIBLE
        b.chipQuiz.visibility = if (lesson.hasMCQ) View.VISIBLE else View.GONE
        b.chipQA.visibility   = if (lesson.hasQA)  View.VISIBLE else View.GONE
    }

    private fun openPractice() {
        val subj   = selectedSubject ?: return
        val lesson = selectedLesson  ?: return
        val action = PracticeTabFragmentDirections.actionPracticeTabToPractice(
            subjectKey   = subj.key,
            subjectName  = subj.name,
            lessonId     = lesson.id,
            lessonNumber = lesson.number,
            lessonName   = lesson.name,
            noteFile     = lesson.noteFile,
            hasQA        = lesson.hasQA,
            hasMCQ       = lesson.hasMCQ
        )
        findNavController().navigate(action)
    }

    override fun onDestroyView() { super.onDestroyView(); _b = null }
}
