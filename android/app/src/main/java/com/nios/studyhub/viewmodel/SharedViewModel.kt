package com.nios.studyhub.viewmodel

import androidx.lifecycle.MutableLiveData
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.nios.studyhub.api.ApiClient
import com.nios.studyhub.api.models.Progress
import com.nios.studyhub.api.models.Subject
import kotlinx.coroutines.launch

sealed class UiState<out T> {
    object Loading : UiState<Nothing>()
    data class Success<T>(val data: T) : UiState<T>()
    data class Error(val message: String) : UiState<Nothing>()
}

class SharedViewModel : ViewModel() {

    val subjects  = MutableLiveData<UiState<List<Subject>>>(UiState.Loading)
    val progress  = MutableLiveData<UiState<Progress>>(UiState.Loading)

    private var baseUrl: String = ""

    fun init(url: String) {
        if (url == baseUrl && subjects.value is UiState.Success) return
        baseUrl = url
        refresh()
    }

    fun refresh() {
        loadSubjects()
        loadProgress()
    }

    private fun loadSubjects() = viewModelScope.launch {
        subjects.value = UiState.Loading
        subjects.value = try {
            UiState.Success(ApiClient.get(baseUrl).getSubjects())
        } catch (e: Exception) {
            UiState.Error(e.message ?: "Failed to load subjects")
        }
    }

    private fun loadProgress() = viewModelScope.launch {
        progress.value = UiState.Loading
        progress.value = try {
            UiState.Success(ApiClient.get(baseUrl).getProgress())
        } catch (e: Exception) {
            UiState.Error(e.message ?: "Failed to load progress")
        }
    }

    fun saveProgress(updated: Progress) = viewModelScope.launch {
        try {
            ApiClient.get(baseUrl).saveProgress(updated)
            progress.value = UiState.Success(updated)
        } catch (_: Exception) {}
    }

    // ── helpers accessed by multiple fragments ─────────────────────────────

    fun currentProgress(): Progress? = (progress.value as? UiState.Success)?.data

    fun currentSubjects(): List<Subject> =
        (subjects.value as? UiState.Success)?.data ?: emptyList()

    fun isLessonComplete(subjectKey: String, lessonNumber: Int): Boolean =
        currentProgress()?.completedLessons?.get(subjectKey)?.contains(lessonNumber) == true

    fun toggleComplete(subjectKey: String, lessonNumber: Int) {
        val prog = currentProgress() ?: return
        val map = prog.completedLessons.toMutableMap()
        val list = (map[subjectKey] ?: emptyList()).toMutableList()
        if (lessonNumber in list) list.remove(lessonNumber) else list.add(lessonNumber)
        map[subjectKey] = list
        saveProgress(prog.copy(completedLessons = map))
    }

    fun addStudyMinutes(minutes: Int) {
        val prog = currentProgress() ?: return
        val goals = prog.dailyStudyGoals
        val today = com.nios.studyhub.util.ContentParser.todayString()
        val currentMinutes = if (goals.lastUpdated == today) goals.completedToday else 0
        saveProgress(
            prog.copy(
                dailyStudyGoals = goals.copy(
                    completedToday = currentMinutes + minutes,
                    lastUpdated    = today
                )
            )
        )
    }

    fun saveQuizScore(subjectKey: String, lessonNumber: Int, correct: Int, total: Int) {
        val prog = currentProgress() ?: return
        val scores = prog.quizScores.toMutableMap()
        val lessonScores = (scores[subjectKey] ?: emptyMap()).toMutableMap()
        val existing = lessonScores[lessonNumber.toString()]
        if (existing == null || correct > existing.correct) {
            lessonScores[lessonNumber.toString()] = com.nios.studyhub.api.models.QuizScore(
                correct = correct, total = total,
                date    = com.nios.studyhub.util.ContentParser.todayString()
            )
            scores[subjectKey] = lessonScores
            saveProgress(prog.copy(quizScores = scores))
        }
    }
}
