package ru.dirtydocs.api.media

import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.mockito.Mockito.doThrow
import org.mockito.Mockito.mock
import org.mockito.Mockito.verify
import org.mockito.Mockito.verifyNoInteractions
import org.mockito.Mockito.`when`

class GrpcMediaConnectorTest {
    @Test
    fun forwardsValidGatewayReceiptToTheMediaLifecycle() {
        val receipts = mock(MediaReceiptService::class.java)
        val locations = mock(MediaStoragePathResolver::class.java)
        val response = GrpcMediaConnector(receipts, locations).confirmMediaReceipt(
            ConfirmMediaReceiptRequest.newBuilder()
                .setExpectationId("42")
                .setUserId(7)
                .setFileHash("hash")
                .setMimeType("application/pdf")
                .setStoragePath("jobs/7/input.pdf")
                .setPublicPath("object-id")
                .setReceiptKey("receipt")
                .build(),
        ).await().indefinitely()

        assertTrue(response.accepted)
        verify(receipts).confirmReceipt(
            userId = 7,
            hash = "hash",
            mimeType = "application/pdf",
            storagePath = "jobs/7/input.pdf",
            publicPath = "object-id",
            receiptKey = "receipt",
        )
    }

    @Test
    fun rejectsReceiptWithoutRequiredMetadata() {
        val receipts = mock(MediaReceiptService::class.java)
        val locations = mock(MediaStoragePathResolver::class.java)
        val response = GrpcMediaConnector(receipts, locations).confirmMediaReceipt(
            ConfirmMediaReceiptRequest.newBuilder()
                .setExpectationId("42")
                .setUserId(7)
                .setFileHash("hash")
                .build(),
        ).await().indefinitely()

        assertFalse(response.accepted)
        verifyNoInteractions(receipts)
    }

    @Test
    fun rejectsReceiptThatDoesNotMatchAnExpectedMedia() {
        val receipts = mock(MediaReceiptService::class.java)
        val locations = mock(MediaStoragePathResolver::class.java)
        doThrow(IllegalArgumentException("Media receipt was not expected"))
            .`when`(receipts)
            .confirmReceipt(7, "hash", "application/pdf", "jobs/7/input.pdf", "object-id", "receipt")

        val response = GrpcMediaConnector(receipts, locations).confirmMediaReceipt(
            ConfirmMediaReceiptRequest.newBuilder()
                .setExpectationId("42")
                .setUserId(7)
                .setFileHash("hash")
                .setMimeType("application/pdf")
                .setStoragePath("jobs/7/input.pdf")
                .setPublicPath("object-id")
                .setReceiptKey("receipt")
                .build(),
        ).await().indefinitely()

        assertFalse(response.accepted)
    }

    @Test
    fun returnsResolvedStoragePathForGatewayObjectId() {
        val receipts = mock(MediaReceiptService::class.java)
        val locations = mock(MediaStoragePathResolver::class.java)
        `when`(locations.resolve("object-id")).thenReturn("jobs/7/input.pdf")

        val response = GrpcMediaConnector(receipts, locations).getMediaPath(
            GetMediaPathRequest.newBuilder().setExternalId("object-id").build(),
        ).await().indefinitely()

        assertEquals("jobs/7/input.pdf", response.storagePath)
    }
}
