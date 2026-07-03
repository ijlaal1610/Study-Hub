package com.nios.studyhub

import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.Bundle
import android.view.KeyEvent
import android.view.View
import android.webkit.*
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import com.nios.studyhub.databinding.ActivityMainBinding

class MainActivity : AppCompatActivity() {

    private lateinit var b: ActivityMainBinding
    private var fileChooserCallback: ValueCallback<Array<Uri>>? = null

    // File picker for PDF uploads — launched when WebView opens a <input type="file">
    private val filePicker = registerForActivityResult(
        ActivityResultContracts.OpenDocument()
    ) { uri ->
        fileChooserCallback?.onReceiveValue(
            if (uri != null) arrayOf(uri) else emptyArray()
        )
        fileChooserCallback = null
    }

    // ------------------------------------------------------------------ lifecycle

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val prefs = prefs()
        val serverUrl = prefs.getString(PREF_SERVER_URL, null)

        if (serverUrl == null) {
            startActivity(Intent(this, SetupActivity::class.java))
            finish()
            return
        }

        b = ActivityMainBinding.inflate(layoutInflater)
        setContentView(b.root)

        configureWebView()
        setupSwipeRefresh()
        setupButtons(serverUrl)

        if (savedInstanceState != null) {
            b.webView.restoreState(savedInstanceState)
        } else {
            b.webView.loadUrl(serverUrl)
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        b.webView.saveState(outState)
    }

