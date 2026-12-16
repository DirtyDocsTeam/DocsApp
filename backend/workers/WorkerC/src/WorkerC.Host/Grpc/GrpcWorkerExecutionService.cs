using Microsoft.Extensions.Logging;
using DirtyDocs.Workers.Contracts;
using Grpc.Core;

namespace DirtyDocs.WorkerC;

/// <summary>
/// Worker side of the API-to-worker execution plane.
///
/// AssignJob only validates and enqueues. It must not perform conversion inside
/// the RPC because the API uses a short assignment deadline and treats a slow
/// acceptance as a failed delivery.
/// </summary>
public sealed class GrpcWorkerExecutionService : WorkerExecution.WorkerExecutionBase
{
    private readonly JobQueue _queue;
    private readonly JobCancellationRegistry _cancellations;
    private readonly ILogger<GrpcWorkerExecutionService> _logger;

    public GrpcWorkerExecutionService(
        JobQueue queue,
        JobCancellationRegistry cancellations,
        ILogger<GrpcWorkerExecutionService> logger)
    {
        _queue = queue;
        _cancellations = cancellations;
        _logger = logger;
    }

    public override Task<AssignJobResponse> AssignJob(
        AssignJobRequest request,
        ServerCallContext context)
    {
        if (request.JobId <= 0 || string.IsNullOrWhiteSpace(request.DeliveryKey) || request.Primary is null)
        {
            return Task.FromResult(new AssignJobResponse
            {
                Accepted = false,
                RejectionReason = "invalid assignment payload",
            });
        }

        if (!_queue.TryEnqueue(request))
        {
            _logger.LogWarning(
                "Rejected job {JobId} because the worker queue is full",
                request.JobId);
            return Task.FromResult(new AssignJobResponse
            {
                Accepted = false,
                RejectionReason = "worker is at capacity",
                RetryAfterSeconds = 5,
            });
        }

        _logger.LogInformation(
            "Accepted job {JobId} type {JobType} format {OutputFormat}",
            request.JobId,
            request.JobType,
            request.OutputFormat);
        return Task.FromResult(new AssignJobResponse { Accepted = true });
    }

    public override Task<CancelJobResponse> CancelJob(
        CancelJobRequest request,
        ServerCallContext context)
    {
        if (request.JobId <= 0 || string.IsNullOrWhiteSpace(request.DeliveryKey))
        {
            return Task.FromResult(new CancelJobResponse { Accepted = false });
        }

        var key = new JobKey(request.JobId, request.DeliveryKey);
        var cancelled = _cancellations.Cancel(key);
        if (cancelled)
        {
            _logger.LogInformation("Cancelled job {JobId}", request.JobId);
        }
        else
        {
            _logger.LogInformation(
                "Ignored cancellation for job {JobId}: no active attempt with the supplied delivery key",
                request.JobId);
        }
        return Task.FromResult(new CancelJobResponse { Accepted = cancelled });
    }
}
