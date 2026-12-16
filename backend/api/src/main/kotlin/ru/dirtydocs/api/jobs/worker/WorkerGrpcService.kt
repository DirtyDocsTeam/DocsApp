package ru.dirtydocs.api.jobs.worker

import io.grpc.Status
import io.quarkus.grpc.GrpcService
import io.quarkus.grpc.RegisterInterceptor
import io.smallrye.common.annotation.Blocking
import io.smallrye.mutiny.Uni
import org.eclipse.microprofile.config.inject.ConfigProperty
import ru.dirtydocs.api.jobs.JobStatusService
import ru.dirtydocs.api.jobs.requests.JobStatus as DomainJobStatus
import ru.dirtydocs.api.jobs.requests.JobType as DomainJobType
import ru.dirtydocs.api.workers.CompleteJobRequest
import ru.dirtydocs.api.workers.CompleteJobResponse
import ru.dirtydocs.api.workers.FailJobRequest
import ru.dirtydocs.api.workers.FailJobResponse
import ru.dirtydocs.api.workers.HeartbeatRequest
import ru.dirtydocs.api.workers.HeartbeatResponse
import ru.dirtydocs.api.workers.JobStatus as ProtoJobStatus
import ru.dirtydocs.api.workers.JobType as ProtoJobType
import ru.dirtydocs.api.workers.MutinyWorkerControlGrpc
import ru.dirtydocs.api.workers.RegisterWorkerRequest
import ru.dirtydocs.api.workers.RegisterWorkerResponse
import ru.dirtydocs.api.workers.ReportStatusRequest
import ru.dirtydocs.api.workers.ReportStatusResponse

