using DirtyDocs.Workers.Contracts;
using Grpc.Core;
using Grpc.Net.Client;
using Microsoft.Extensions.Options;

namespace DirtyDocs.WorkerC;

/// <summary>
/// Thin typed client over the API's WorkerControl service.
///
/// Every control call after registration carries the session token issued by
/// the API. The token is attached as gRPC metadata, never as a message field,
/// so request payloads and logs do not reveal it.
/// </summary>
public sealed class ApiControlClient : IDisposable
{
    private readonly WorkerOptions _options;
    private readonly WorkerIdentity _identity;
    private readonly GrpcChannel _channel;
    private readonly WorkerControl.WorkerControlClient _client;

    public ApiControlClient(IOptions<WorkerOptions> options, WorkerIdentity identity)
    {
        _options = options.Value;
        _identity = identity;
        _channel = GrpcChannel.ForAddress(_options.EffectiveApiAddress);
        _client = new WorkerControl.WorkerControlClient(_channel);
    }

    public async Task RegisterAsync(CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(_options.EnrollmentToken))
        {
            throw new InvalidOperationException(
                "Worker:EnrollmentToken (or Worker__EnrollmentToken) must be configured.");
        }

        var request = new RegisterWorkerRequest
        {
            WorkerId = _identity.WorkerId,
            Host = _options.EffectiveAdvertisedHost,
            Port = (uint)_options.Port,
            Capacity = (uint)_options.Capacity,
            Version = typeof(ApiControlClient).Assembly.GetName().Version?.ToString() ?? "0.0.0",
            InstanceId = _identity.InstanceId,
        };
        request.SupportedJobTypes.AddRange(_options.SupportedJobTypes.Select(ParseJobType));

        var response = await _client.RegisterWorkerAsync(
            request,
            new CallOptions(
                headers: Bearer(_options.EnrollmentToken),
                deadline: DateTime.UtcNow.AddSeconds(10),
                cancellationToken: cancellationToken));

        if (!response.Accepted)
        {
            throw new InvalidOperationException($"Worker registration was rejected: {response.RejectionReason}");
        }

        _identity.UpdateSession(response.SessionToken, (int)response.SessionTtlSeconds);
    }

    /// <summary>
    /// Sends a heartbeat and returns the interval requested by the API.
    /// A null result means the session is gone and the worker must register again.
    /// </summary>
    public async Task<int?> HeartbeatAsync(CancellationToken cancellationToken)
    {
        var response = await _client.HeartbeatAsync(
            new HeartbeatRequest { WorkerId = _identity.WorkerId },
            SessionCall(cancellationToken));

        if (response.ShouldReregister)
        {
            _identity.ClearSession();
            return null;
        }
        return (int)response.HeartbeatIntervalSeconds;
    }

    public async Task ReportStatusAsync(
        long jobId,
        string deliveryKey,
        JobStatus status,
        uint progressPercent,
        string message,
        CancellationToken cancellationToken)
    {
        await _client.ReportStatusAsync(
            new ReportStatusRequest
            {
                JobId = jobId,
                DeliveryKey = deliveryKey,
                Status = status,
                ProgressPercent = progressPercent,
                Message = message,
                WorkerId = _identity.WorkerId,
            },
            SessionCall(cancellationToken));
    }

    public async Task CompleteJobAsync(
        AssignJobRequest job,
        ConversionResult result,
        IReadOnlyCollection<Diagnostic> diagnostics,
        CancellationToken cancellationToken)
    {
        var request = new CompleteJobRequest
        {
            JobId = job.JobId,
            DeliveryKey = job.DeliveryKey,
            WorkerId = _identity.WorkerId,
            Result = new Artifact
            {
                StorageKey = result.StorageKey,
                MimeType = result.MimeType,
                Sha256 = result.Sha256,
                SizeBytes = result.SizeBytes,
                OriginalFilename = result.OriginalFilename,
            },
        };
        request.Diagnostics.AddRange(diagnostics);

        var response = await _client.CompleteJobAsync(request, SessionCall(cancellationToken));
        if (!response.Accepted)
        {
            throw new InvalidOperationException($"Completion was rejected: {response.RejectionReason}");
        }
    }

    public async Task FailJobAsync(
        long jobId,
        string deliveryKey,
        string errorCode,
        string errorMessage,
        bool retryable,
        CancellationToken cancellationToken,
        bool validationFailed = false)
    {
        await _client.FailJobAsync(
            new FailJobRequest
            {
                JobId = jobId,
                DeliveryKey = deliveryKey,
                ErrorCode = errorCode,
                ErrorMessage = errorMessage,
                Retryable = retryable,
                ValidationFailed = validationFailed,
                WorkerId = _identity.WorkerId,
            },
            SessionCall(cancellationToken));
    }

    private CallOptions SessionCall(CancellationToken cancellationToken)
    {
        var token = _identity.SessionToken
            ?? throw new InvalidOperationException("The worker has no active API session.");
        return new CallOptions(
            headers: Bearer(token),
            deadline: DateTime.UtcNow.AddSeconds(10),
            cancellationToken: cancellationToken);
    }

    private static Metadata Bearer(string token)
    {
        var headers = new Metadata();
        headers.Add("authorization", $"Bearer {token}");
        return headers;
    }

    private static JobType ParseJobType(string value) =>
        value.Trim().ToLowerInvariant() switch
        {
            "conversion" => JobType.Conversion,
            "validation" => JobType.Validation,
            "templating" => JobType.Templating,
            _ => throw new InvalidOperationException($"Unsupported job type '{value}'."),
        };

    public void Dispose() => _channel.Dispose();
}
