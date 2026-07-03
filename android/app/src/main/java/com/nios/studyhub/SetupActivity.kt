package com.nios.studyhub

import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.view.View
import android.view.inputmethod.EditorInfo
import androidx.appcompat.app.AppCompatActivity
import com.nios.studyhub.databinding.ActivitySetupBinding

class SetupActivity : AppCompatActivity() {

    private lateinit var b: ActivitySetupBinding

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        b = ActivitySetupBinding.inflate(layoutInflater)
        setContentView(b.root)

        // Pre-fill if a URL was saved previously
        val saved = prefs().getString(MainActivity.PREF_SERVER_URL, "") ?: ""
        if (saved.isNotEmpty()) b.etServerUrl.setText(saved)

        b.btnConnect.setOnClickListener { attemptConnect() }

        // Let the keyboard's "Done" / "Go" action also trigger connect
        b.etServerUrl.setOnEditorActionListener { _, actionId, _ ->
            if (actionId == EditorInfo.IME_ACTION_GO || actionId == EditorInfo.IME_ACTION_DONE) {
                attemptConnect(); true
            } else false
        }
    }

    private fun attemptConnect() {
        val raw = b.etServerUrl.text.toString().trim()

        // Basic validation
        if (raw.isEmpty()) {
            showError("Enter your server URL.")
            return
        }
        val url = if (!raw.startsWith("http")) "http://$raw" else raw
        if (!url.startsWith("http://") && !url.startsWith("https://")) {
            showError("URL must start with http:// or https://")
            return
        }

        b.tvError.visibility = View.GONE
        prefs().edit().putString(MainActivity.PREF_SERVER_URL, url).apply()
        startActivity(Intent(this, MainActivity::class.java))
        finish()
    }

    private fun showError(msg: String) {
        b.tvError.text = msg
        b.tvError.visibility = View.VISIBLE
    }

    private fun prefs() = getSharedPreferences(MainActivity.PREFS_NAME, Context.MODE_PRIVATE)
}
