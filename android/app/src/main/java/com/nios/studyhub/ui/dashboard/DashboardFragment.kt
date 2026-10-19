package com.nios.studyhub.ui.dashboard

import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import androidx.fragment.app.Fragment
import androidx.fragment.app.activityViewModels
import androidx.navigation.fragment.findNavController
import androidx.recyclerview.widget.GridLayoutManager
import com.nios.studyhub.R
import com.nios.studyhub.api.models.Progress
import com.nios.studyhub.api.models.Subject
import com.nios.studyhub.databinding.FragmentDashboardBinding
import com.nios.studyhub.util.ContentParser
import com.nios.studyhub.viewmodel.SharedViewModel
import com.nios.studyhub.viewmodel.UiState
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.concurrent.TimeUnit
import kotlin.math.min

class DashboardFragment : Fragment() {

    private var _b: FragmentDashboardBinding? = null
    private val b get() = _b!!
    private val vm: SharedViewModel by activityViewModels()
    private lateinit var subjectAdapter: SubjectCardAdapter

    override fun onCreateView(i: LayoutInflater, c: ViewGroup?, s: Bundle?) =
        FragmentDashboardBinding.inflate(i, c, false).also { _b = it }.root

    override fun onViewCreated(view: View, s: Bundle?) {
        super.onViewCreated(view, s)

        subjectAdapter = SubjectCardAdapter { subject ->
            // Navigate to notes list pre-filtered for this subject
            val action = DashboardFragmentDirections.actionDashboardToNotesList(subject.id)
            findNavController().navigate(action)
        }
        b.rvSubjects.layoutManager = GridLayoutManager(requireContext(), 2)
        b.rvSubjects.adapter = subjectAdapter

        b.btnAdd5.setOnClickListener  { vm.addStudyMinutes(5) }
        b.btnAdd15.setOnClickListener { vm.addStudyMinutes(15) }

        b.tvError.setOnClickListener {
            startActivity(android.content.Intent(requireContext(), com.nios.studyhub.SetupActivity::class.java))
        }

        vm.subjects.observe(viewLifecycleOwner) { state ->
            when (state) {
                is UiState.Loading -> b.progressSubjects.visibility = View.VISIBLE
                is UiState.Error   -> {
                    b.progressSubjects.visibility = View.GONE
                    b.tvError.text = "${state.message}\n\n👉 Tap here to change or re-enter server URL"
                    b.tvError.visibility = View.VISIBLE
                }
                is UiState.Success -> {
                    b.progressSubjects.visibility = View.GONE
                    b.tvError.visibility = View.GONE
                    renderSubjects(state.data)
                }
            }
        }

        vm.progress.observe(viewLifecycleOwner) { state ->
            if (state is UiState.Success) renderProgress(state.data)
        }
    }

    private fun renderSubjects(subjects: List<Subject>) {
        val prog = vm.currentProgress()
        subjectAdapter.submit(subjects, prog)

        val total     = subjects.sumOf { it.lessons.size }
        val completed = subjects.sumOf {
            prog?.completedLessons?.get(it.key)?.size ?: 0
        }
        val pct = if (total > 0) (completed * 100 / total) else 0
        b.overallProgress.progress = pct
        b.tvOverallPct.text = "$pct%"
        b.tvOverallSub.text = "$completed of $total lessons completed"
    }

    private fun renderProgress(prog: Progress) {
        // Exam countdown
        val examDate = prog.examCommencementDate
        if (examDate != null) {
            try {
                val sdf   = SimpleDateFormat("yyyy-MM-dd", Locale.US)
                val exam  = sdf.parse(examDate)!!
                val diff  = exam.time - Date().time
                val days  = TimeUnit.MILLISECONDS.toDays(diff)
                b.tvExamDays.text  = if (days >= 0) days.toString() else "Past"
                b.tvExamLabel.text = if (days >= 0) "days to exam" else "exam date passed"
            } catch (_: Exception) {
                b.tvExamDays.text = "--"
            }
        } else {
            b.tvExamDays.text  = "--"
            b.tvExamLabel.text = "set exam date in web app"
        }

        // Daily goal
        val goals  = prog.dailyStudyGoals
        val today  = ContentParser.todayString()
        val done   = if (goals.lastUpdated == today) goals.completedToday else 0
        val target = goals.targetMinutes.coerceAtLeast(1)
        val pct    = min(100, done * 100 / target)

        b.tvGoalMinutes.text = "$done / $target min"
        b.goalProgress.progress = pct

        // Update subject cards with fresh progress
        val subjects = vm.currentSubjects()
        if (subjects.isNotEmpty()) subjectAdapter.submit(subjects, prog)
    }

    override fun onDestroyView() { super.onDestroyView(); _b = null }
}
