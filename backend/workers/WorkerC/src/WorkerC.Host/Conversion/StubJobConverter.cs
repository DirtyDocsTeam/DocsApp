using System.Security.Cryptography;
using DirtyDocs.Workers.Contracts;
using DocumentFormat.OpenXml;
using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Wordprocessing;
using Microsoft.Extensions.Options;

namespace DirtyDocs.WorkerC;

/// <summary>
/// A deliberately small converter used to validate the communication skeleton.
///
/// It produces a real DOCX, but it does not parse Markdown, resolve attachments,
/// or apply a theme. Those are the next implementation slices. Keeping the stub
/// behind IJobConverter means the transport and lifecycle code does not change
/// when the real converter arrives.
/// </summary>
public sealed class StubJobConverter : IJobConverter
{
    private const string DocxMimeType =
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

    private readonly WorkerOptions _options;
    private readonly string _workDirectory;

    public StubJobConverter(IOptions<WorkerOptions> options)
    {
        _options = options.Value;
        _workDirectory = _options.EffectiveWorkDirectory;
    }

    public async Task<ConversionResult> ConvertAsync(
        AssignJobRequest job,
        CancellationToken cancellationToken)
    {
        Directory.CreateDirectory(_workDirectory);

        // The delay makes PARSING/BUILDING status transitions observable in the
        // API and in tests. Remove it when the real converter is introduced.
        if (_options.SimulatedConversionDelayMs > 0)
        {
            await Task.Delay(_options.SimulatedConversionDelayMs, cancellationToken);
        }

        var fileName = $"job-{job.JobId}-{Sanitize(job.DeliveryKey)}.docx";
        var path = Path.Combine(_workDirectory, fileName);

        using (var document = WordprocessingDocument.Create(path, WordprocessingDocumentType.Document))
        {
            var mainPart = document.AddMainDocumentPart();
            mainPart.Document = new Document(
                new Body(
                    new Paragraph(
                        new Run(new Text($"WorkerC stub result for job {job.JobId}"))),
                    new Paragraph(
                        new Run(new Text($"Primary artifact: {job.Primary?.StorageKey ?? "(none)"}"))),
                    new Paragraph(
                        new Run(new Text($"Theme payload length: {job.ThemeJson.Length} characters")))));
            mainPart.Document.Save();
        }

        cancellationToken.ThrowIfCancellationRequested();

        var bytes = await File.ReadAllBytesAsync(path, cancellationToken);
        var hash = Convert.ToHexString(SHA256.HashData(bytes)).ToLowerInvariant();

        return new ConversionResult(
            StorageKey: Path.GetFullPath(path),
            MimeType: DocxMimeType,
            Sha256: hash,
            SizeBytes: bytes.LongLength,
            OriginalFilename: fileName);
    }

    private static string Sanitize(string value)
    {
        var safe = new string(value.Where(char.IsAsciiLetterOrDigit).Take(48).ToArray());
        return safe.Length == 0 ? "delivery" : safe;
    }
}
