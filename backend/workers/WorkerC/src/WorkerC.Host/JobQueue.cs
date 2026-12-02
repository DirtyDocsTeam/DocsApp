using System.Threading.Channels;
using DirtyDocs.Workers.Contracts;
using Microsoft.Extensions.Options;

namespace DirtyDocs.WorkerC;

/// <summary>
/// Bounded in-memory handoff between the gRPC AssignJob method and the conversion loop.
///
/// The gRPC handler must return quickly: the API has a short assignment deadline
/// and treats a slow handler as a delivery failure. A bounded channel also gives
/// natural backpressure: when the worker has no free slot, AssignJob rejects the
/// request instead of accepting unbounded work.
/// </summary>
public sealed class JobQueue
{
    private readonly Channel<AssignJobRequest> _channel;

    public JobQueue(IOptions<WorkerOptions> options)
    {
        var capacity = Math.Max(1, options.Value.Capacity);
        _channel = Channel.CreateBounded<AssignJobRequest>(
            new BoundedChannelOptions(capacity)
            {
                FullMode = BoundedChannelFullMode.Wait,
                SingleReader = true,
                SingleWriter = false,
                AllowSynchronousContinuations = false,
            });
    }

    public bool TryEnqueue(AssignJobRequest job) => _channel.Writer.TryWrite(job);

    public IAsyncEnumerable<AssignJobRequest> ReadAllAsync(CancellationToken cancellationToken) =>
        _channel.Reader.ReadAllAsync(cancellationToken);
}
