package ru.dirtydocs.api.jobs.worker

import jakarta.enterprise.context.ApplicationScoped
import ru.dirtydocs.api.jobs.requests.JobType
import java.time.Instant
import java.util.concurrent.ConcurrentHashMap

/**
 * In-memory registry of workers announced to this API instance.
 *
 * A worker must keep its registration alive with [heartbeat]. The dispatcher only
 * assigns work to workers that still have a free slot. The registry is deliberately
 * process-local: worker registrations are an operational hint, not durable job state.
 */
@ApplicationScoped
class WorkerRegistry {
    private val workers = ConcurrentHashMap<String, RegisteredWorker>()

    fun register(
        workerId: String,
        instanceId: String,
        host: String,
        port: Int,
        supportedJobTypes: Set<JobType>,
        capacity: Int,
    ): RegisteredWorker {
        val now = Instant.now()
        val existing = workers[workerId]
        val sameInstance = existing?.instanceId == instanceId
        val registration = RegisteredWorker(
            id = workerId,
            instanceId = instanceId,
            host = host,
            port = port,
            supportedJobTypes = supportedJobTypes,
            capacity = capacity.coerceAtLeast(1),
            registeredAt = if (sameInstance) requireNotNull(existing).registeredAt else now,
            lastSeen = now,
            activeJobs = if (sameInstance) requireNotNull(existing).activeJobs else emptySet(),
        )
        workers[workerId] = registration
        return registration
    }

    fun heartbeat(workerId: String): Boolean {
        var accepted = false
        workers.computeIfPresent(workerId) { _, current ->
            accepted = true
            current.copy(lastSeen = Instant.now())
        }
        return accepted
    }

    fun worker(workerId: String): RegisteredWorker? = workers[workerId]

    fun workerForJob(jobId: Long): RegisteredWorker? =
        workers.values.firstOrNull { jobId in it.activeJobs }

    fun registeredWorkers(): List<RegisteredWorker> = workers.values.toList()

    fun registeredWorkersFor(jobType: JobType): List<RegisteredWorker> =
        workers.values.filter { jobType in it.supportedJobTypes }

    /** Atomically reserves a free slot on a worker. */
    fun acquire(workerId: String, jobId: Long): Boolean {
        var acquired = false
        workers.computeIfPresent(workerId) { _, current ->
            when {
                jobId in current.activeJobs -> current
                current.activeJobs.size >= current.capacity -> current
                else -> {
                    acquired = true
                    current.copy(activeJobs = current.activeJobs + jobId)
                }
            }
        }
        return acquired
    }

    fun release(workerId: String, jobId: Long) {
        workers.computeIfPresent(workerId) { _, current ->
            if (jobId in current.activeJobs) current.copy(activeJobs = current.activeJobs - jobId) else current
        }
    }

    /** Releases a job from every worker, useful when the worker dies or a lease expires. */
    fun releaseJob(jobId: Long) {
        workers.replaceAll { _, worker ->
            if (jobId in worker.activeJobs) worker.copy(activeJobs = worker.activeJobs - jobId) else worker
        }
    }

    fun removeWorker(workerId: String): RegisteredWorker? = workers.remove(workerId)

    fun removeStale(now: Instant, timeoutSeconds: Long): List<RegisteredWorker> {
        val cutoff = now.minusSeconds(timeoutSeconds)
        val stale = mutableListOf<RegisteredWorker>()
        workers.forEach { (workerId, _) ->
            workers.computeIfPresent(workerId) { _, current ->
                if (current.lastSeen.isBefore(cutoff)) {
                    stale += current
                    null
                } else {
                    current
                }
            }
        }
        return stale
    }
}

data class RegisteredWorker(
    val id: String,
    val instanceId: String,
    val host: String,
    val port: Int,
    val supportedJobTypes: Set<JobType>,
    val capacity: Int,
    val registeredAt: Instant,
    val lastSeen: Instant,
    val activeJobs: Set<Long>,
) {
    val availableSlots: Int
        get() = (capacity - activeJobs.size).coerceAtLeast(0)
}
