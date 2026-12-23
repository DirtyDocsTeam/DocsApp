namespace DirtyDocs.WorkerC;

/// <summary>
/// Metadata returned by a converter. In this skeleton the storage key is a local
/// file path. A real WorkerC will replace it with an S3 object key.
/// </summary>
public sealed record ConversionResult(
    string StorageKey,
    string MimeType,
    string Sha256,
    long SizeBytes,
    string OriginalFilename);
