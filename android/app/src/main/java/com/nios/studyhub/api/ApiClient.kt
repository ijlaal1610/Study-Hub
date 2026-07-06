package com.nios.studyhub.api

import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import java.util.concurrent.TimeUnit

object ApiClient {

    private var retrofit: Retrofit? = null
    private var currentBaseUrl: String = ""

    fun get(baseUrl: String): StudyHubApi {
        val url = if (baseUrl.endsWith("/")) baseUrl else "$baseUrl/"
        if (retrofit == null || url != currentBaseUrl) {
            currentBaseUrl = url
            retrofit = Retrofit.Builder()
                .baseUrl(url)
                .client(buildClient())
                .addConverterFactory(GsonConverterFactory.create())
                .build()
        }
        return retrofit!!.create(StudyHubApi::class.java)
    }

    private fun buildClient() = OkHttpClient.Builder()
        .connectTimeout(10, TimeUnit.SECONDS)
        .readTimeout(30, TimeUnit.SECONDS)
        .addInterceptor(
            HttpLoggingInterceptor().apply {
                level = HttpLoggingInterceptor.Level.BASIC
            }
        )
        .build()
}
