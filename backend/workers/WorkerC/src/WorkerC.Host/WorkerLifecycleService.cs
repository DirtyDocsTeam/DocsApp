using Microsoft.Extensions.Logging;
using Grpc.Core;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;

namespace DirtyDocs.WorkerC;

/// <summary>
/// Keeps the worker registered with the API.
///
/// Registration is the only operation that uses the enrollment token. Every
/// heartbeat uses the issued session token. If the session expires, the API
/// restarts, or the API asks the worker to re-register, this loop clears the
/// local session and registers again.
/// </summary>
public sealed class WorkerLifecycleService : BackgroundService
{
    private readonly WorkerOptions _options;
    private readonly WorkerIdentity _identity;
    private readonly ApiControlClient _api;
    private readonly ILogger<WorkerLifecycleService> _logger;

    public WorkerLifecycleService(
        IOptions<WorkerOptions> options,
        WorkerIdentity identity,
        ApiControlClient api,
        ILogger<WorkerLifecycleService> logger)
    {
        _options = options.Value;
        _identity = identity;
        _api = api;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation(
            "WorkerC starting: id={WorkerId} endpoint={Host}:{Port} api={ApiAddress}",
            _identity.WorkerId,
            _options.EffectiveAdvertisedHost,
            _options.Port,
            _options.EffectiveApiAddress);

        while (!stoppingToken.IsCancellationRequested)
        {
            var delay = TimeSpan.FromSeconds(Math.Max(5, _options.HeartbeatSeconds));
            try
            {
                if (!_identity.HasValidSession)
                {
                    await _api.RegisterAsync(stoppingToken);
                    _logger.LogInformation("Worker {WorkerId} registered", _identity.WorkerId);
                }
                else
                {
                    var requestedInterval = await _api.HeartbeatAsync(stoppingToken);
                    if (requestedInterval.HasValue && requestedInterval.Value > 0)
                    {
                        delay = TimeSpan.FromSeconds(requestedInterval.Value);
                    }
                }
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (RpcException exception) when (exception.StatusCode == StatusCode.Unauthenticated)
            {
                _identity.ClearSession();
                _logger.LogWarning("Worker session rejected; will register again");
                delay = TimeSpan.FromSeconds(5);
            }
            catch (Exception exception)
            {
                _identity.ClearSession();
                _logger.LogError(exception, "Worker lifecycle call failed; retrying");
                delay = TimeSpan.FromSeconds(5);
            }

            try
            {
                await Task.Delay(delay, stoppingToken);
            }
            catch (OperationCanceledException)
            {
                break;
            }
        }
    }
}