    // Back button: navigate inside WebView before closing the activity
    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (b.webView.canGoBack()) b.webView.goBack()
        else super.onBackPressed()
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
        if (keyCode == KeyEvent.KEYCODE_BACK && b.webView.canGoBack()) {
            b.webView.goBack()
            return true
        }
        return super.onKeyDown(keyCode, event)
    }

    // ------------------------------------------------------------------ WebView

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureWebView() {
        b.webView.settings.apply {
            javaScriptEnabled       = true
            domStorageEnabled       = true
            allowFileAccess         = true
            useWideViewPort         = true
            loadWithOverviewMode    = true
            builtInZoomControls     = false
            displayZoomControls     = false
            setSupportZoom(false)
            mediaPlaybackRequiresUserGesture = false
            // Allow mixed content so http:// server assets load properly
            mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
            // Cache for offline reading of previously-loaded pages
            cacheMode = WebSettings.LOAD_DEFAULT
        }

        b.webView.webViewClient = object : WebViewClient() {
            override fun onPageStarted(view: WebView, url: String, favicon: Bitmap?) {
                b.progressBar.visibility = View.VISIBLE
                b.progressBar.progress = 10
            }
            override fun onPageFinished(view: WebView, url: String) {
                b.progressBar.visibility = View.GONE
                b.swipeRefresh.isRefreshing = false
            }
            override fun onReceivedError(
                view: WebView,
                request: WebResourceRequest,
                error: WebResourceError
            ) {
                if (request.isForMainFrame) {
                    view.loadDataWithBaseURL(null, offlineHtml(), "text/html", "UTF-8", null)
                    b.progressBar.visibility = View.GONE
                    b.swipeRefresh.isRefreshing = false
                }
            }
            // Keep all navigation inside the WebView (don't open external browser)
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val url = request.url.toString()
                return if (url.startsWith("http://") || url.startsWith("https://")) {
                    false // let WebView handle it
                } else {
                    startActivity(Intent(Intent.ACTION_VIEW, request.url))
                    true
                }
            }
        }

        b.webView.webChromeClient = object : WebChromeClient() {
            // Progress bar
            override fun onProgressChanged(view: WebView, newProgress: Int) {
                b.progressBar.progress = newProgress
                b.progressBar.visibility = if (newProgress == 100) View.GONE else View.VISIBLE
            }
            // File chooser — triggered when user taps "Browse" in the PDF upload zone
            override fun onShowFileChooser(
                webView: WebView,
                filePathCallback: ValueCallback<Array<Uri>>,
                fileChooserParams: FileChooserParams
            ): Boolean {
                // Cancel any pending callback
                fileChooserCallback?.onReceiveValue(emptyArray())
                fileChooserCallback = filePathCallback
                filePicker.launch(arrayOf("application/pdf", "*/*"))
                return true
            }
            // Allow JS alert/confirm/prompt dialogs
            override fun onJsAlert(view: WebView, url: String, message: String, result: JsResult): Boolean {
                AlertDialog.Builder(this@MainActivity)
                    .setMessage(message)
                    .setPositiveButton("OK") { _, _ -> result.confirm() }
                    .setOnCancelListener { result.cancel() }
                    .show()
                return true
            }
            override fun onJsConfirm(view: WebView, url: String, message: String, result: JsResult): Boolean {
                AlertDialog.Builder(this@MainActivity)
                    .setMessage(message)
                    .setPositiveButton("OK") { _, _ -> result.confirm() }
                    .setNegativeButton("Cancel") { _, _ -> result.cancel() }
                    .setOnCancelListener { result.cancel() }
                    .show()
                return true
            }
        }
    }

    // ------------------------------------------------------------------ SwipeRefresh

    private fun setupSwipeRefresh() {
        b.swipeRefresh.setColorSchemeColors(
            getColor(R.color.accent)
        )
        b.swipeRefresh.setOnRefreshListener {
            b.webView.reload()
        }
    }

    // ------------------------------------------------------------------ Buttons

    private fun setupButtons(serverUrl: String) {
        // Settings — change server URL
        b.btnSettings.setOnClickListener { showUrlDialog() }

        // Reload
        b.btnReload.setOnClickListener {
            b.swipeRefresh.isRefreshing = true
            b.webView.reload()
        }
    }

    private fun showUrlDialog() {
        val current = prefs().getString(PREF_SERVER_URL, "") ?: ""
        val input = android.widget.EditText(this).apply {
            setText(current)
            hint = "http://192.168.1.100:7000"
            inputType = android.text.InputType.TYPE_TEXT_VARIATION_URI or
                        android.text.InputType.TYPE_CLASS_TEXT
            setPadding(56, 40, 56, 40)
        }
        AlertDialog.Builder(this)
            .setTitle("Server URL")
            .setMessage("Enter the address where your NIOS Study Hub server is running.")
            .setView(input)
            .setPositiveButton("Connect") { _, _ ->
                val url = input.text.toString().trim()
                if (url.isNotEmpty()) {
                    prefs().edit().putString(PREF_SERVER_URL, url).apply()
                    b.webView.loadUrl(url)
                }
            }
            .setNegativeButton("Cancel", null)
            .setNeutralButton("Forget & Reset") { _, _ ->
                prefs().edit().remove(PREF_SERVER_URL).apply()
                startActivity(Intent(this, SetupActivity::class.java))
                finish()
            }
            .show()
    }

    // ------------------------------------------------------------------ Offline page

    private fun offlineHtml() = """
        <!DOCTYPE html>
        <html>
        <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <style>
          *{box-sizing:border-box;margin:0;padding:0}
          body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;
               background:#F1E6CD;color:#2E2417;
               display:flex;align-items:center;justify-content:center;
               min-height:100vh;padding:24px}
          .card{background:#FBF4E3;border-radius:16px;padding:36px 28px;
                text-align:center;max-width:340px;width:100%;
                box-shadow:0 4px 24px rgba(46,36,23,.08)}
          .icon{font-size:3.5rem;margin-bottom:16px}
          h2{font-size:1.3rem;font-weight:700;margin-bottom:8px}
          p{color:#6B5C45;font-size:0.92rem;line-height:1.6;margin-bottom:20px}
          .url{font-family:monospace;font-size:0.82rem;background:#EEE3C5;
               padding:6px 10px;border-radius:6px;word-break:break-all;
               display:block;margin-bottom:20px}
          button{background:#2D5C4F;color:#FBF4E3;border:none;border-radius:10px;
                 padding:14px 28px;font-size:0.95rem;font-weight:700;cursor:pointer;
                 width:100%}
          button:active{opacity:.85}
        </style>
        </head>
        <body>
          <div class="card">
            <div class="icon">📚</div>
            <h2>Can't reach server</h2>
            <p>Make sure your NIOS Study Hub server is running and your device is on the same network.</p>
            <span class="url">${prefs().getString(PREF_SERVER_URL, "")}</span>
            <button onclick="location.reload()">Try Again</button>
          </div>
        </body>
        </html>
    """.trimIndent()

    // ------------------------------------------------------------------ helpers

    private fun prefs() = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    private fun isOnline(): Boolean {
        val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        val cap = cm.getNetworkCapabilities(cm.activeNetwork) ?: return false
        return cap.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
    }

    companion object {
        const val PREFS_NAME      = "nios_prefs"
        const val PREF_SERVER_URL = "server_url"
    }
}
