package ru.dirtydocs.api.jobs.worker

/**
 * Default values referenced by @ConfigProperty annotations.
 *
 * Each property is declared by its @ConfigProperty annotation; this object
 * keeps the default values in one place so they are not copied between classes.
 */
object WorkerDefaults {
    const val HEARTBEAT_INTERVAL_SECONDS = "30"
    const val HEARTBEAT_TIMEOUT_SECONDS = "120"
    const val ASSIGNMENT_TIMEOUT_SECONDS = "10"
    const val DELIVERY_LEASE_SECONDS = "900"
    const val MAX_DELIVERY_ATTEMPTS = "3"
    const val SESSION_TTL_SECONDS = "3600"
    const val TLS_ENABLED = "false"
}
