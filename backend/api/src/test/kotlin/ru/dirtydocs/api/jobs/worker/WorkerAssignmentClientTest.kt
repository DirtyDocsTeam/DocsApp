package ru.dirtydocs.api.jobs.worker

import io.grpc.Metadata
import io.grpc.ServerBuilder
import io.grpc.ServerCall
import io.grpc.ServerCallHandler
import io.grpc.ServerInterceptor
import io.grpc.ServerInterceptors
import io.grpc.stub.StreamObserver
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import ru.dirtydocs.api.jobs.requests.JobType
import ru.dirtydocs.api.workers.AssignJobRequest
import ru.dirtydocs.api.workers.AssignJobResponse
import ru.dirtydocs.api.workers.CancelJobRequest
import ru.dirtydocs.api.workers.CancelJobResponse
import ru.dirtydocs.api.workers.WorkerExecutionGrpc

class WorkerAssignmentClientTest {
    @Test
    fun sendsAnAssignmentToTheAnnouncedEndpoint() {
        val received = mutableListOf<AssignJobRequest>()
        val workerService = object : WorkerExecutionGrpc.WorkerExecutionImplBase() {
            override fun assignJob(
                request: AssignJobRequest,
                responseObserver: StreamObserver<AssignJobResponse>,
            ) {
                received += request
                responseObserver.onNext(AssignJobResponse.newBuilder().setAccepted(true).build())
                responseObserver.onCompleted()
            }
        }
        val server = ServerBuilder.forPort(0).addService(workerService).build().start()
        try {
            val worker = RegisteredWorker(
                id = "conversion-1",
                instanceId = "instance-1",
                host = "127.0.0.1",
                port = server.port,
                supportedJobTypes = setOf(JobType.CONVERSION),
                capacity = 1,
                registeredAt = java.time.Instant.now(),
                lastSeen = java.time.Instant.now(),
                activeJobs = emptySet(),
            )
            val request = AssignJobRequest.newBuilder()
                .setJobId(42)
                .setJobExternalId("job-external")
                .setDeliveryKey("delivery")
                .build()

            val accepted = WorkerAssignmentClient(
                tlsEnabled = false,
                timeoutSeconds = 5,
                dispatchToken = "",
            )
                .assign(worker, request)
                .await()
                .indefinitely()

            assertTrue(accepted.accepted)
            assertEquals(listOf(request), received)
        } finally {
            server.shutdownNow()
        }
    }

    @Test
    fun attachesTheDispatchTokenToTheAssignment() {
        var authorization: String? = null
        val authInterceptor = object : ServerInterceptor {
            override fun <ReqT : Any, RespT : Any> interceptCall(
                call: ServerCall<ReqT, RespT>,
                headers: Metadata,
                next: ServerCallHandler<ReqT, RespT>,
            ): ServerCall.Listener<ReqT> {
                authorization = headers.get(
                    Metadata.Key.of("authorization", Metadata.ASCII_STRING_MARSHALLER),
                )
                return next.startCall(call, headers)
            }
        }
        val workerService = object : WorkerExecutionGrpc.WorkerExecutionImplBase() {
            override fun assignJob(
                request: AssignJobRequest,
                responseObserver: StreamObserver<AssignJobResponse>,
            ) {
                responseObserver.onNext(AssignJobResponse.newBuilder().setAccepted(true).build())
                responseObserver.onCompleted()
            }
        }
        val server = ServerBuilder.forPort(0)
            .addService(ServerInterceptors.intercept(workerService, authInterceptor))
            .build()
            .start()
        try {
            val worker = RegisteredWorker(
                id = "conversion-1",
                instanceId = "instance-1",
                host = "127.0.0.1",
                port = server.port,
                supportedJobTypes = setOf(JobType.CONVERSION),
                capacity = 1,
                registeredAt = java.time.Instant.now(),
                lastSeen = java.time.Instant.now(),
                activeJobs = emptySet(),
            )
            val request = AssignJobRequest.newBuilder()
                .setJobId(42)
                .setDeliveryKey("delivery")
                .build()

            WorkerAssignmentClient(
                tlsEnabled = false,
                timeoutSeconds = 5,
                dispatchToken = "dispatch-secret",
            ).assign(worker, request).await().indefinitely()

            assertEquals("Bearer dispatch-secret", authorization)
        } finally {
            server.shutdownNow()
        }
    }

    @Test
    fun sendsACancellationToTheAnnouncedEndpoint() {
        val received = mutableListOf<CancelJobRequest>()
        val workerService = object : WorkerExecutionGrpc.WorkerExecutionImplBase() {
            override fun cancelJob(
                request: CancelJobRequest,
                responseObserver: StreamObserver<CancelJobResponse>,
            ) {
                received += request
                responseObserver.onNext(CancelJobResponse.newBuilder().setAccepted(true).build())
                responseObserver.onCompleted()
            }
        }
        val server = ServerBuilder.forPort(0).addService(workerService).build().start()
        try {
            val worker = RegisteredWorker(
                id = "conversion-1",
                instanceId = "instance-1",
                host = "127.0.0.1",
                port = server.port,
                supportedJobTypes = setOf(JobType.CONVERSION),
                capacity = 1,
                registeredAt = java.time.Instant.now(),
                lastSeen = java.time.Instant.now(),
                activeJobs = emptySet(),
            )
            val request = CancelJobRequest.newBuilder()
                .setJobId(42)
                .setDeliveryKey("delivery")
                .setReason("job deleted")
                .build()

            val accepted = WorkerAssignmentClient(
                tlsEnabled = false,
                timeoutSeconds = 5,
                dispatchToken = "",
            )
                .cancel(worker, request)
                .await()
                .indefinitely()

            assertTrue(accepted)
            assertEquals(listOf(request), received)
        } finally {
            server.shutdownNow()
        }
    }
}
