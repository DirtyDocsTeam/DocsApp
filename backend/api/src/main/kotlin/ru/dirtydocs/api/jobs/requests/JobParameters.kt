package ru.dirtydocs.api.jobs.requests

import jakarta.json.bind.annotation.JsonbCreator
import kotlinx.serialization.Serializable

@Serializable
data class JobParameters @JsonbCreator constructor(
    val todo: Long
)
