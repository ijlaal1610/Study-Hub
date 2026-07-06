package com.nios.studyhub.ui.dashboard

import android.view.LayoutInflater
import android.view.ViewGroup
import androidx.recyclerview.widget.RecyclerView
import com.nios.studyhub.api.models.Progress
import com.nios.studyhub.api.models.Subject
import com.nios.studyhub.databinding.ItemSubjectCardBinding

class SubjectCardAdapter(
    private val onClick: (Subject) -> Unit
) : RecyclerView.Adapter<SubjectCardAdapter.VH>() {

    private var items: List<Subject> = emptyList()
    private var progress: Progress? = null

    fun submit(subjects: List<Subject>, prog: Progress?) {
        items = subjects
        progress = prog
        notifyDataSetChanged()
    }

    inner class VH(val b: ItemSubjectCardBinding) : RecyclerView.ViewHolder(b.root)

    override fun onCreateViewHolder(p: ViewGroup, t: Int) =
        VH(ItemSubjectCardBinding.inflate(LayoutInflater.from(p.context), p, false))

    override fun getItemCount() = items.size

    override fun onBindViewHolder(h: VH, pos: Int) {
        val subj      = items[pos]
        val completed = progress?.completedLessons?.get(subj.key)?.size ?: 0
        val total     = subj.lessons.size
        val pct       = if (total > 0) completed * 100 / total else 0

        h.b.tvSubjectName.text    = subj.name
        h.b.tvLessonCount.text    = "$completed / $total lessons"
        h.b.progressBar.progress  = pct
        h.b.tvPct.text            = "$pct%"
        h.itemView.setOnClickListener { onClick(subj) }
    }
}
