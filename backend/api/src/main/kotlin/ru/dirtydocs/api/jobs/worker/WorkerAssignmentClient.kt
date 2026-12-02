package ru.dirtydocs.api.jobs.worker

import io.grpc.ClientInterceptors
import io.grpc.ManagedChannel
import io.grpc.ManagedChannelBuilder
import io.grpc.Metadata
import io.grpc.stub.MetadataUtils
import io.smallrye.mutiny.Uni
import jakarta.enterprise.context.ApplicationScoped
import jakarta.inject.Inject
import org.eclipse.microprofile.config.inject.ConfigProperty
import ru.dirtydocs.api.workers.AssignJobRequest
import ru.dirtydocs.api.workers.CancelJobRequest
import ru.dirtydocs.api.workers.MutinyWorkerExecutionGrpc
import java.util.concurrent.TimeUnit

/**
 * Sends assignments and cancellations to a worker endpoint announced through [WorkerRegistry].
 *
 * Transport security is deliberately configurable: production must enable it and
 * terminate worker identity with mTLS, while local development may use plaintext.
 * The dispatch token authenticates the API to the worker at the application layer.
 */
@ApplicationScoped
class WorkerAssignmentClient @Inject constructor(
    @ConfigProperty(
        name = "docsapp.workers.tls-enabled",
        defaultValue = WorkerDefaults.TLS_ENABLED,
    )
    private val tlsEnabled: Boolean = false,
    @ConfigProperty(
        name = "docsapp.workers.assignment-timeout-seconds",
        defaultValue = WorkerDefaults.ASSIGNMENT_TIMEOUT_SECONDS,
    )
    private val timeoutSeconds: Long = 10,
    @ConfigProperty(name = "docsapp.workers.dispatch-token", defaultValue = "")
    private val dispatchToken: String,
) {
    fun assign(worker: RegisteredWorker, request: AssignJobRequest): Uni<AssignmentAttempt> {
        val channel = channel(worker)
        return stub(channel)
            .withDeadlineAfter(timeoutSeconds, TimeUnit.SECONDS)
            .assignJob(request)
            .onItem()
            .transform {
                AssignmentAttempt(
                    accepted = it.accepted,
                    retryAfterSeconds = it.retryAfterSeconds,
                    rejectionReason = it.rejectionReason,
                )
            }
            .onFailure()
            .recoverWithItem(AssignmentAttempt(false, retryAfterSeconds = 5, rejectionReason = "assignment transport error"))
            .onTermination()
            .invoke(channel::shutdown)
    }

    fun cancel(worker: RegisteredWorker, request: CancelJobRequest): Uni<Boolean> {
        val channel = channel(worker)
        return stub(channel)
            .withDeadlineAfter(timeoutSeconds, TimeUnit.SECONDS)
            .cancelJob(request)
            .onItem()
            .transform { it.accepted }
            .onFailure()
            .recoverWithItem(false)
            .onTermination()
            .invoke(channel::shutdown)
    }

    private fun stub(channel: ManagedChannel) =
        if (dispatchToken.isBlank()) {
            MutinyWorkerExecutionGrpc.newMutinyStub(channel)
        } else {
            MutinyWorkerExecutionGrpc.newMutinyStub(
                ClientInterceptors.intercept(
                    channel,
                    MetadataUtils.newAttachHeadersInterceptor(authorizationHeaders()),
                ),
            )
        }

    private fun authorizationHeaders(): Metadata {
        val headers = Metadata()
        headers.put(AUTHORIZATION, "Bearer $dispatchToken")
        return headers
    }

    private fun channel(worker: RegisteredWorker): ManagedChannel {
        val builder = ManagedChannelBuilder.forAddress(worker.host, worker.port)
        if (tlsEnabled) {
            builder.useTransportSecurity()
        } else {
            builder.usePlaintext()
        }
        return builder.build()
    }

    private companion object {
        val AUTHORIZATION: Metadata.Key<String> =
            Metadata.Key.of("authorization", Metadata.ASCII_STRING_MARSHALLER)
    }
}

data class AssignmentAttempt(
    val accepted: Boolean,
    val retryAfterSeconds: Int = 0,
    val rejectionReason: String? = null,
)
