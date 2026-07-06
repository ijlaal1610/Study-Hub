package com.nios.studyhub.ui.practice

import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import androidx.fragment.app.Fragment
import androidx.navigation.fragment.navArgs
import androidx.viewpager2.adapter.FragmentStateAdapter
import com.google.android.material.tabs.TabLayoutMediator
import com.nios.studyhub.databinding.FragmentPracticeBinding

class PracticeFragment : Fragment() {

    private var _b: FragmentPracticeBinding? = null
    private val b get() = _b!!
    val args: PracticeFragmentArgs by navArgs()

    override fun onCreateView(i: LayoutInflater, c: ViewGroup?, s: Bundle?) =
        FragmentPracticeBinding.inflate(i, c, false).also { _b = it }.root

    override fun onViewCreated(view: View, s: Bundle?) {
        super.onViewCreated(view, s)

        b.tvPracticeTitle.text = "Lesson ${args.lessonNumber}: ${args.lessonName}"

        val tabs = buildList {
            add("Flashcards" to FlashcardsFragment.newInstance(args))
            if (args.hasMCQ) add("Quiz (MCQ)" to QuizFragment.newInstance(args))
            if (args.hasQA)  add("Q & A"      to QAFragment.newInstance(args))
        }

        b.viewPager.adapter = object : FragmentStateAdapter(this) {
            override fun getItemCount() = tabs.size
            override fun createFragment(pos: Int) = tabs[pos].second
        }
        b.viewPager.offscreenPageLimit = tabs.size

        TabLayoutMediator(b.tabLayout, b.viewPager) { tab, pos ->
            tab.text = tabs[pos].first
        }.attach()
    }

    override fun onDestroyView() { super.onDestroyView(); _b = null }
}
