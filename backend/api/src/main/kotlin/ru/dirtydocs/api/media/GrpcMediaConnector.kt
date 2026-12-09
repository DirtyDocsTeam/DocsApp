package ru.dirtydocs.api.media

import io.quarkus.grpc.GrpcClient
import jakarta.enterprise.context.ApplicationScoped
import kotlinx.coroutines.runBlocking
import ru.dirtydocs.api.media.MediaProto.*

@ApplicationScoped
class GrpcMediaConnector(
    @GrpcClient("media-service") private val stub: MediaServiceGrpcKt.MediaServiceCoroutineStub
) : MediaEvictionGateway,
    MediaExpectationGateway,
    MediaReceiptGateway,
    MediaLocationGateway {

    override fun evict(mediaId: Long, storagePath: String): Boolean = runBlocking {
        val request = EvictMediaRequest.newBuilder()
            .setMediaId(mediaId)
            .setStoragePath(storagePath)
            .build()
        stub.evictMedia(request).deleted
    }

    override fun expectMedia(
        expectationId: String,
        userId: Long,
        jobId: Long,
        fileHash: String,
        expiresAt: String,
        idempotencyKey: String,
    ): Boolean = runBlocking {
        val request = ExpectMediaRequest.newBuilder()
            .setExpectationId(expectationId)
            .setUserId(userId)
            .setJobId(jobId)
            .setFileHash(fileHash)
            .setExpiresAt(expiresAt)
            .setIdempotencyKey(idempotencyKey)
            .build()
        stub.expectMedia(request).accepted
    }

    override fun confirmReceipt(
        expectationId: String,
        userId: Long,
        fileHash: String,
        mimeType: String,
        storagePath: String,
        publicPath: String,
        receiptKey: String,
    ): Boolean = runBlocking {
        val request = ConfirmMediaReceiptRequest.newBuilder()
            .setExpectationId(expectationId)
            .setUserId(userId)
            .setFileHash(fileHash)
            .setMimeType(mimeType)
            .setStoragePath(storagePath)
            .setPublicPath(publicPath)
            .setReceiptKey(receiptKey)
            .build()
        stub.confirmMediaReceipt(request).accepted
    }

    override fun getMediaPath(externalId: String): String? = runBlocking {
        val request = GetMediaPathRequest.newBuilder()
            .setExternalId(externalId)
            .build()
        val response = stub.getMediaPath(request)
        response.storagePath.takeIf { it.isNotBlank() }
    }
}
