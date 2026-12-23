package ru.dirtydocs.api.jobs.worker

import org.jooq.DSLContext
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Test
import org.mockito.Mockito.mock
import ru.dirtydocs.api.jobs.requests.JobType
import ru.dirtydocs.api.subscriptions.DomainEventPublisher

class JobExecutionServiceTest {
    @Test
    fun recordsTheEndpointAnnouncedByAWorker() {
        val registry = WorkerRegistry()
        val execution = executionService(registry)

        val worker = execution.registerWorker(
            "conversion-1",
            "instance-1",
            "worker.internal",
            9000,
            setOf(JobType.CONVERSION),
            2,
        )

        assertEquals("worker.internal", worker.host)
        assertEquals(9000, worker.port)
        assertEquals(2, worker.capacity)
        assertEquals(setOf(JobType.CONVERSION), worker.supportedJobTypes)
    }

    @Test
    fun returnsOnlyWorkersThatSupportTheRequestedJobType() {
        val registry = WorkerRegistry()
        val execution = executionService(registry)
        execution.registerWorker("conversion-1", "instance-1", "conversion.internal", 9000, setOf(JobType.CONVERSION), 1)
        execution.registerWorker("validation-1", "instance-2", "validation.internal", 9001, setOf(JobType.VALIDATION), 1)

        assertEquals(listOf("validation-1"), execution.registeredWorkersFor(JobType.VALIDATION).map { it.id })
    }

    private fun executionService(registry: WorkerRegistry): JobExecutionService =
        object : JobExecutionService(
            mock(DSLContext::class.java),
            registry,
            mock(WorkerAssignmentClient::class.java),
            mock(WorkerAssignmentFactory::class.java),
            mock(DomainEventPublisher::class.java),
            mock(WorkerAuthenticator::class.java),
            900,
            3,
            120,
        ) {
            override fun dispatch(): Long = 0
        }
}
