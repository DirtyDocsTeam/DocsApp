using Microsoft.Extensions.Logging;
using System.Collections.Concurrent;
using DirtyDocs.Workers.Contracts;
using Microsoft.Extensions.Hosting;

namespace DirtyDocs.WorkerC;

/// <summary>
/// Single-threaded conversion loop for the first WorkerC slice.
///
/// The queue bounds concurrency to WorkerOptions.Capacity. A production worker
/// may run several loops, but the same idempotency and cancellation rules apply.
/// </summary>
public sealed class JobExecutionLoop : BackgroundService
{
    private readonly JobQueue _queue;
    private readonly JobCancellationRegistry _cancellations;
    private readonly IJobConverter _converter;
    private readonly ApiControlClient _api;
    private readonly ILogger<JobExecutionLoop> _logger;
    private readonly ConcurrentDictionary<JobKey, byte> _completed = new();
    private readonly ConcurrentQueue<JobKey> _completedOrder = new();
    private readonly ConcurrentDictionary<JobKey, byte> _running = new();

    private const int CompletedHistoryLimit = 2048;

    public JobExecutionLoop(
        JobQueue queue,
        JobCancellationRegistry cancellations,
        IJobConverter converter,
        ApiControlClient api,
        ILogger<JobExecutionLoop> logger)
    {
        _queue = queue;
        _cancellations = cancellations;
        _converter = converter;
        _api = api;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await foreach (var job in _queue.ReadAllAsync(stoppingToken))
        {
            var key = new JobKey(job.JobId, job.DeliveryKey);
            if (_completed.ContainsKey(key))
            {
                // At-least-once delivery: the same assignment may arrive again.
                _logger.LogInformation("Ignoring already completed job {JobId}", job.JobId);
                continue;
            }
            if (!_running.TryAdd(key, 0))
            {
                _logger.LogInformation("Ignoring duplicate in-flight job {JobId}", job.JobId);
                continue;
            }

            var jobToken = _cancellations.Register(key, stoppingToken);
            using var deadline = CancellationTokenSource.CreateLinkedTokenSource(jobToken);
            if (job.Deadline is not null)
            {
                var remaining = job.Deadline.ToDateTime().ToUniversalTime() - DateTime.UtcNow;
                if (remaining <= TimeSpan.Zero)
                {
                    deadline.Cancel();
                }
                else
                {
                    deadline.CancelAfter(remaining);
                }
            }
            var token = deadline.Token;
            try
            {
                await _api.ReportStatusAsync(
                    job.JobId,
                    job.DeliveryKey,
                    JobStatus.Parsing,
                    10,
                    "Parsing Markdown",
                    token);

                await _api.ReportStatusAsync(
                    job.JobId,
                    job.DeliveryKey,
                    JobStatus.Building,
                    80,
                    "Building DOCX",
                    token);

                var result = await _converter.ConvertAsync(job, token);

                await _api.CompleteJobAsync(
                    job,
                    result,
                    Array.Empty<Diagnostic>(),
                    token);
                _completed[key] = 0;
                _completedOrder.Enqueue(key);
                while (_completedOrder.Count > CompletedHistoryLimit &&
                       _completedOrder.TryDequeue(out var expiredKey))
                {
                    _completed.TryRemove(expiredKey, out _);
                }

                _logger.LogInformation("Completed job {JobId}", job.JobId);
            }
            catch (OperationCanceledException) when (token.IsCancellationRequested)
            {
                // The API already moved the job to CANCELLED. Do not report a failure.
                _logger.LogInformation("Job {JobId} was cancelled", job.JobId);
            }
            catch (Exception exception)
            {
                _logger.LogError(exception, "Job {JobId} failed", job.JobId);
                await ReportFailureAsync(job, exception);
            }
            finally
            {
                _running.TryRemove(key, out _);
                _cancellations.Remove(key);
            }
        }
    }

    private async Task ReportFailureAsync(AssignJobRequest job, Exception exception)
    {
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(5));
        try
        {
            await _api.FailJobAsync(
                job.JobId,
                job.DeliveryKey,
                "CONVERSION_FAILED",
                "Conversion failed inside WorkerC",
                retryable: exception is not InvalidOperationException,
                timeout.Token);
        }
        catch (Exception reportingError)
        {
            // The lease will expire and the API will redispatch the job.
            _logger.LogError(reportingError, "Could not report failure for job {JobId}", job.JobId);
        }
    }

}
