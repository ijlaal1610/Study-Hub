package com.nios.studyhub.ui.search

import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import androidx.core.widget.doAfterTextChanged
import androidx.fragment.app.Fragment
import androidx.navigation.fragment.findNavController
import androidx.recyclerview.widget.DividerItemDecoration
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.nios.studyhub.api.ApiClient
import com.nios.studyhub.api.models.SearchResult
import com.nios.studyhub.databinding.FragmentSearchBinding
import com.nios.studyhub.databinding.ItemSearchResultBinding
import com.nios.studyhub.util.Prefs
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class SearchFragment : Fragment() {

    private var _b: FragmentSearchBinding? = null
    private val b get() = _b!!
    private val handler = Handler(Looper.getMainLooper())
    private var searchRunnable: Runnable? = null

    override fun onCreateView(i: LayoutInflater, c: ViewGroup?, s: Bundle?) =
        FragmentSearchBinding.inflate(i, c, false).also { _b = it }.root

    override fun onViewCreated(view: View, s: Bundle?) {
        super.onViewCreated(view, s)

        b.rvResults.layoutManager = LinearLayoutManager(requireContext())
        b.rvResults.addItemDecoration(
            DividerItemDecoration(requireContext(), DividerItemDecoration.VERTICAL)
        )

        b.etSearch.doAfterTextChanged { text ->
            val q = text.toString().trim()
            searchRunnable?.let { handler.removeCallbacks(it) }
            if (q.length < 2) {
                b.tvStatus.text = ""
                b.rvResults.adapter = null
                return@doAfterTextChanged
            }
            val runnable = Runnable { doSearch(q) }
            searchRunnable = runnable
            handler.postDelayed(runnable, 320)
        }
    }

    private fun doSearch(query: String) {
        val serverUrl = Prefs(requireContext()).serverUrl ?: return
        b.tvStatus.text = "Searching…"

        CoroutineScope(Dispatchers.IO).launch {
            try {
                val resp = ApiClient.get(serverUrl).search(query)
                withContext(Dispatchers.Main) {
                    if (_b == null) return@withContext
                    val results = resp.results
                    b.tvStatus.text = "${results.size} result${if (results.size == 1) "" else "s"} for \"$query\""
                    b.rvResults.adapter = SearchResultAdapter(results) { result ->
                        // Navigate to notes reader for this lesson
                        // We need to find the lesson in the subjects list
                        // For now, navigate to notes tab (user can pick the lesson)
                        // TODO: navigate directly once we have full lesson data from search
                    }
                }
            } catch (e: Exception) {
                withContext(Dispatchers.Main) {
                    if (_b == null) return@withContext
                    b.tvStatus.text = "Search failed: ${e.message}"
                }
            }
        }
    }

    override fun onDestroyView() {
        searchRunnable?.let { handler.removeCallbacks(it) }
        super.onDestroyView()
        _b = null
    }
}

// ── adapter ──────────────────────────────────────────────────────────────────

private class SearchResultAdapter(
    private val items: List<SearchResult>,
    private val onClick: (SearchResult) -> Unit
) : RecyclerView.Adapter<SearchResultAdapter.VH>() {

    inner class VH(val b: ItemSearchResultBinding) : RecyclerView.ViewHolder(b.root)

    override fun onCreateViewHolder(p: ViewGroup, t: Int) =
        VH(ItemSearchResultBinding.inflate(LayoutInflater.from(p.context), p, false))

    override fun getItemCount() = items.size

    override fun onBindViewHolder(h: VH, pos: Int) {
        val r = items[pos]
        h.b.tvMeta.text    = "${r.subjectName}  ·  Lesson ${r.lessonNum}: ${r.lessonName}  ·  line ${r.line}"
        h.b.tvPreview.text = r.preview
        h.itemView.setOnClickListener { onClick(r) }
    }
}
