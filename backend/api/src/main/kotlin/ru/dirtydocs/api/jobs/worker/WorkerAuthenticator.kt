package ru.dirtydocs.api.jobs.worker

import jakarta.enterprise.context.ApplicationScoped
import org.eclipse.microprofile.config.inject.ConfigProperty
import java.security.MessageDigest
import java.security.SecureRandom
import java.time.Instant
import java.util.Base64
import java.util.HexFormat
import java.util.concurrent.ConcurrentHashMap

/**
 * Authenticates workers at the gRPC boundary.
 *
 * Registration uses a deployment-wide enrollment token. A successful
 * registration issues an opaque, short-lived session token bound to the
 * worker id; subsequent control calls must present it as a bearer token.
 *
 * This is an application-level identity layer. Transport identity (mTLS) is
 * still required in production and is tracked separately.
 */
@ApplicationScoped
class WorkerAuthenticator(
    @ConfigProperty(name = "docsapp.workers.enrollment-token", defaultValue = "")
    private val enrollmentToken: String,
    @ConfigProperty(
        name = "docsapp.workers.session-ttl-seconds",
        defaultValue = WorkerDefaults.SESSION_TTL_SECONDS,
    )
    private val sessionTtlSeconds: Long,
) {
    private val random = SecureRandom()
    private val sessions = ConcurrentHashMap<String, WorkerSession>()

    fun authenticateEnrollment(token: String?): Boolean {
        if (enrollmentToken.isBlank() || token.isNullOrBlank()) return false
        return MessageDigest.isEqual(
            token.toByteArray(Charsets.UTF_8),
            enrollmentToken.toByteArray(Charsets.UTF_8),
        )
    }

    fun issueSession(workerId: String): IssuedSession {
        val now = Instant.now()
        sessions.entries.removeIf { it.value.expiresAt.isBefore(now) }
        sessions.entries.removeIf { it.value.workerId == workerId }
        val token = ByteArray(32).also(random::nextBytes)
            .let { Base64.getUrlEncoder().withoutPadding().encodeToString(it) }
        val ttl = sessionTtlSeconds.coerceAtLeast(60)
        sessions[hash(token)] = WorkerSession(workerId, Instant.now().plusSeconds(ttl))
        return IssuedSession(token, ttl)
    }

    fun authenticateSession(token: String?): WorkerSession? {
        if (token.isNullOrBlank()) return null
        val key = hash(token)
        val session = sessions[key] ?: return null
        if (!session.expiresAt.isAfter(Instant.now())) {
            sessions.remove(key, session)
            return null
        }
        return session
    }

    fun revokeWorker(workerId: String) {
        sessions.entries.removeIf { it.value.workerId == workerId }
    }

    private fun hash(token: String): String =
        HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.toByteArray(Charsets.UTF_8)))
}

data class WorkerSession(
    val workerId: String,
    val expiresAt: Instant,
)

data class IssuedSession(
    val token: String,
    val ttlSeconds: Long,
)
