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
        s.loadWithOverviewMode = true
        s.cacheMode = WebSettings.LOAD_DEFAULT
        s.mediaPlaybackRequiresUserGesture = false
        s.setSupportZoom(true)
        s.builtInZoomControls = true
        s.displayZoomControls = false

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
        }

        // 3. DownloadListener — Handles PDF downloads & offline docs
        webView.setDownloadListener { url, userAgent, contentDisposition, mimetype, _ ->
            try {
                val filename = URLUtil.guessFileName(url, contentDisposition, mimetype)
                val request = DownloadManager.Request(Uri.parse(url)).apply {
                    setMimeType(mimetype)
                    addRequestHeader("User-Agent", userAgent)
                    setDescription("Downloading $filename")
                    setTitle(filename)
                    setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                    setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, filename)
                }

                val dm = getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
                dm.enqueue(request)
                Toast.makeText(this, "Downloading $filename...", Toast.LENGTH_SHORT).show()
            } catch (e: Exception) {
                Toast.makeText(this, "Download failed: ${e.message}", Toast.LENGTH_LONG).show()
            }
        }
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
