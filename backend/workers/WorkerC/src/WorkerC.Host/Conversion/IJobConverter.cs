using DirtyDocs.Workers.Contracts;

namespace DirtyDocs.WorkerC;

/// <summary>
/// One conversion attempt. Implementations must honour the cancellation token
/// and must not read the database or call the API directly.
/// </summary>
public interface IJobConverter
{
    Task<ConversionResult> ConvertAsync(AssignJobRequest job, CancellationToken cancellationToken);
}
