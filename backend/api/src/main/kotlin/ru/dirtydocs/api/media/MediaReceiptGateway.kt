package ru.dirtydocs.api.media

interface MediaReceiptGateway {
    fun confirmReceipt(
        expectationId: String,
        userId: Long,
        fileHash: String,
        mimeType: String,
        storagePath: String,
        publicPath: String,
        receiptKey: String,
    ): Boolean
}
