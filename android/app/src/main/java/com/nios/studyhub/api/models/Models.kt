package com.nios.studyhub.api.models

import com.google.gson.annotations.SerializedName

data class Subject(
    val id: Int,
    val name: String,
    val key: String,
    val lessons: List<Lesson> = emptyList()
)

data class Lesson(
    val id: Int,
    val number: Int,
    val name: String,
    val noteFile: String,
    val hasQA: Boolean,
    val hasMCQ: Boolean
)

data class Progress(
    val completedLessons: Map<String, List<Int>> = emptyMap(),
    val examCommencementDate: String? = null,
    val dailyStudyGoals: DailyStudyGoals = DailyStudyGoals(),
    val annotations: Map<String, Any> = emptyMap(),
    val quizScores: Map<String, Map<String, QuizScore>> = emptyMap()
)

data class DailyStudyGoals(
    val targetMinutes: Int = 60,
    val completedToday: Int = 0,
    val lastUpdated: String? = null
)

data class QuizScore(
    val correct: Int,
    val total: Int,
    val date: String
)

data class SearchResult(
    val subjectKey: String,
    val subjectName: String,
    val lessonNum: Int,
    val lessonName: String,
    val filename: String,
    val line: Int,
    val preview: String
)

data class SearchResponse(
    val query: String,
    val results: List<SearchResult>
)

// ---- parsed content types (not from API, built locally) ----

data class Flashcard(val term: String, val definition: String)

data class QAPair(val question: String, val answer: String)

data class MCQOption(val letter: String, val text: String)

data class MCQQuestion(
    val question: String,
    val options: List<MCQOption>,
    val answerLetter: String,
    val explanation: String
)
