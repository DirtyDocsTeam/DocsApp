package ru.dirtydocs.api.media

interface MediaLocationGateway {
    fun getMediaPath(externalId: String): String?
}
