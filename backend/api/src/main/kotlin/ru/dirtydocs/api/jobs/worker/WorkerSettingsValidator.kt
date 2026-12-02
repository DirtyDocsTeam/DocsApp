package ru.dirtydocs.api.jobs.worker

import io.quarkus.runtime.LaunchMode
import io.quarkus.runtime.StartupEvent
import jakarta.enterprise.context.ApplicationScoped
import jakarta.enterprise.event.Observes
import org.eclipse.microprofile.config.inject.ConfigProperty

/**
 * Validates cross-property constraints and security requirements at startup.
 *
 * Bean Validation cannot express relationships such as "heartbeat timeout must
 * be greater than heartbeat interval", so these checks are explicit.
 */
@ApplicationScoped
class WorkerSettingsValidator(
    @ConfigProperty(
        name = "docsapp.workers.heartbeat-interval-seconds",
        defaultValue = WorkerDefaults.HEARTBEAT_INTERVAL_SECONDS,
    )
    private val heartbeatIntervalSeconds: Long,
    @ConfigProperty(
        name = "docsapp.workers.heartbeat-timeout-seconds",
        defaultValue = WorkerDefaults.HEARTBEAT_TIMEOUT_SECONDS,
    )
    private val heartbeatTimeoutSeconds: Long,
    @ConfigProperty(
        name = "docsapp.workers.session-ttl-seconds",
        defaultValue = WorkerDefaults.SESSION_TTL_SECONDS,
    )
    private val sessionTtlSeconds: Long,
    @ConfigProperty(
        name = "docsapp.workers.delivery-lease-seconds",
        defaultValue = WorkerDefaults.DELIVERY_LEASE_SECONDS,
    )
    private val deliveryLeaseSeconds: Long,
    @ConfigProperty(
        name = "docsapp.workers.assignment-timeout-seconds",
        defaultValue = WorkerDefaults.ASSIGNMENT_TIMEOUT_SECONDS,
    )
    private val assignmentTimeoutSeconds: Long,
    @ConfigProperty(
        name = "docsapp.workers.max-delivery-attempts",
        defaultValue = WorkerDefaults.MAX_DELIVERY_ATTEMPTS,
    )
    private val maxDeliveryAttempts: Int,
    @ConfigProperty(
        name = "docsapp.workers.tls-enabled",
        defaultValue = WorkerDefaults.TLS_ENABLED,
    )
    private val tlsEnabled: Boolean,
    @ConfigProperty(name = "docsapp.workers.enrollment-token", defaultValue = "")
    private val enrollmentToken: String,
    @ConfigProperty(name = "docsapp.workers.dispatch-token", defaultValue = "")
    private val dispatchToken: String,
) {
    fun validate(@Observes event: StartupEvent) {
        if (heartbeatIntervalSeconds <= 0) {
            throw IllegalStateException("docsapp.workers.heartbeat-interval-seconds must be positive.")
        }
        if (heartbeatTimeoutSeconds <= heartbeatIntervalSeconds) {
            throw IllegalStateException(
                "docsapp.workers.heartbeat-timeout-seconds must be greater than heartbeat-interval-seconds.",
            )
        }
        if (sessionTtlSeconds <= heartbeatIntervalSeconds) {
            throw IllegalStateException(
                "docsapp.workers.session-ttl-seconds must be greater than heartbeat-interval-seconds.",
            )
        }
        if (deliveryLeaseSeconds <= assignmentTimeoutSeconds) {
            throw IllegalStateException(
                "docsapp.workers.delivery-lease-seconds must be greater than assignment-timeout-seconds.",
            )
        }
        if (maxDeliveryAttempts < 1) {
            throw IllegalStateException("docsapp.workers.max-delivery-attempts must be at least 1.")
        }
        if (enrollmentToken.isBlank()) {
            throw IllegalStateException(
                "docsapp.workers.enrollment-token is required. Set DOCSAPP_WORKERS_ENROLLMENT_TOKEN.",
            )
        }
        if (dispatchToken.isBlank()) {
            throw IllegalStateException(
                "docsapp.workers.dispatch-token is required. Set DOCSAPP_WORKERS_DISPATCH_TOKEN.",
            )
        }
        if (LaunchMode.current().isProduction() && !tlsEnabled) {
            throw IllegalStateException(
                "Worker TLS must be enabled in production. Set DOCSAPP_WORKERS_TLS_ENABLED=true.",
            )
        }
    }
}
