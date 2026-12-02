using Microsoft.Extensions.Options;

namespace DirtyDocs.WorkerC;

/// <summary>
/// Process-local worker identity. The session token is issued by the API during
/// registration and is deliberately not persisted: after an API restart or a
/// worker restart the worker registers again.
/// </summary>
public sealed class WorkerIdentity
{
    private readonly object _gate = new();
    private string? _sessionToken;
    private DateTimeOffset? _sessionExpiresAt;

    public WorkerIdentity(IOptions<WorkerOptions> options)
    {
        WorkerId = options.Value.EffectiveWorkerId;
    }

    public string WorkerId { get; }

    /// <summary>
    /// Changes on every process start. The API uses it to distinguish a real
    /// restart from a duplicate registration of the same live worker.
    /// </summary>
    public string InstanceId { get; } = Guid.NewGuid().ToString("N");

    public string? SessionToken
    {
        get
        {
            lock (_gate)
            {
                return _sessionToken;
            }
        }
    }

    public bool HasValidSession
    {
        get
        {
            lock (_gate)
            {
                return _sessionToken is not null &&
                    _sessionExpiresAt is not null &&
                    _sessionExpiresAt > DateTimeOffset.UtcNow.AddSeconds(30);
            }
        }
    }

    public void UpdateSession(string token, int ttlSeconds)
    {
        lock (_gate)
        {
            _sessionToken = token;
            _sessionExpiresAt = DateTimeOffset.UtcNow.AddSeconds(ttlSeconds);
        }
    }

    public void ClearSession()
    {
        lock (_gate)
        {
            _sessionToken = null;
            _sessionExpiresAt = null;
        }
    }
}
