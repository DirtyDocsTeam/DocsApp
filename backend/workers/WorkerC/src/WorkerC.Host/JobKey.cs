namespace DirtyDocs.WorkerC;

/// <summary>
/// Identifies one delivery attempt. A job may be redelivered with a new key,
/// so cancellation and idempotency must be scoped to both values.
/// </summary>
public readonly record struct JobKey(long JobId, string DeliveryKey);
