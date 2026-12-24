using System.Text.Json;
using System.Text.Json.Serialization;

namespace DocsApp.DocumentAst;

public static class AstJson
{
    public static JsonSerializerOptions Options { get; } = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        WriteIndented = true,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
        Converters =
        {
            new JsonStringEnumConverter(JsonNamingPolicy.CamelCase),
        },
    };

    public static string Serialize(DocumentAst document) =>
        JsonSerializer.Serialize(document, Options);

    public static DocumentAst Deserialize(string json) =>
        JsonSerializer.Deserialize<DocumentAst>(json, Options)
        ?? throw new InvalidOperationException("AST JSON is empty or invalid.");
}
