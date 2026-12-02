package ru.dirtydocs.api.jobs.worker

import io.grpc.Metadata
import io.grpc.MethodDescriptor
import io.grpc.ServerCall
import io.grpc.ServerCallHandler
import io.grpc.Status
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Test
import org.mockito.ArgumentCaptor
import org.mockito.ArgumentMatchers.any
import org.mockito.Mockito.mock
import org.mockito.Mockito.never
import org.mockito.Mockito.verify
import org.mockito.Mockito.`when`
import java.io.ByteArrayInputStream
import java.io.InputStream

class WorkerAuthenticationInterceptorTest {
    private val authenticator = WorkerAuthenticator("enroll", 3600)
    private val interceptor = WorkerAuthenticationInterceptor(authenticator)

    @Test
    fun acceptsRegistrationWithTheEnrollmentToken() {
        val call = call("worker.WorkerControl/RegisterWorker")
        val next = next(call)
        val headers = headers("enroll")

        interceptor.interceptCall(call, headers, next)

        verify(next).startCall(call, headers)
    }

    @Test
    fun rejectsRegistrationWithoutAToken() {
        val call = call("worker.WorkerControl/RegisterWorker")
        val next = next(call)

        interceptor.interceptCall(call, Metadata(), next)

        verifyRejected(call)
        verify(next, never()).startCall(any<ServerCall<String, String>>(), any<Metadata>())
    }

    @Test
    fun acceptsControlCallsWithASessionToken() {
        val session = authenticator.issueSession("conversion-1")
        val call = call("worker.WorkerControl/Heartbeat")
        val next = next(call)
        val headers = headers(session.token)

        interceptor.interceptCall(call, headers, next)

        verify(next).startCall(call, headers)
    }

    @Test
    fun rejectsControlCallsWithAnEnrollmentToken() {
        val call = call("worker.WorkerControl/Heartbeat")
        val next = next(call)

        interceptor.interceptCall(call, headers("enroll"), next)

        verifyRejected(call)
    }

    @Test
    fun ignoresUnrelatedServiceMethods() {
        val call = call("media.MediaService/GetMediaPath")
        val next = next(call)
        val headers = Metadata()

        interceptor.interceptCall(call, headers, next)

        verify(next).startCall(call, headers)
    }

    private fun verifyRejected(call: ServerCall<String, String>) {
        val status = ArgumentCaptor.forClass(Status::class.java)
        verify(call).close(status.capture(), any(Metadata::class.java))
        assertEquals(Status.Code.UNAUTHENTICATED, status.value.code)
    }

    @Suppress("UNCHECKED_CAST")
    private fun call(method: String): ServerCall<String, String> =
        mock(ServerCall::class.java).also {
            `when`(it.methodDescriptor).thenReturn(descriptor(method))
        } as ServerCall<String, String>

    @Suppress("UNCHECKED_CAST")
    private fun next(call: ServerCall<String, String>): ServerCallHandler<String, String> =
        mock(ServerCallHandler::class.java).also {
            `when`(it.startCall(any(), any())).thenReturn(object : ServerCall.Listener<String>() {})
        } as ServerCallHandler<String, String>

    private fun headers(token: String): Metadata =
        Metadata().apply {
            put(
                Metadata.Key.of("authorization", Metadata.ASCII_STRING_MARSHALLER),
                "Bearer $token",
            )
        }

    private fun descriptor(method: String): MethodDescriptor<String, String> =
        MethodDescriptor.newBuilder<String, String>()
            .setType(MethodDescriptor.MethodType.UNARY)
            .setFullMethodName(method)
            .setRequestMarshaller(marshaller)
            .setResponseMarshaller(marshaller)
            .build()

    private val marshaller = object : MethodDescriptor.Marshaller<String> {
        override fun stream(value: String): InputStream = ByteArrayInputStream(value.toByteArray())

        override fun parse(stream: InputStream): String = stream.readBytes().toString(Charsets.UTF_8)
    }
}
