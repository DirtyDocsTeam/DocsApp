package ru.dirtydocs.api.jobs.events

import kotlinx.serialization.Serializable

/**
 * Audit payload for job_events. All fields are optional because different
 * event types populate different subsets: creation, completion, failure,
 * retry, and validation diagnostics.
 */
@Serializable
data class JobEventData(
    val status: String? = null,
    val resultExternalId: String? = null,
    val errorCode: String? = null,
    val errorMessage: String? = null,
    val retryable: Boolean? = null,
    val retryScheduled: Boolean? = null,
    val validationFailed: Boolean? = null,
    val diagnostics: List<JobEventDiagnostic> = emptyList(),
)

@Serializable
data class JobEventDiagnostic(
    val code: String? = null,
    val severity: String? = null,
    val message: String? = null,
    val line: Int? = null,
    val column: Int? = null,
)