/** Receives worker registration, progress, completion, and failure reports. */
@GrpcService
@RegisterInterceptor(WorkerAuthenticationInterceptor::class)
class WorkerGrpcService(
    private val jobStatuses: JobStatusService,
    private val execution: JobExecutionService,
    private val completion: JobCompletionService,
    private val authenticator: WorkerAuthenticator,
    @ConfigProperty(
        name = "docsapp.workers.heartbeat-interval-seconds",
        defaultValue = WorkerDefaults.HEARTBEAT_INTERVAL_SECONDS,
    )
    private val heartbeatIntervalSeconds: Int,
) : MutinyWorkerControlGrpc.WorkerControlImplBase() {

    @Blocking
    override fun registerWorker(request: RegisterWorkerRequest): Uni<RegisterWorkerResponse> {
        val supportedTypes = request.supportedJobTypesList.mapNotNull(::domainJobType)
        val capacity = if (request.capacity == 0) 1 else request.capacity
        val accepted = request.workerId.isNotBlank() &&
            request.workerId.length <= 128 &&
            request.instanceId.isNotBlank() &&
            request.instanceId.length <= 128 &&
            request.host.matches(hostPattern) &&
            request.port in 1..65535 &&
            capacity in 1..64 &&
            supportedTypes.isNotEmpty() &&
            supportedTypes.size == request.supportedJobTypesCount

        val session = if (accepted) {
            val issued = authenticator.issueSession(request.workerId)
            execution.registerWorker(
                workerId = request.workerId,
                instanceId = request.instanceId,
                host = request.host,
                port = request.port,
                supportedJobTypes = supportedTypes.toSet(),
                capacity = capacity,
            )
            issued
        } else {
            null
        }
        return Uni.createFrom().item(
            RegisterWorkerResponse.newBuilder()
                .setAccepted(accepted)
                .setHeartbeatIntervalSeconds(heartbeatIntervalSeconds)
                .apply {
                    if (session != null) {
                        setSessionToken(session.token)
                        setSessionTtlSeconds(session.ttlSeconds.toInt())
                    } else {
                        setRejectionReason("invalid worker registration")
                    }
                }
                .build(),
        )
    }

    @Blocking
    override fun heartbeat(request: HeartbeatRequest): Uni<HeartbeatResponse> {
        val accepted = request.workerId.isNotBlank() && execution.heartbeat(request.workerId)
        return Uni.createFrom().item(
            HeartbeatResponse.newBuilder()
                .setAccepted(accepted)
                .setHeartbeatIntervalSeconds(heartbeatIntervalSeconds)
                .setShouldReregister(!accepted)
                .build(),
        )
    }

    @Blocking
    override fun reportStatus(request: ReportStatusRequest): Uni<ReportStatusResponse> {
        val status = domainStatus(request.status)
        val accepted = request.jobId > 0 &&
            request.deliveryKey.isNotBlank() &&
            status != null &&
            status in progressStatuses &&
            jobStatuses.announce(request.jobId, status, request.deliveryKey)
        return Uni.createFrom().item(
            ReportStatusResponse.newBuilder()
                .setAccepted(accepted)
                .apply {
                    if (!accepted) setRejectionReason("status report was rejected")
                }
                .build(),
        )
    }

    @Blocking
    override fun completeJob(request: CompleteJobRequest): Uni<CompleteJobResponse> {
        val outcome = try {
            completion.complete(
                jobId = request.jobId,
                deliveryKey = request.deliveryKey,
                result = request.result,
                diagnostics = request.diagnosticsList,
            )
        } catch (error: IllegalArgumentException) {
            CompletionOutcome(false, rejectionReason = "invalid completion request")
        } catch (error: IllegalStateException) {
            CompletionOutcome(false, rejectionReason = "completion conflict")
        } catch (error: Exception) {
            throw Status.UNAVAILABLE
                .withDescription("worker control temporarily unavailable")
                .asRuntimeException()
        }
        return Uni.createFrom().item(
            CompleteJobResponse.newBuilder()
                .setAccepted(outcome.accepted)
                .apply {
                    outcome.resultExternalId?.let(::setResultExternalId)
                    outcome.rejectionReason?.let(::setRejectionReason)
                }
                .build(),
        )
    }

    @Blocking
    override fun failJob(request: FailJobRequest): Uni<FailJobResponse> {
        val outcome = try {
            completion.fail(
                jobId = request.jobId,
                deliveryKey = request.deliveryKey,
                retryable = request.retryable,
                errorCode = request.errorCode.ifBlank { "WORKER_FAILED" },
                errorMessage = request.errorMessage,
                validationFailed = request.validationFailed,
                diagnostics = request.diagnosticsList,
            )
        } catch (error: IllegalArgumentException) {
            FailureOutcome(false, rejectionReason = "invalid failure report")
        } catch (error: IllegalStateException) {
            FailureOutcome(false, rejectionReason = "failure conflict")
        } catch (error: Exception) {
            throw Status.UNAVAILABLE
                .withDescription("worker control temporarily unavailable")
                .asRuntimeException()
        }
        return Uni.createFrom().item(
            FailJobResponse.newBuilder()
                .setAccepted(outcome.accepted)
                .setRetryScheduled(outcome.retryScheduled)
                .apply {
                    outcome.rejectionReason?.let(::setRejectionReason)
                }
                .build(),
        )
    }

    private fun domainJobType(value: ProtoJobType): DomainJobType? =
        when (value) {
            ProtoJobType.JOB_TYPE_CONVERSION -> DomainJobType.CONVERSION
            ProtoJobType.JOB_TYPE_VALIDATION -> DomainJobType.VALIDATION
            ProtoJobType.JOB_TYPE_TEMPLATING -> DomainJobType.TEMPLATING
            else -> null
        }

    private companion object {
        val hostPattern = Regex("^[A-Za-z0-9.-]{1,253}$")
        val progressStatuses = setOf(
            DomainJobStatus.PROCESSING,
            DomainJobStatus.PARSING,
            DomainJobStatus.RENDERING,
            DomainJobStatus.BUILDING,
            DomainJobStatus.VALIDATION,
        )
    }

    private fun domainStatus(value: ProtoJobStatus): DomainJobStatus? =
        when (value) {
            ProtoJobStatus.JOB_STATUS_WAITING_FOR_MEDIA -> DomainJobStatus.WAITING_FOR_MEDIA
            ProtoJobStatus.JOB_STATUS_QUEUED -> DomainJobStatus.QUEUED
            ProtoJobStatus.JOB_STATUS_PROCESSING -> DomainJobStatus.PROCESSING
            ProtoJobStatus.JOB_STATUS_PARSING -> DomainJobStatus.PARSING
            ProtoJobStatus.JOB_STATUS_RENDERING -> DomainJobStatus.RENDERING
            ProtoJobStatus.JOB_STATUS_BUILDING -> DomainJobStatus.BUILDING
            ProtoJobStatus.JOB_STATUS_VALIDATION -> DomainJobStatus.VALIDATION
            ProtoJobStatus.JOB_STATUS_COMPLETED -> DomainJobStatus.COMPLETED
            ProtoJobStatus.JOB_STATUS_COMPLETED_WITH_WARNINGS -> DomainJobStatus.COMPLETED_WITH_WARNINGS
            ProtoJobStatus.JOB_STATUS_FAILED -> DomainJobStatus.FAILED
            ProtoJobStatus.JOB_STATUS_VALIDATION_FAILED -> DomainJobStatus.VALIDATION_FAILED
            ProtoJobStatus.JOB_STATUS_CANCELLED -> DomainJobStatus.CANCELLED
            else -> null
        }
}
