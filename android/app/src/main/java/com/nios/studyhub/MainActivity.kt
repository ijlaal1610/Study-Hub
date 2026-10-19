package com.nios.studyhub

import android.annotation.SuppressLint
import android.app.DownloadManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.os.Environment
import android.view.View
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import com.nios.studyhub.databinding.ActivityMainBinding
import com.nios.studyhub.util.Prefs

class MainActivity : AppCompatActivity() {

    private lateinit var b: ActivityMainBinding
    private lateinit var prefs: Prefs
    private var fileUploadCallback: ValueCallback<Array<Uri>>? = null
    private val pendingDownloads = mutableMapOf<Long, String>()

    private val downloadReceiver = object : android.content.BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent) {
            if (intent.action == DownloadManager.ACTION_DOWNLOAD_COMPLETE) {
                val downloadId = intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1L)
                if (downloadId != -1L) {
                    val dm = getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
                    val fileUri = dm.getUriForDownloadedFile(downloadId)
                    val mimeType = dm.getMimeTypeForDownloadedFile(downloadId) ?: "application/pdf"
                    val filename = pendingDownloads.remove(downloadId) ?: "Document"

                    if (fileUri != null) {
                        com.google.android.material.snackbar.Snackbar.make(
                            b.root,
                            "Downloaded $filename",
                            com.google.android.material.snackbar.Snackbar.LENGTH_LONG
                        ).setAction("OPEN") {
                            openDownloadedFile(fileUri, mimeType)
                        }.show()
                    }
                }
            }
        }
    }

    private fun openDownloadedFile(uri: Uri, mimeType: String) {
        try {
            val intent = Intent(Intent.ACTION_VIEW).apply {
                setDataAndType(uri, mimeType)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            startActivity(intent)
        } catch (e: Exception) {
            Toast.makeText(this, "No PDF viewer app found on device.", Toast.LENGTH_SHORT).show()
        }
    }

    private val filePickerLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        if (result.resultCode == RESULT_OK) {
            val data = result.data
            val uris = WebChromeClient.FileChooserParams.parseResult(result.resultCode, data)
            fileUploadCallback?.onReceiveValue(uris)
        } else {
            fileUploadCallback?.onReceiveValue(null)
        }
        fileUploadCallback = null
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        prefs = Prefs(this)

        b = ActivityMainBinding.inflate(layoutInflater)
        setContentView(b.root)

        setupSwipeRefresh()
        setupWebView()
        setupBackNavigation()
        setupErrorLayout()

        loadServerUrl()
    }

    private fun setupSwipeRefresh() {
        b.swipeRefresh.setColorSchemeResources(R.color.accent)
        b.swipeRefresh.setOnRefreshListener {
            b.webView.reload()
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun setupWebView() {
        val webView = b.webView
        val s = webView.settings

        s.javaScriptEnabled = true
        s.domStorageEnabled = true
        s.databaseEnabled = true
        s.allowFileAccess = true
        s.allowContentAccess = true
        s.useWideViewPort = true
        s.loadWithOverviewMode = false
        s.textZoom = 100
        s.cacheMode = WebSettings.LOAD_DEFAULT
        s.mediaPlaybackRequiresUserGesture = false
        s.setSupportZoom(false)
        s.builtInZoomControls = false
        s.displayZoomControls = false

        webView.overScrollMode = View.OVER_SCROLL_NEVER
        webView.scrollBarStyle = View.SCROLLBARS_INSIDE_OVERLAY

        // 1. WebChromeClient — Loading bar and file chooser
        webView.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView?, newProgress: Int) {
                if (newProgress < 100) {
                    b.progressBar.visibility = View.VISIBLE
                    b.progressBar.progress = newProgress
                } else {
                    b.progressBar.visibility = View.GONE
                    b.swipeRefresh.isRefreshing = false
                }
            }

            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                fileUploadCallback?.onReceiveValue(null)
                fileUploadCallback = filePathCallback

                val intent = fileChooserParams?.createIntent() ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                    type = "*/*"
                    addCategory(Intent.CATEGORY_OPENABLE)
                }
                return try {
                    filePickerLauncher.launch(intent)
                    true
                } catch (e: Exception) {
                    fileUploadCallback = null
                    false
                }
            }
        }

        // 2. WebViewClient — In-app navigation & error handling
        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val url = request?.url?.toString() ?: return false
                val serverUri = Uri.parse(prefs.serverUrl)
                val targetUri = Uri.parse(url)

                // Stay in WebView for same domain or relative paths
                if (targetUri.host == null || targetUri.host.equals(serverUri.host, ignoreCase = true)) {
                    return false
                }

                // External links (e.g. mailto:, tel:, external websites) open in external apps
                return try {
                    val intent = Intent(Intent.ACTION_VIEW, targetUri)
                    startActivity(intent)
                    true
                } catch (e: Exception) {
                    false
                }
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                b.swipeRefresh.isRefreshing = false
                b.progressBar.visibility = View.GONE
                b.errorLayout.visibility = View.GONE
                b.webView.visibility = View.VISIBLE
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
            ) {
                super.onReceivedError(view, request, error)
                if (request?.isForMainFrame == true) {
                    b.swipeRefresh.isRefreshing = false
                    b.progressBar.visibility = View.GONE
                    b.webView.visibility = View.GONE
                    b.errorLayout.visibility = View.VISIBLE
                    b.errorMessage.text = "Failed to load ${prefs.serverUrl}.\n${error?.description ?: "Please check your network or server."}"
                }
            }

            override fun onReceivedHttpAuthRequest(
                view: WebView?,
                handler: android.webkit.HttpAuthHandler?,
                host: String?,
                realm: String?
            ) {
                val savedUser = prefs.httpAuthUser
                val savedPass = prefs.httpAuthPass
                if (!savedUser.isNullOrEmpty() && !savedPass.isNullOrEmpty()) {
                    handler?.proceed(savedUser, savedPass)
                    return
                }

                val credentials = android.webkit.WebViewDatabase.getInstance(this@MainActivity)
                    .getHttpAuthUsernamePassword(host, realm)
                if (credentials != null && credentials.size >= 2 && !credentials[0].isNullOrEmpty()) {
                    prefs.httpAuthUser = credentials[0]
                    prefs.httpAuthPass = credentials[1]
                    handler?.proceed(credentials[0], credentials[1])
                    return
                }

                val dialogView = android.widget.LinearLayout(this@MainActivity).apply {
                    orientation = android.widget.LinearLayout.VERTICAL
                    val pad = (20 * resources.displayMetrics.density).toInt()
                    setPadding(pad, pad / 2, pad, pad / 2)
                }
                val usernameEt = android.widget.EditText(this@MainActivity).apply {
                    hint = "Username"
                    setText(prefs.httpAuthUser ?: "ijlaal")
                    setSingleLine()
                }
                val passwordEt = android.widget.EditText(this@MainActivity).apply {
                    hint = "Password"
                    inputType = android.text.InputType.TYPE_CLASS_TEXT or android.text.InputType.TYPE_TEXT_VARIATION_PASSWORD
                    setSingleLine()
                }
                dialogView.addView(usernameEt)
                dialogView.addView(passwordEt)

                android.app.AlertDialog.Builder(this@MainActivity)
                    .setTitle("Private Access Login")
                    .setMessage("Please enter your password to connect to Study Hub. Credentials will be securely cached on this device.")
                    .setView(dialogView)
                    .setPositiveButton("Sign In") { _, _ ->
                        val u = usernameEt.text.toString().trim()
                        val p = passwordEt.text.toString().trim()
                        prefs.httpAuthUser = u
                        prefs.httpAuthPass = p
                        android.webkit.WebViewDatabase.getInstance(this@MainActivity)
                            .setHttpAuthUsernamePassword(host, realm, u, p)
                        handler?.proceed(u, p)
                    }
                    .setNegativeButton("Cancel") { _, _ ->
                        handler?.cancel()
                    }
                    .setCancelable(false)
                    .show()
            }
        }

        // 3. DownloadListener — Handles PDF downloads & offline docs
        webView.setDownloadListener { url, userAgent, contentDisposition, mimetype, _ ->
            try {
                val filename = URLUtil.guessFileName(url, contentDisposition, mimetype)
                val request = DownloadManager.Request(Uri.parse(url)).apply {
                    setMimeType(mimetype)
                    addRequestHeader("User-Agent", userAgent)
                    val u = prefs.httpAuthUser ?: "ijlaal"
                    val p = prefs.httpAuthPass ?: "***REDACTED***"
                    val basicAuth = android.util.Base64.encodeToString("$u:$p".toByteArray(), android.util.Base64.NO_WRAP)
                    addRequestHeader("Authorization", "Basic $basicAuth")
                    setDescription("Downloading $filename")
                    setTitle(filename)
                    setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                    setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, filename)
                }

                val dm = getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
                val downloadId = dm.enqueue(request)
                pendingDownloads[downloadId] = filename
                Toast.makeText(this, "Downloading $filename...", Toast.LENGTH_SHORT).show()
            } catch (e: Exception) {
                Toast.makeText(this, "Download failed: ${e.message}", Toast.LENGTH_LONG).show()
            }
        }
    }

    override fun onStart() {
        super.onStart()
        androidx.core.content.ContextCompat.registerReceiver(
            this,
            downloadReceiver,
            android.content.IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE),
            androidx.core.content.ContextCompat.RECEIVER_EXPORTED
        )
    }

    override fun onStop() {
        super.onStop()
        try {
            unregisterReceiver(downloadReceiver)
        } catch (_: Exception) {}
    }

    private fun setupBackNavigation() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (b.webView.canGoBack()) {
                    b.webView.goBack()
                } else {
                    finish()
                }
            }
        })
    }

    private fun setupErrorLayout() {
        b.btnRetry.setOnClickListener {
            b.errorLayout.visibility = View.GONE
            b.webView.visibility = View.VISIBLE
            loadServerUrl()
        }

        b.btnChangeServer.setOnClickListener {
            startActivity(Intent(this, SetupActivity::class.java))
        }
    }

    private fun loadServerUrl() {
        var url = prefs.serverUrl.trim()
        if (!url.startsWith("http://") && !url.startsWith("https://")) {
            url = "https://$url"
        }
        b.webView.loadUrl(url)
    }

    override fun onResume() {
        super.onResume()
        b.webView.onResume()
    }

    override fun onPause() {
        super.onPause()
        b.webView.onPause()
    }

    override fun onDestroy() {
        b.webView.destroy()
        super.onDestroy()
    }
}
