package ru.dirtydocs.api.jobs.worker

import io.quarkus.scheduler.Scheduled
import jakarta.enterprise.context.ApplicationScoped
import org.eclipse.microprofile.config.inject.ConfigProperty
import org.jooq.DSLContext
import org.jooq.impl.DSL
import ru.dirtydocs.api.generated.jooq.tables.references.JOB_REQUEST
import ru.dirtydocs.api.jobs.JobStatusTransitions
import ru.dirtydocs.api.jobs.requests.JobStatus
import ru.dirtydocs.api.jobs.requests.JobType
import ru.dirtydocs.api.subscriptions.DomainEventPublisher
import ru.dirtydocs.api.subscriptions.JobStatusChange
import ru.dirtydocs.api.workers.CancelJobRequest
import java.time.Instant
import java.time.OffsetDateTime
import java.util.UUID

/**
 * Dispatches queued jobs to registered workers and enforces delivery leases.
 *
 * A lease is written when a job is claimed. If the worker does not advance the
 * job or report a terminal state before the lease expires, the job is returned
 * to QUEUED (or failed after [maxDeliveryAttempts]). This is the only recovery
 * path because the architecture deliberately has no message broker.
 */
@ApplicationScoped
class JobExecutionService(
    private val dsl: DSLContext,
    private val registry: WorkerRegistry,
    private val workerAssignments: WorkerAssignmentClient,
    private val assignmentFactory: WorkerAssignmentFactory,
    private val events: DomainEventPublisher,
    private val authenticator: WorkerAuthenticator,
    @ConfigProperty(
        name = "docsapp.workers.delivery-lease-seconds",
        defaultValue = WorkerDefaults.DELIVERY_LEASE_SECONDS,
    )
    private val deliveryLeaseSeconds: Long,
    @ConfigProperty(
        name = "docsapp.workers.max-delivery-attempts",
        defaultValue = WorkerDefaults.MAX_DELIVERY_ATTEMPTS,
    )
    private val maxDeliveryAttempts: Int,
    @ConfigProperty(
        name = "docsapp.workers.heartbeat-timeout-seconds",
        defaultValue = WorkerDefaults.HEARTBEAT_TIMEOUT_SECONDS,
    )
    private val heartbeatTimeoutSeconds: Long,
) {
    fun registerWorker(
        workerId: String,
        instanceId: String,
        host: String,
        port: Int,
        supportedJobTypes: Set<JobType>,
        capacity: Int,
    ): RegisteredWorker {
        val worker = registry.register(workerId, instanceId, host, port, supportedJobTypes, capacity)
        dispatch()
        return worker
    }

    fun heartbeat(workerId: String): Boolean {
        val accepted = registry.heartbeat(workerId)
        if (accepted) dispatch()
        return accepted
    }

    fun worker(workerId: String): RegisteredWorker? = registry.worker(workerId)

    fun registeredWorkers(): List<RegisteredWorker> = registry.registeredWorkers()

    fun registeredWorkersFor(jobType: JobType): List<RegisteredWorker> =
        registry.registeredWorkersFor(jobType)

    fun getTaskQuery(filter: Set<JobType>) =
        dsl.selectFrom(JOB_REQUEST)
            .where(JOB_REQUEST.STATUS.eq(JobStatus.QUEUED.dbValue))
            .and(JOB_REQUEST.DELETED_AT.isNull)
            .and(JOB_REQUEST.DELIVERY_KEY.isNull)
            .and(JOB_REQUEST.TYPE.`in`(filter.map { it.dbValue }))
            .orderBy(JOB_REQUEST.CREATED_AT.asc())

    /** Fills every free worker slot from the queued jobs the worker supports. */
    fun dispatch(): Long {
        var dispatched = 0L
        for (candidate in registry.registeredWorkers()) {
            while (true) {
                val worker = registry.worker(candidate.id) ?: break
                if (worker.availableSlots <= 0) break

                val job = getTaskQuery(worker.supportedJobTypes).fetchOne() ?: break
                val jobId = requireNotNull(job[JOB_REQUEST.ID])
                if (!registry.acquire(worker.id, jobId)) break

                val deliveryKey = UUID.randomUUID().toString()
                val now = OffsetDateTime.now()
                if (!claimJobDelivery(jobId, deliveryKey, worker.id, now)) {
                    registry.release(worker.id, jobId)
                    break
                }

                val request = try {
                    assignmentFactory.build(jobId, deliveryKey, now.plusSeconds(deliveryLeaseSeconds))
                } catch (error: RuntimeException) {
                    failUnassignableJob(jobId, deliveryKey)
                    break
                }

                workerAssignments.assign(worker, request)
                    .subscribe()
                    .with({ result ->
                        if (!result.accepted) {
                            scheduleRetry(jobId, deliveryKey, result.retryAfterSeconds)
                        }
                    }, {
                        scheduleRetry(jobId, deliveryKey, retryAfterSeconds = 5)
                    })
                dispatched++
            }
        }
        return dispatched
    }

    /** Notifies the assigned worker that the job was cancelled, then frees its slot. */
    fun cancelJob(jobId: Long, deliveryKey: String?, reason: String): Boolean {
        val worker = registry.workerForJob(jobId)
        if (worker != null && !deliveryKey.isNullOrBlank()) {
            val request = CancelJobRequest.newBuilder()
                .setJobId(jobId)
                .setDeliveryKey(deliveryKey)
                .setReason(reason)
                .build()
            workerAssignments.cancel(worker, request)
                .subscribe()
                .with({ }, { })
        }
        registry.releaseJob(jobId)
        dispatch()
        return worker != null
    }

    /** Releases the worker slot after a job reaches a terminal state or is cancelled. */
    fun freeWorkerJob(jobId: Long) {
        registry.releaseJob(jobId)
        dispatch()
    }

    fun removeWorker(workerId: String) {
        registry.removeWorker(workerId)
        authenticator.revokeWorker(workerId)
    }

    @Scheduled(every = "30s", concurrentExecution = Scheduled.ConcurrentExecution.SKIP)
    fun removeStaleWorkers() {
        // Heartbeat loss only removes the worker from the dispatch registry.
        // The delivery lease remains authoritative for in-flight work, so a
        // short heartbeat glitch cannot requeue a job that is still running.
        val stale = registry.removeStale(Instant.now(), heartbeatTimeoutSeconds)
        stale.forEach { authenticator.revokeWorker(it.id) }
        if (stale.isNotEmpty()) dispatch()
    }

    @Scheduled(every = "30s", concurrentExecution = Scheduled.ConcurrentExecution.SKIP)
    fun redispatchExpiredLeases() {
        val now = OffsetDateTime.now()
        val expired = dsl.select(
            JOB_REQUEST.ID,
            JOB_REQUEST.USER_ID,
            JOB_REQUEST.EXTERNAL_ID,
            JOB_REQUEST.STATUS,
            JOB_REQUEST.DELIVERY_KEY,
            JOB_REQUEST.DELIVERY_ATTEMPTS,
        )
            .from(JOB_REQUEST)
            .where(JOB_REQUEST.DELETED_AT.isNull)
            .and(JOB_REQUEST.DELIVERY_KEY.isNotNull())
            .and(deliveryExpiresAt.lt(now))
            .and(JOB_REQUEST.STATUS.`in`(nonTerminalStatusValues))
            .fetch()

        expired.forEach { row ->
            requeueOrFail(
                jobId = requireNotNull(row[JOB_REQUEST.ID]),
                deliveryKey = requireNotNull(row[JOB_REQUEST.DELIVERY_KEY]),
                userId = requireNotNull(row[JOB_REQUEST.USER_ID]),
                externalId = requireNotNull(row[JOB_REQUEST.EXTERNAL_ID]),
                status = JobStatus.fromDb(requireNotNull(row[JOB_REQUEST.STATUS])),
                attempts = requireNotNull(row[JOB_REQUEST.DELIVERY_ATTEMPTS]),
            )
        }
        if (expired.isNotEmpty()) dispatch()
    }

    private fun requeueOrFail(
        jobId: Long,
        deliveryKey: String,
        userId: Long,
        externalId: String,
        status: JobStatus,
        attempts: Int,
    ) {
        val nextStatus = if (!JobStatusTransitions.canRetry(status) || attempts >= maxDeliveryAttempts) {
            JobStatus.FAILED
        } else {
            JobStatus.QUEUED
        }
        val updated = dsl.update(JOB_REQUEST)
            .set(JOB_REQUEST.STATUS, nextStatus.dbValue)
            .setNull(JOB_REQUEST.DELIVERY_KEY)
            .setNull(deliveryExpiresAt)
            .setNull(deliveryWorkerId)
            .where(JOB_REQUEST.ID.eq(jobId))
            .and(JOB_REQUEST.STATUS.eq(status.dbValue))
            .and(JOB_REQUEST.DELIVERY_KEY.eq(deliveryKey))
            .and(JOB_REQUEST.DELETED_AT.isNull)
            .execute() == 1
        if (updated) {
            registry.releaseJob(jobId)
            events.publishJob(
                userId,
                JobStatusChange(externalId, nextStatus, OffsetDateTime.now()),
            )
        }
    }

    /**
     * A job that cannot be serialized into an assignment is a permanent server-side
     * data error. Retrying it on every dispatch would spin without a worker ever
     * seeing it, so fail it explicitly instead.
     */
    private fun failUnassignableJob(jobId: Long, deliveryKey: String) {
        val job = dsl.select(JOB_REQUEST.USER_ID, JOB_REQUEST.EXTERNAL_ID)
            .from(JOB_REQUEST)
            .where(JOB_REQUEST.ID.eq(jobId))
            .fetchOne()
            ?: return
        val updated = dsl.update(JOB_REQUEST)
            .set(JOB_REQUEST.STATUS, JobStatus.FAILED.dbValue)
            .setNull(JOB_REQUEST.DELIVERY_KEY)
            .setNull(deliveryExpiresAt)
            .setNull(deliveryWorkerId)
            .where(JOB_REQUEST.ID.eq(jobId))
            .and(JOB_REQUEST.DELIVERY_KEY.eq(deliveryKey))
            .and(JOB_REQUEST.DELETED_AT.isNull)
            .execute() == 1
        if (updated) {
            registry.releaseJob(jobId)
            events.publishJob(
                requireNotNull(job[JOB_REQUEST.USER_ID]),
                JobStatusChange(
                    requireNotNull(job[JOB_REQUEST.EXTERNAL_ID]),
                    JobStatus.FAILED,
                    OffsetDateTime.now(),
                ),
            )
        }
    }

    private fun claimJobDelivery(
        jobId: Long,
        deliveryKey: String,
        workerId: String,
        now: OffsetDateTime,
    ): Boolean =
        dsl.update(JOB_REQUEST)
            .set(JOB_REQUEST.DELIVERY_KEY, deliveryKey)
            .set(JOB_REQUEST.DELIVERY_ATTEMPTS, JOB_REQUEST.DELIVERY_ATTEMPTS.plus(1))
            .set(deliveryExpiresAt, now.plusSeconds(deliveryLeaseSeconds))
            .set(deliveryWorkerId, workerId)
            .where(JOB_REQUEST.ID.eq(jobId))
            .and(JOB_REQUEST.STATUS.eq(JobStatus.QUEUED.dbValue))
            .and(JOB_REQUEST.DELIVERY_KEY.isNull)
            .and(JOB_REQUEST.DELETED_AT.isNull)
            .execute() == 1

    /**
     * Keeps the current delivery key until the retry delay expires. The recovery
     * scheduler then either requeues the job or fails it after max attempts.
     * Keeping the key also lets a worker that accepted the assignment report
     * progress if the API rejected the response path.
     */
    private fun scheduleRetry(jobId: Long, deliveryKey: String, retryAfterSeconds: Int) {
        val delay = retryAfterSeconds.coerceAtLeast(1).toLong()
        dsl.update(JOB_REQUEST)
            .set(deliveryExpiresAt, OffsetDateTime.now().plusSeconds(delay))
            .where(JOB_REQUEST.ID.eq(jobId))
            .and(JOB_REQUEST.DELIVERY_KEY.eq(deliveryKey))
            .and(JOB_REQUEST.STATUS.eq(JobStatus.QUEUED.dbValue))
            .and(JOB_REQUEST.DELETED_AT.isNull)
            .execute()
        registry.releaseJob(jobId)
    }

    private companion object {
        val deliveryExpiresAt = DSL.field(DSL.name("job_request", "delivery_expires_at"), OffsetDateTime::class.java)
        val deliveryWorkerId = DSL.field(DSL.name("job_request", "delivery_worker_id"), String::class.java)
        val nonTerminalStatusValues = JobStatus.entries
            .filterNot { it in JobStatusTransitions.terminal }
            .map(JobStatus::dbValue)
    }
}
