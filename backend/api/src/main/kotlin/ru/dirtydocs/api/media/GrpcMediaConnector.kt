package ru.dirtydocs.api.media

import io.quarkus.grpc.GrpcService
import io.smallrye.mutiny.Uni
import jakarta.enterprise.context.ApplicationScoped

/**
 * Internal Main API gRPC boundary used by the S3 Gateway.
 *
 * Gateway authentication belongs to the transport configuration. Receipt input
 * is nevertheless validated before it reaches the durable media lifecycle.
 */
@GrpcService
@ApplicationScoped
class GrpcMediaConnector(
    private val receipts: MediaReceiptService,
    private val locations: MediaStoragePathResolver,
) : MutinyMediaServiceGrpc.MediaServiceImplBase() {
    override fun confirmMediaReceipt(request: ConfirmMediaReceiptRequest): Uni<ConfirmMediaReceiptResponse> {
        val metadataIsValid = request.expectationId.isNotBlank() &&
            request.userId > 0 &&
            request.fileHash.isNotBlank() &&
            request.mimeType.isNotBlank() &&
            request.storagePath.isNotBlank() &&
            request.publicPath.isNotBlank() &&
            request.receiptKey.isNotBlank()
        val accepted = if (!metadataIsValid) {
            false
        } else {
            try {
                receipts.confirmReceipt(
                    userId = request.userId,
                    hash = request.fileHash,
                    mimeType = request.mimeType,
                    storagePath = request.storagePath,
                    publicPath = request.publicPath,
                    receiptKey = request.receiptKey,
                )
                true
            } catch (_: IllegalArgumentException) {
                false
            }
        }
        return Uni.createFrom().item(
            ConfirmMediaReceiptResponse.newBuilder().setAccepted(accepted).build(),
        )
    }

    override fun getMediaPath(request: GetMediaPathRequest): Uni<GetMediaPathResponse> {
        val storagePath = request.externalId.takeIf(String::isNotBlank)?.let(locations::resolve)
        return Uni.createFrom().item(
            GetMediaPathResponse.newBuilder().setStoragePath(storagePath.orEmpty()).build(),
        )
    }
}
