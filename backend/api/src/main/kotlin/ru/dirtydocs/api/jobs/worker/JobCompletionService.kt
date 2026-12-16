package ru.dirtydocs.api.jobs.worker

import jakarta.enterprise.context.ApplicationScoped
import org.eclipse.microprofile.config.inject.ConfigProperty
import org.jboss.logging.Logger
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.add
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import org.jooq.DSLContext
import org.jooq.JSONB
import org.jooq.impl.DSL
import ru.dirtydocs.api.generated.jooq.tables.references.JOB_EVENTS
import ru.dirtydocs.api.generated.jooq.tables.references.JOB_REQUEST
import ru.dirtydocs.api.generated.jooq.tables.references.JOB_RESULT
import ru.dirtydocs.api.generated.jooq.tables.references.MEDIA
import ru.dirtydocs.api.jobs.JobStatusService
import ru.dirtydocs.api.jobs.JobStatusTransitions
import ru.dirtydocs.api.jobs.events.JobEventAction
import ru.dirtydocs.api.jobs.requests.JobStatus
import ru.dirtydocs.api.subscriptions.DomainEventPublisher
import ru.dirtydocs.api.subscriptions.JobStatusChange
import ru.dirtydocs.api.workers.Artifact
import ru.dirtydocs.api.workers.Diagnostic
import ru.dirtydocs.api.workers.DiagnosticSeverity
import java.time.Duration
import java.time.OffsetDateTime
import java.util.UUID

/**
 * Applies a worker's terminal report and registers the produced artifact.
 *
 * Completion is idempotent by `(job_id, delivery_key, result hash/key)`: a
 * repeated report returns the existing result instead of creating another
 * `job_result` row. A conflicting payload is rejected.
 */
