using System.Collections.Concurrent;

namespace DirtyDocs.WorkerC;

/// <summary>
/// Tracks the CancellationTokenSource of each running delivery attempt so the
/// API can cancel exactly the attempt it assigned. Entries are keyed by
/// (job_id, delivery_key), not by job_id alone: a redelivery is a new attempt
/// and must not be cancelled by a stale request for the previous one.
/// </summary>
public sealed class JobCancellationRegistry : IDisposable
{
    private readonly ConcurrentDictionary<JobKey, CancellationTokenSource> _sources = new();

    public CancellationToken Register(JobKey key, CancellationToken hostCancellationToken)
    {
        var candidate = CancellationTokenSource.CreateLinkedTokenSource(hostCancellationToken);
        var actual = _sources.GetOrAdd(key, candidate);
        if (!ReferenceEquals(actual, candidate))
        {
            candidate.Dispose();
        }
        return actual.Token;
    }

    public bool Cancel(JobKey key)
    {
        if (!_sources.TryGetValue(key, out var source))
        {
            return false;
        }
        try
        {
            source.Cancel();
            return true;
        }
        catch (ObjectDisposedException)
        {
            // The job finished between the lookup and the cancellation.
            return false;
        }
    }

    public void Remove(JobKey key)
    {
        if (_sources.TryRemove(key, out var source))
        {
            source.Dispose();
        }
    }

    public void Dispose()
    {
        foreach (var source in _sources.Values)
        {
            source.Dispose();
        }
        _sources.Clear();
    }
}
