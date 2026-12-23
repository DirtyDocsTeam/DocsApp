package ru.dirtydocs.api.media

interface MediaExpectationGateway {
    fun expectMedia(
        expectationId: String,
        userId: Long,
        jobId: Long,
        fileHash: String,
        expiresAt: String,
        idempotencyKey: String,
    ): Boolean
}
