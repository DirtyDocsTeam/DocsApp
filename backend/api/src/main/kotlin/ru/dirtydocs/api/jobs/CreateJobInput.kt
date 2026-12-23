package ru.dirtydocs.api.jobs

import jakarta.json.bind.annotation.JsonbCreator
import org.eclipse.microprofile.graphql.DefaultValue
import ru.dirtydocs.api.jobs.requests.JobParameters
import ru.dirtydocs.api.jobs.requests.JobType

data class CreateJobInput @JsonbCreator constructor(
    val primaryMediaHash: String,
    @param:DefaultValue("[]") val attachmentMediaHashes: List<String> = emptyList(),
    val inputType: String,
    val outputType: String,
    val type: JobType,
    val themeId: Long,
    val parameters: JobParameters,
    val idempotencyKey: String,
)