@ApplicationScoped
class JobCompletionService(
    private val dsl: DSLContext,
    private val events: DomainEventPublisher,
    private val statuses: JobStatusService,
    private val execution: JobExecutionService,
    @ConfigProperty(
        name = "docsapp.workers.max-delivery-attempts",
        defaultValue = WorkerDefaults.MAX_DELIVERY_ATTEMPTS,
    )
    private val maxDeliveryAttempts: Int,
) {
    private val log = Logger.getLogger(JobCompletionService::class.java)

    fun complete(
        jobId: Long,
        deliveryKey: String,
        result: Artifact,
        diagnostics: List<Diagnostic>,
    ): CompletionOutcome {
        validateResult(jobId, deliveryKey, result)
        if (diagnostics.any { it.severity == DiagnosticSeverity.DIAGNOSTIC_ERROR }) {
            return CompletionOutcome(false, rejectionReason = "error diagnostics require FailJob")
        }
        val terminalStatus = if (diagnostics.any { it.severity == DiagnosticSeverity.DIAGNOSTIC_WARNING }) {
            JobStatus.COMPLETED_WITH_WARNINGS
        } else {
            JobStatus.COMPLETED
        }

        val completed = dsl.transactionResult { configuration ->
            val tx = DSL.using(configuration)
            val job = tx.select(
                JOB_REQUEST.USER_ID,
                JOB_REQUEST.EXTERNAL_ID,
                JOB_REQUEST.STATUS,
                JOB_REQUEST.DELIVERY_KEY,
            )
                .from(JOB_REQUEST)
                .where(JOB_REQUEST.ID.eq(jobId))
                .and(JOB_REQUEST.DELETED_AT.isNull)
                .forUpdate()
                .fetchOne()
                ?: return@transactionResult CompletionAttempt(
                    CompletionOutcome(false, rejectionReason = "job not found"),
                )
            if (job[JOB_REQUEST.DELIVERY_KEY] != deliveryKey) {
                return@transactionResult CompletionAttempt(
                    CompletionOutcome(false, rejectionReason = "delivery key does not match"),
                )
            }

            val existing = tx.select(JOB_RESULT.EXTERNAL_ID, JOB_RESULT.RESULT_MEDIA_ID)
                .from(JOB_RESULT)
                .where(JOB_RESULT.REQUEST_ID.eq(jobId))
                .fetchOne()
            if (existing != null) {
                val media = tx.select(MEDIA.FILE_HASH, MEDIA.STORAGE_PATH)
                    .from(MEDIA)
                    .where(MEDIA.ID.eq(requireNotNull(existing[JOB_RESULT.RESULT_MEDIA_ID])))
                    .fetchOne()
                val sameResult = media != null &&
                    media[MEDIA.FILE_HASH] == result.sha256 &&
                    media[MEDIA.STORAGE_PATH] == result.storageKey
                return@transactionResult CompletionAttempt(
                    if (sameResult) {
                        CompletionOutcome(true, resultExternalId = existing[JOB_RESULT.EXTERNAL_ID])
                    } else {
                        CompletionOutcome(false, rejectionReason = "job already has a different result")
                    },
                )
            }

            val currentStatus = JobStatus.fromDb(requireNotNull(job[JOB_REQUEST.STATUS]))
            if (!JobStatusTransitions.canTransition(currentStatus, terminalStatus)) {
                return@transactionResult CompletionAttempt(
                    CompletionOutcome(false, rejectionReason = "status transition is not allowed"),
                )
            }

            val now = OffsetDateTime.now()
            val mediaId = tx.insertInto(MEDIA)
                .set(MEDIA.IS_NON_CACHEABLE, true)
                .set(MEDIA.MIME_TYPE, result.mimeType)
                .set(MEDIA.STORAGE_PATH, result.storageKey)
                .set(MEDIA.FILE_HASH, result.sha256)
                .set(MEDIA.DELETE_AT, now.plus(resultRetention))
                .returning(MEDIA.ID)
                .fetchOne(MEDIA.ID)
                ?: error("Result media insert did not return an id")

            val resultExternalId = UUID.randomUUID().toString()
            tx.insertInto(JOB_RESULT)
                .set(JOB_RESULT.EXTERNAL_ID, resultExternalId)
                .set(JOB_RESULT.REQUEST_ID, jobId)
                .set(JOB_RESULT.RESULT_MEDIA_ID, mediaId)
                .set(JOB_RESULT.COMPLETED_AT, now)
                .execute()

            val updated = tx.update(JOB_REQUEST)
                .set(JOB_REQUEST.STATUS, terminalStatus.dbValue)
                .setNull(deliveryExpiresAt)
                .where(JOB_REQUEST.ID.eq(jobId))
                .and(JOB_REQUEST.STATUS.eq(currentStatus.dbValue))
                .and(JOB_REQUEST.DELIVERY_KEY.eq(deliveryKey))
                .and(JOB_REQUEST.DELETED_AT.isNull)
                .execute()
            check(updated == 1) { "Job status changed while completing $jobId" }

            tx.insertInto(JOB_EVENTS)
                .set(JOB_EVENTS.JOB_ID, jobId)
                .set(JOB_EVENTS.ACTION, JobEventAction.JOB_COMPLETED.dbValue)
                .set(
                    JOB_EVENTS.DATA,
                    JSONB.valueOf(
                        buildJsonObject {
                            put("resultExternalId", resultExternalId)
                            put("status", terminalStatus.dbValue)
                            put("diagnostics", diagnosticsJson(diagnostics))
                        }.toString(),
                    ),
                )
                .execute()

            CompletionAttempt(
                outcome = CompletionOutcome(true, resultExternalId = resultExternalId),
                userId = requireNotNull(job[JOB_REQUEST.USER_ID]),
                externalId = requireNotNull(job[JOB_REQUEST.EXTERNAL_ID]),
                status = terminalStatus,
            )
        }

        completed.userId?.let { userId ->
            runCatching {
                events.publishJob(
                    userId,
                    JobStatusChange(completed.externalId!!, completed.status!!, OffsetDateTime.now()),
                )
            }.onFailure {
                log.error("Job $jobId was completed, but its subscription event was not published", it)
            }
        }
        if (completed.outcome.accepted) {
            runCatching { statuses.expireTerminalMedia(jobId) }
                .onFailure { log.error("Could not expire terminal media for job $jobId", it) }
            runCatching { execution.freeWorkerJob(jobId) }
                .onFailure { log.error("Could not release worker slot for completed job $jobId", it) }
        }
        return completed.outcome
    }

    fun fail(
        jobId: Long,
        deliveryKey: String,
        retryable: Boolean,
        errorCode: String,
        errorMessage: String,
        validationFailed: Boolean,
        diagnostics: List<Diagnostic>,
    ): FailureOutcome {
        if (jobId <= 0 || deliveryKey.isBlank()) {
            return FailureOutcome(false, rejectionReason = "job id and delivery key are required")
        }
        val failed = dsl.transactionResult { configuration ->
            val tx = DSL.using(configuration)
            val job = tx.select(
                JOB_REQUEST.USER_ID,
                JOB_REQUEST.EXTERNAL_ID,
                JOB_REQUEST.STATUS,
                JOB_REQUEST.DELIVERY_KEY,
                JOB_REQUEST.DELIVERY_ATTEMPTS,
            )
                .from(JOB_REQUEST)
                .where(JOB_REQUEST.ID.eq(jobId))
                .and(JOB_REQUEST.DELETED_AT.isNull)
                .forUpdate()
                .fetchOne()
                ?: return@transactionResult FailureAttempt(FailureOutcome(false, rejectionReason = "job not found"))
            if (job[JOB_REQUEST.DELIVERY_KEY] != deliveryKey) {
                return@transactionResult FailureAttempt(
                    FailureOutcome(false, rejectionReason = "delivery key does not match"),
                )
            }
            val currentStatus = JobStatus.fromDb(requireNotNull(job[JOB_REQUEST.STATUS]))
            if (currentStatus == JobStatus.FAILED) {
                return@transactionResult FailureAttempt(FailureOutcome(true))
            }
            if (currentStatus in JobStatusTransitions.terminal) {
                return@transactionResult FailureAttempt(
                    FailureOutcome(false, rejectionReason = "job is already terminal"),
                )
            }

            val attempts = requireNotNull(job[JOB_REQUEST.DELIVERY_ATTEMPTS])
            val retryScheduled = retryable &&
                attempts < maxDeliveryAttempts &&
                JobStatusTransitions.canRetry(currentStatus)
            val nextStatus = when {
                retryScheduled -> JobStatus.QUEUED
                validationFailed -> JobStatus.VALIDATION_FAILED
                else -> JobStatus.FAILED
            }
            val updated = if (retryScheduled) {
                tx.update(JOB_REQUEST)
                    .set(JOB_REQUEST.STATUS, nextStatus.dbValue)
                    .setNull(JOB_REQUEST.DELIVERY_KEY)
                    .setNull(deliveryExpiresAt)
                    .setNull(deliveryWorkerId)
                    .where(JOB_REQUEST.ID.eq(jobId))
                    .and(JOB_REQUEST.STATUS.eq(currentStatus.dbValue))
                    .and(JOB_REQUEST.DELIVERY_KEY.eq(deliveryKey))
                    .and(JOB_REQUEST.DELETED_AT.isNull)
                    .execute()
            } else {
                tx.update(JOB_REQUEST)
                    .set(JOB_REQUEST.STATUS, nextStatus.dbValue)
                    .setNull(deliveryExpiresAt)
                    .setNull(deliveryWorkerId)
                    .where(JOB_REQUEST.ID.eq(jobId))
                    .and(JOB_REQUEST.STATUS.eq(currentStatus.dbValue))
                    .and(JOB_REQUEST.DELIVERY_KEY.eq(deliveryKey))
                    .and(JOB_REQUEST.DELETED_AT.isNull)
                    .execute()
            }
            check(updated == 1) { "Job status changed while failing $jobId" }

            tx.insertInto(JOB_EVENTS)
                .set(JOB_EVENTS.JOB_ID, jobId)
                .set(JOB_EVENTS.ACTION, JobEventAction.JOB_FAILED.dbValue)
                .set(
                    JOB_EVENTS.DATA,
                    JSONB.valueOf(
                        buildJsonObject {
                            put("errorCode", errorCode)
                            put("errorMessage", errorMessage)
                            put("retryable", retryable)
                            put("retryScheduled", retryScheduled)
                            put("validationFailed", validationFailed)
                            put("status", nextStatus.dbValue)
                            put("diagnostics", diagnosticsJson(diagnostics))
                        }.toString(),
                    ),
                )
                .execute()

            FailureAttempt(
                outcome = FailureOutcome(true, retryScheduled = retryScheduled),
                userId = requireNotNull(job[JOB_REQUEST.USER_ID]),
                externalId = requireNotNull(job[JOB_REQUEST.EXTERNAL_ID]),
                status = nextStatus,
            )
        }

        failed.userId?.let { userId ->
            runCatching {
                events.publishJob(
                    userId,
                    JobStatusChange(failed.externalId!!, failed.status!!, OffsetDateTime.now()),
                )
            }.onFailure {
                log.error("Job $jobId was failed, but its subscription event was not published", it)
            }
        }
        if (failed.outcome.accepted) {
            if (!failed.outcome.retryScheduled) {
                runCatching { statuses.expireTerminalMedia(jobId) }
                    .onFailure { log.error("Could not expire terminal media for failed job $jobId", it) }
            }
            runCatching { execution.freeWorkerJob(jobId) }
                .onFailure { log.error("Could not release worker slot for failed job $jobId", it) }
        }
        return failed.outcome
    }

    private fun diagnosticsJson(diagnostics: List<Diagnostic>): JsonArray =
        buildJsonArray {
            diagnostics.forEach { diagnostic ->
                add(
                    buildJsonObject {
                        put("code", diagnostic.code)
                        put("severity", diagnostic.severity.name)
                        put("message", diagnostic.message)
                        if (diagnostic.line > 0) put("line", diagnostic.line)
                        if (diagnostic.column > 0) put("column", diagnostic.column)
                    },
                )
            }
        }

    private fun validateResult(jobId: Long, deliveryKey: String, result: Artifact) {
        require(jobId > 0) { "Job id must be positive" }
        require(deliveryKey.isNotBlank()) { "Delivery key must not be blank" }
        require(result.storageKey.isNotBlank()) { "Result storage key must not be blank" }
        require(result.sha256.isNotBlank()) { "Result hash must not be blank" }
        require(result.mimeType.isNotBlank()) { "Result mime type must not be blank" }
    }

    private data class CompletionAttempt(
        val outcome: CompletionOutcome,
        val userId: Long? = null,
        val externalId: String? = null,
        val status: JobStatus? = null,
    )

    private data class FailureAttempt(
        val outcome: FailureOutcome,
        val userId: Long? = null,
        val externalId: String? = null,
        val status: JobStatus? = null,
    )

    private companion object {
        val resultRetention: Duration = Duration.ofHours(3)
        val deliveryExpiresAt = DSL.field(DSL.name("job_request", "delivery_expires_at"), OffsetDateTime::class.java)
        val deliveryWorkerId = DSL.field(DSL.name("job_request", "delivery_worker_id"), String::class.java)
    }
}

data class CompletionOutcome(
    val accepted: Boolean,
    val resultExternalId: String? = null,
    val rejectionReason: String? = null,
)

data class FailureOutcome(
    val accepted: Boolean,
    val retryScheduled: Boolean = false,
    val rejectionReason: String? = null,
)
