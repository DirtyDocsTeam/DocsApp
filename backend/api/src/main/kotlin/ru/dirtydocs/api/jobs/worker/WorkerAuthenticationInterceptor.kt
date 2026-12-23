package ru.dirtydocs.api.jobs.worker

import io.grpc.ForwardingServerCallListener
import io.grpc.Metadata
import io.grpc.ServerCall
import io.grpc.ServerCallHandler
import io.grpc.ServerInterceptor
import io.grpc.Status
import jakarta.enterprise.context.ApplicationScoped
import ru.dirtydocs.api.workers.CompleteJobRequest
import ru.dirtydocs.api.workers.FailJobRequest
import ru.dirtydocs.api.workers.HeartbeatRequest
import ru.dirtydocs.api.workers.ReportStatusRequest

/**
 * Requires an enrollment token for registration and a session token for every
 * other WorkerControl call. The interceptor is registered only on the control
 * service, so it cannot accidentally protect unrelated gRPC APIs.
 */
@ApplicationScoped
class WorkerAuthenticationInterceptor(
    private val authenticator: WorkerAuthenticator,
) : ServerInterceptor {
    override fun <ReqT : Any, RespT : Any> interceptCall(
        call: ServerCall<ReqT, RespT>,
        headers: Metadata,
        next: ServerCallHandler<ReqT, RespT>,
    ): ServerCall.Listener<ReqT> {
        val method = call.methodDescriptor.fullMethodName
        if (!method.startsWith(CONTROL_SERVICE_PREFIX)) {
            return next.startCall(call, headers)
        }

        val token = bearerToken(headers)
        val session = when (method) {
            "$CONTROL_SERVICE_PREFIX/RegisterWorker" -> null
            else -> authenticator.authenticateSession(token)
        }
        val authorized = when (method) {
            "$CONTROL_SERVICE_PREFIX/RegisterWorker" -> authenticator.authenticateEnrollment(token)
            else -> session != null
        }
        if (!authorized) {
            call.close(
                Status.UNAUTHENTICATED.withDescription("worker authentication required"),
                Metadata(),
            )
            return object : ServerCall.Listener<ReqT>() {}
        }

        val listener = next.startCall(call, headers)
        if (session == null) {
            return listener
        }
        return object : ForwardingServerCallListener.SimpleForwardingServerCallListener<ReqT>(listener) {
            override fun onMessage(message: ReqT) {
                val claimedWorkerId = when (message) {
                    is HeartbeatRequest -> message.workerId
                    is ReportStatusRequest -> message.workerId
                    is CompleteJobRequest -> message.workerId
                    is FailJobRequest -> message.workerId
                    else -> null
                }
                if (claimedWorkerId != null && claimedWorkerId != session.workerId) {
                    call.close(
                        Status.PERMISSION_DENIED.withDescription("worker id does not match session"),
                        Metadata(),
                    )
                    return
                }
                super.onMessage(message)
            }
        }
    }

    private fun bearerToken(headers: Metadata): String? =
        headers.get(AUTHORIZATION)
            ?.takeIf { it.startsWith("Bearer ", ignoreCase = true) }
            ?.substringAfter(' ')
            ?.trim()

    private companion object {
        const val CONTROL_SERVICE_PREFIX = "worker.WorkerControl"
        val AUTHORIZATION: Metadata.Key<String> =
            Metadata.Key.of("authorization", Metadata.ASCII_STRING_MARSHALLER)
    }
}
