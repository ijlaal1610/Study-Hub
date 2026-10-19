package com.nios.studyhub

import android.content.Intent
import android.os.Bundle
import android.view.View
import android.view.inputmethod.EditorInfo
import androidx.appcompat.app.AppCompatActivity
import com.nios.studyhub.databinding.ActivitySetupBinding
import com.nios.studyhub.util.Prefs

class SetupActivity : AppCompatActivity() {

    private lateinit var b: ActivitySetupBinding

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        b = ActivitySetupBinding.inflate(layoutInflater)
        setContentView(b.root)

        val prefs = Prefs(this)
        prefs.serverUrl?.let { b.etServerUrl.setText(it) }

        b.btnConnect.setOnClickListener { attempt(prefs) }
        b.etServerUrl.setOnEditorActionListener { _, id, _ ->
            if (id == EditorInfo.IME_ACTION_GO) { attempt(prefs); true } else false
        }
    }

    private fun attempt(prefs: Prefs) {
        val raw = b.etServerUrl.text.toString().trim()
        if (raw.isEmpty()) { showError("Enter your server URL."); return }
        val clean = raw.removeSuffix("/")
        val url = when {
            clean.startsWith("https://", ignoreCase = true) -> clean
            clean.startsWith("http://", ignoreCase = true) -> clean
            clean.contains("lumeza.in", ignoreCase = true) -> "https://$clean"
            else -> "https://$clean"
        }
        prefs.serverUrl = url
        startActivity(Intent(this, MainActivity::class.java))
        finish()
    }

    private fun showError(msg: String) {
        b.tvError.text = msg
        b.tvError.visibility = View.VISIBLE
    }
}
