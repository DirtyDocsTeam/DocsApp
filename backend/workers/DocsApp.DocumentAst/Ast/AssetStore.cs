using System.Collections.Concurrent;
using System.Security.Cryptography;

namespace DocsApp.DocumentAst;

public sealed record AssetContent(
    string AssetId,
    string MimeType,
    string OriginalFilename,
    byte[] Content);

public interface IAssetStore
{
    bool TryGet(string assetId, out AssetContent content);

    void Put(AssetContent content);
}

public sealed class MemoryAssetStore : IAssetStore
{
    private readonly ConcurrentDictionary<string, AssetContent> _assets = new();

    public bool TryGet(string assetId, out AssetContent content) =>
        _assets.TryGetValue(assetId, out content!);

    public void Put(AssetContent content) => _assets[content.AssetId] = content;
}

public static class AssetIds
{
    public static string ComputeSha256(byte[] content) =>
        Convert.ToHexString(SHA256.HashData(content)).ToLowerInvariant();
}

public static class MimeTypes
{
    public static string FromFileName(string? fileName)
    {
        var extension = Path.GetExtension(fileName ?? string.Empty).ToLowerInvariant();
        return extension switch
        {
            ".png" => "image/png",
            ".jpg" or ".jpeg" => "image/jpeg",
            ".gif" => "image/gif",
            ".svg" => "image/svg+xml",
            ".webp" => "image/webp",
            ".bmp" => "image/bmp",
            ".md" or ".markdown" => "text/markdown",
            ".docx" => "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            ".pdf" => "application/pdf",
            _ => "application/octet-stream",
        };
    }
}

public static class AssetRegistration
{
    public static Asset Register(
        IAssetStore store,
        byte[] content,
        string mimeType,
        string originalFilename,
        string kind = "image")
    {
        var id = AssetIds.ComputeSha256(content);
        store.Put(new AssetContent(id, mimeType, originalFilename, content));
        return new Asset(
            Id: id,
            Sha256: id,
            MimeType: mimeType,
            OriginalFilename: originalFilename,
            SizeBytes: content.LongLength,
            Kind: kind);
    }
}
