package com.nios.studyhub.util

import android.content.Context

class Prefs(context: Context) {

    private val prefs = context.getSharedPreferences("nios_prefs", Context.MODE_PRIVATE)

    var serverUrl: String
        get() = prefs.getString(KEY_SERVER_URL, "https://study.lumeza.in") ?: "https://study.lumeza.in"
        set(v) = prefs.edit().putString(KEY_SERVER_URL, v).apply()

    var lastStudyDate: String?
        get() = prefs.getString(KEY_LAST_STUDY_DATE, null)
        set(v) = prefs.edit().putString(KEY_LAST_STUDY_DATE, v).apply()

    companion object {
        const val KEY_SERVER_URL       = "server_url"
        const val KEY_LAST_STUDY_DATE  = "last_study_date"
    }
}
