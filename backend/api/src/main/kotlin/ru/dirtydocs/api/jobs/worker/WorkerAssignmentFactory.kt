package ru.dirtydocs.api.jobs.worker

import com.google.protobuf.Timestamp
import jakarta.enterprise.context.ApplicationScoped
import org.jooq.DSLContext
import org.jooq.Record
import ru.dirtydocs.api.generated.jooq.tables.references.JOB_MEDIA
import ru.dirtydocs.api.generated.jooq.tables.references.JOB_REQUEST
import ru.dirtydocs.api.generated.jooq.tables.references.MEDIA
import ru.dirtydocs.api.generated.jooq.tables.references.THEMES
import ru.dirtydocs.api.jobs.requests.JobStatus
import ru.dirtydocs.api.jobs.requests.JobType
import ru.dirtydocs.api.media.MediaLeaseService
import ru.dirtydocs.api.workers.Artifact
import ru.dirtydocs.api.workers.AssignJobRequest
import ru.dirtydocs.api.workers.JobType as ProtoJobType
import ru.dirtydocs.api.workers.OutputFormat
import java.time.Duration
import java.time.OffsetDateTime

/**
 * Builds the immutable assignment payload that crosses the API/worker boundary.
 *
 * The worker must never read PostgreSQL. Everything it needs for one attempt is
 * captured here, including a deadline and the delivery key used for idempotency.
 */
@ApplicationScoped
class WorkerAssignmentFactory(
    private val dsl: DSLContext,
    private val leases: MediaLeaseService,
) {
    fun build(jobId: Long, deliveryKey: String, deadline: OffsetDateTime): AssignJobRequest {
        val job = dsl.select(
            JOB_REQUEST.ID,
            JOB_REQUEST.EXTERNAL_ID,
            JOB_REQUEST.TYPE,
            JOB_REQUEST.OUTPUT_TYPE,
            JOB_REQUEST.PARAMETERS,
            JOB_REQUEST.PROCESSING_MEDIA_ID,
            JOB_REQUEST.THEME_ID,
        )
            .from(JOB_REQUEST)
            .where(JOB_REQUEST.ID.eq(jobId))
            .and(JOB_REQUEST.STATUS.eq(JobStatus.QUEUED.dbValue))
            .and(JOB_REQUEST.DELIVERY_KEY.eq(deliveryKey))
            .and(JOB_REQUEST.DELETED_AT.isNull)
            .fetchOne()
            ?: error("Job $jobId is no longer available for delivery $deliveryKey")

        val primaryId = requireNotNull(job[JOB_REQUEST.PROCESSING_MEDIA_ID]) {
            "Job $jobId has no primary media"
        }
        val primary = requireNotNull(loadMedia(primaryId)) {
            "Primary media $primaryId for job $jobId is missing"
        }
        val primaryArtifact = artifact(primary)
        val attachments = dsl.select(
            MEDIA.ID,
            MEDIA.STORAGE_PATH,
            MEDIA.MIME_TYPE,
            MEDIA.FILE_HASH,
            MEDIA.DELETE_AT,
            MEDIA.EVICTED_AT,
        )
            .from(JOB_MEDIA)
            .join(MEDIA).on(JOB_MEDIA.MEDIA_ID.eq(MEDIA.ID))
            .where(JOB_MEDIA.REQUEST_ID.eq(jobId))
            .and(MEDIA.ID.ne(primaryId))
            .fetch()
        val attachmentArtifacts = attachments.map(::artifact)

        leases.touch(primaryId, primaryRetention)
        attachments.forEach { leases.touch(requireNotNull(it[MEDIA.ID]), attachmentRetention) }

        val themeId = requireNotNull(job[JOB_REQUEST.THEME_ID]) { "Job $jobId has no theme" }
        val themeJson = dsl.select(THEMES.PARAMETERS)
            .from(THEMES)
            .where(THEMES.ID.eq(themeId))
            .fetchOne(THEMES.PARAMETERS)
            ?.data()
            ?: "{}"

        return AssignJobRequest.newBuilder()
            .setJobId(jobId)
            .setJobExternalId(requireNotNull(job[JOB_REQUEST.EXTERNAL_ID]))
            .setDeliveryKey(deliveryKey)
            .setJobType(protoJobType(requireNotNull(job[JOB_REQUEST.TYPE])))
            .setOutputFormat(outputFormat(requireNotNull(job[JOB_REQUEST.OUTPUT_TYPE])))
            .setDeadline(timestamp(deadline))
            .setPrimary(primaryArtifact)
            .addAllAttachments(attachmentArtifacts)
            .setThemeJson(themeJson)
            .setOptionsJson(job[JOB_REQUEST.PARAMETERS]?.data() ?: "{}")
            .build()
    }

    private fun loadMedia(mediaId: Long): Record? =
        dsl.select(
            MEDIA.ID,
            MEDIA.STORAGE_PATH,
            MEDIA.MIME_TYPE,
            MEDIA.FILE_HASH,
            MEDIA.DELETE_AT,
            MEDIA.EVICTED_AT,
        )
            .from(MEDIA)
            .where(MEDIA.ID.eq(mediaId))
            .fetchOne()

    private fun artifact(record: Record): Artifact {
        require(record[MEDIA.EVICTED_AT] == null) {
            "Media ${record[MEDIA.ID]} has already been evicted"
        }
        val deleteAt = record[MEDIA.DELETE_AT]
        require(deleteAt == null || deleteAt.isAfter(OffsetDateTime.now())) {
            "Media ${record[MEDIA.ID]} lease has expired"
        }
        return Artifact.newBuilder()
            .setStorageKey(requireNotNull(record[MEDIA.STORAGE_PATH]))
            .setMimeType(requireNotNull(record[MEDIA.MIME_TYPE]))
            .setSha256(requireNotNull(record[MEDIA.FILE_HASH]))
            .build()
    }

    private fun protoJobType(value: String): ProtoJobType =
        when (JobType.fromDb(value)) {
            JobType.CONVERSION -> ProtoJobType.JOB_TYPE_CONVERSION
            JobType.VALIDATION -> ProtoJobType.JOB_TYPE_VALIDATION
            JobType.TEMPLATING -> ProtoJobType.JOB_TYPE_TEMPLATING
        }

    private fun outputFormat(value: String): OutputFormat =
        when (value.lowercase()) {
            "docx" -> OutputFormat.OUTPUT_FORMAT_DOCX
            "pdf" -> OutputFormat.OUTPUT_FORMAT_PDF
            "odt" -> OutputFormat.OUTPUT_FORMAT_ODT
            else -> OutputFormat.OUTPUT_FORMAT_UNSPECIFIED
        }

    private fun timestamp(value: OffsetDateTime): Timestamp =
        Timestamp.newBuilder()
            .setSeconds(value.toEpochSecond())
            .setNanos(value.nano)
            .build()

    private companion object {
        val primaryRetention: Duration = Duration.ofHours(3)
        val attachmentRetention: Duration = Duration.ofDays(7)
    }
}
