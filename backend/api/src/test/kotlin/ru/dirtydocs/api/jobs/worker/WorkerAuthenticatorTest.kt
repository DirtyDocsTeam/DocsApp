package ru.dirtydocs.api.jobs.worker

import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertNotNull
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test

class WorkerAuthenticatorTest {
    @Test
    fun rejectsEnrollmentWhenNoTokenIsConfigured() {
        val authenticator = WorkerAuthenticator("", 3600)
        assertFalse(authenticator.authenticateEnrollment("anything"))
    }

    @Test
    fun acceptsTheConfiguredEnrollmentTokenAndIssuesASession() {
        val authenticator = WorkerAuthenticator("enroll", 3600)

        assertTrue(authenticator.authenticateEnrollment("enroll"))
        assertFalse(authenticator.authenticateEnrollment("wrong"))

        val session = authenticator.issueSession("conversion-1")
        val identity = authenticator.authenticateSession(session.token)

        assertNotNull(identity)
        assertEquals("conversion-1", identity?.workerId)
        assertTrue(session.ttlSeconds >= 60)
    }

    @Test
    fun rejectsUnknownSessionTokens() {
        val authenticator = WorkerAuthenticator("enroll", 3600)
        assertNull(authenticator.authenticateSession("unknown"))
    }

    @Test
    fun reRegistrationRevokesThePreviousSession() {
        val authenticator = WorkerAuthenticator("enroll", 3600)
        val first = authenticator.issueSession("conversion-1")
        val second = authenticator.issueSession("conversion-1")

        assertNull(authenticator.authenticateSession(first.token))
        assertEquals("conversion-1", authenticator.authenticateSession(second.token)?.workerId)
    }

    @Test
    fun revokingAWorkerInvalidatesItsSessions() {
        val authenticator = WorkerAuthenticator("enroll", 3600)
        val session = authenticator.issueSession("conversion-1")

        authenticator.revokeWorker("conversion-1")

        assertNull(authenticator.authenticateSession(session.token))
    }
}
