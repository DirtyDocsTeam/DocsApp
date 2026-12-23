package ru.dirtydocs.api.jobs.worker

import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import ru.dirtydocs.api.jobs.requests.JobType
import java.time.Instant

class WorkerRegistryTest {
    @Test
    fun registersWorkersAndFiltersBySupportedJobType() {
        val registry = WorkerRegistry()
        registry.register("conversion-1", "instance-1", "conversion.internal", 9000, setOf(JobType.CONVERSION), 1)
        registry.register("validation-1", "instance-2", "validation.internal", 9001, setOf(JobType.VALIDATION), 1)

        assertEquals(listOf("validation-1"), registry.registeredWorkersFor(JobType.VALIDATION).map { it.id })
        assertEquals(listOf("conversion-1"), registry.registeredWorkersFor(JobType.CONVERSION).map { it.id })
    }

    @Test
    fun enforcesWorkerCapacity() {
        val registry = WorkerRegistry()
        registry.register("conversion-1", "instance-1", "conversion.internal", 9000, setOf(JobType.CONVERSION), 1)

        assertTrue(registry.acquire("conversion-1", 10))
        assertFalse(registry.acquire("conversion-1", 11))
        assertEquals(0, registry.worker("conversion-1")?.availableSlots)
        assertEquals("conversion-1", registry.workerForJob(10)?.id)

        registry.release("conversion-1", 10)
        assertTrue(registry.acquire("conversion-1", 11))
    }

    @Test
    fun heartbeatRefreshesAKnownWorkerOnly() {
        val registry = WorkerRegistry()
        assertFalse(registry.heartbeat("unknown"))
        registry.register("conversion-1", "instance-1", "conversion.internal", 9000, setOf(JobType.CONVERSION), 1)
        assertTrue(registry.heartbeat("conversion-1"))
    }

    @Test
    fun removesWorkersThatMissedTheirHeartbeat() {
        val registry = WorkerRegistry()
        registry.register("conversion-1", "instance-1", "conversion.internal", 9000, setOf(JobType.CONVERSION), 1)

        val removed = registry.removeStale(Instant.now().plusSeconds(121), timeoutSeconds = 120)

        assertEquals(listOf("conversion-1"), removed.map { it.id })
        assertTrue(registry.registeredWorkers().isEmpty())
    }

    @Test
    fun reRegistrationKeepsActiveJobs() {
        val registry = WorkerRegistry()
        registry.register("conversion-1", "instance-1", "old.internal", 9000, setOf(JobType.CONVERSION), 1)
        assertTrue(registry.acquire("conversion-1", 10))

        val updated = registry.register("conversion-1", "instance-1", "new.internal", 9001, setOf(JobType.CONVERSION), 2)

        assertEquals("new.internal", updated.host)
        assertEquals(setOf(10L), updated.activeJobs)
    }

    @Test
    fun restartedWorkerWithANewInstanceStartsWithNoActiveJobs() {
        val registry = WorkerRegistry()
        registry.register("conversion-1", "instance-1", "old.internal", 9000, setOf(JobType.CONVERSION), 1)
        assertTrue(registry.acquire("conversion-1", 10))

        val updated = registry.register(
            "conversion-1",
            "instance-2",
            "new.internal",
            9001,
            setOf(JobType.CONVERSION),
            1,
        )

        assertEquals(emptySet<Long>(), updated.activeJobs)
        assertEquals(1, updated.availableSlots)
    }
}
