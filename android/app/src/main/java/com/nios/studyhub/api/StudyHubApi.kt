package com.nios.studyhub.api

import com.nios.studyhub.api.models.Progress
import com.nios.studyhub.api.models.SearchResponse
import com.nios.studyhub.api.models.Subject
import okhttp3.ResponseBody
import retrofit2.http.*

interface StudyHubApi {

    @GET("api/subjects")
    suspend fun getSubjects(): List<Subject>

    @GET("api/progress")
    suspend fun getProgress(): Progress

    @POST("api/progress")
    suspend fun saveProgress(@Body progress: Progress): ResponseBody

    @GET("api/notes/{subjectKey}/{filename}")
    suspend fun getNotes(
        @Path("subjectKey") subjectKey: String,
        @Path("filename") filename: String
    ): ResponseBody

    @GET("api/qa/{subjectKey}/{filename}")
    suspend fun getQA(
        @Path("subjectKey") subjectKey: String,
        @Path("filename") filename: String
    ): ResponseBody

    @GET("api/mcq/{subjectKey}/{filename}")
    suspend fun getMCQ(
        @Path("subjectKey") subjectKey: String,
        @Path("filename") filename: String
    ): ResponseBody

    @GET("api/textbook/{subjectKey}/{filename}")
    suspend fun getTextbook(
        @Path("subjectKey") subjectKey: String,
        @Path("filename") filename: String
    ): ResponseBody

    @GET("api/search")
    suspend fun search(@Query("q") query: String): SearchResponse
}
