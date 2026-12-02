package ru.dirtydocs.api.jobs.worker

import io.quarkus.grpc.RegisterInterceptor
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertNotNull
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.mockito.Mockito.mock
import org.mockito.Mockito.verify
import org.mockito.Mockito.verifyNoInteractions
import org.mockito.Mockito.`when`
import ru.dirtydocs.api.jobs.JobStatusService
import ru.dirtydocs.api.jobs.requests.JobStatus as DomainJobStatus
import ru.dirtydocs.api.jobs.requests.JobType
import ru.dirtydocs.api.workers.Artifact
import ru.dirtydocs.api.workers.CompleteJobRequest
import ru.dirtydocs.api.workers.FailJobRequest
import ru.dirtydocs.api.workers.HeartbeatRequest
import ru.dirtydocs.api.workers.JobStatus as ProtoJobStatus
import ru.dirtydocs.api.workers.JobType as ProtoJobType
import ru.dirtydocs.api.workers.RegisterWorkerRequest
import ru.dirtydocs.api.workers.ReportStatusRequest

class WorkerGrpcServiceTest {
    private val statuses: JobStatusService = mock(JobStatusService::class.java)
    private val execution: JobExecutionService = mock(JobExecutionService::class.java)
    private val completion: JobCompletionService = mock(JobCompletionService::class.java)
    private val authenticator: WorkerAuthenticator = mock(WorkerAuthenticator::class.java)
    private val service = WorkerGrpcService(statuses, execution, completion, authenticator, 30)

    @Test
    fun protectsTheControlServiceWithWorkerAuthentication() {
        val annotation = WorkerGrpcService::class.java.getAnnotation(RegisterInterceptor::class.java)

        assertNotNull(annotation)
        assertTrue(annotation.value.toString().contains("WorkerAuthenticationInterceptor"))
    }

    @Test
    fun registersAValidWorker() {
        `when`(authenticator.issueSession("conversion-1"))
            .thenReturn(IssuedSession("session-token", 3600))
        val response = service.registerWorker(
            RegisterWorkerRequest.newBuilder()
                .setWorkerId("conversion-1")
                .setInstanceId("instance-1")
                .setHost("worker.internal")
                .setPort(9000)
                .addSupportedJobTypes(ProtoJobType.JOB_TYPE_CONVERSION)
                .setCapacity(2)
                .build(),
        ).await().indefinitely()

        assertTrue(response.accepted)
        assertEquals(30, response.heartbeatIntervalSeconds)
        assertEquals("session-token", response.sessionToken)
        assertEquals(3600, response.sessionTtlSeconds)
        verify(authenticator).issueSession("conversion-1")
        verify(execution).registerWorker(
            "conversion-1",
            "instance-1",
            "worker.internal",
            9000,
            setOf(JobType.CONVERSION),
            2,
        )
    }

    @Test
    fun rejectsWorkerRegistrationWithoutAReachableEndpoint() {
        val response = service.registerWorker(
            RegisterWorkerRequest.newBuilder()
                .setWorkerId("conversion-1")
                .setHost("worker.internal")
                .addSupportedJobTypes(ProtoJobType.JOB_TYPE_CONVERSION)
                .build(),
        ).await().indefinitely()

        assertFalse(response.accepted)
        verifyNoInteractions(execution)
    }

    @Test
    fun rejectsWorkerRegistrationWithAnInvalidHost() {
        val response = service.registerWorker(
            RegisterWorkerRequest.newBuilder()
                .setWorkerId("conversion-1")
                .setHost("http://worker.internal")
                .setPort(9000)
                .addSupportedJobTypes(ProtoJobType.JOB_TYPE_CONVERSION)
                .build(),
        ).await().indefinitely()

        assertFalse(response.accepted)
        verifyNoInteractions(execution)
    }

    @Test
    fun rejectsWorkerRegistrationWithAnUnknownJobType() {
        val response = service.registerWorker(
            RegisterWorkerRequest.newBuilder()
                .setWorkerId("conversion-1")
                .setHost("worker.internal")
                .setPort(9000)
                .addSupportedJobTypes(ProtoJobType.JOB_TYPE_UNSPECIFIED)
                .build(),
        ).await().indefinitely()

        assertFalse(response.accepted)
        verifyNoInteractions(execution)
    }

    @Test
    fun forwardsAHeartbeat() {
        `when`(execution.heartbeat("conversion-1")).thenReturn(true)

        val response = service.heartbeat(
            HeartbeatRequest.newBuilder().setWorkerId("conversion-1").build(),
        ).await().indefinitely()

        assertTrue(response.accepted)
        assertFalse(response.shouldReregister)
        verify(execution).heartbeat("conversion-1")
    }

    @Test
    fun asksAnUnknownWorkerToRegisterAgain() {
        `when`(execution.heartbeat("unknown")).thenReturn(false)

        val response = service.heartbeat(
            HeartbeatRequest.newBuilder().setWorkerId("unknown").build(),
        ).await().indefinitely()

        assertFalse(response.accepted)
        assertTrue(response.shouldReregister)
    }

    @Test
    fun forwardsAValidStatusReport() {
        `when`(statuses.announce(42, DomainJobStatus.PARSING, "delivery")).thenReturn(true)

        val response = service.reportStatus(
            ReportStatusRequest.newBuilder()
                .setJobId(42)
                .setDeliveryKey("delivery")
                .setStatus(ProtoJobStatus.JOB_STATUS_PARSING)
                .build(),
        ).await().indefinitely()

        assertTrue(response.accepted)
        verify(statuses).announce(42, DomainJobStatus.PARSING, "delivery")
    }

    @Test
    fun rejectsAnUnknownStatusWithoutCallingTheJobService() {
        val response = service.reportStatus(
            ReportStatusRequest.newBuilder()
                .setJobId(42)
                .setDeliveryKey("delivery")
                .setStatus(ProtoJobStatus.JOB_STATUS_UNSPECIFIED)
                .build(),
        ).await().indefinitely()

        assertFalse(response.accepted)
        verifyNoInteractions(statuses)
    }

    @Test
    fun forwardsACompletionReport() {
        `when`(completion.complete(42, "delivery", Artifact.getDefaultInstance(), emptyList()))
            .thenReturn(CompletionOutcome(true, resultExternalId = "result-1"))

        val response = service.completeJob(
            CompleteJobRequest.newBuilder()
                .setJobId(42)
                .setDeliveryKey("delivery")
                .setResult(Artifact.getDefaultInstance())
                .build(),
        ).await().indefinitely()

        assertTrue(response.accepted)
        assertEquals("result-1", response.resultExternalId)
        verify(completion).complete(42, "delivery", Artifact.getDefaultInstance(), emptyList())
    }

    @Test
    fun forwardsAFailureReport() {
        `when`(completion.fail(42, "delivery", true, "WORKER_FAILED", "boom", false, emptyList()))
            .thenReturn(FailureOutcome(true, retryScheduled = true))

        val response = service.failJob(
            FailJobRequest.newBuilder()
                .setJobId(42)
                .setDeliveryKey("delivery")
                .setRetryable(true)
                .setErrorMessage("boom")
                .build(),
        ).await().indefinitely()

        assertTrue(response.accepted)
        assertTrue(response.retryScheduled)
        verify(completion).fail(42, "delivery", true, "WORKER_FAILED", "boom", false, emptyList())
    }
}
