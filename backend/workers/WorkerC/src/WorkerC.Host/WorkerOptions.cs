namespace DirtyDocs.WorkerC;

/// <summary>
/// Configuration for one WorkerC deployment.
///
/// Values are bound from the "Worker" section in appsettings.json and can be
/// overridden with environment variables such as Worker__ApiAddress or
/// Worker__EnrollmentToken. Secrets must only come from the environment or a
/// secret store, never from a committed settings file.
/// </summary>
public sealed class WorkerOptions
{
    /// <summary>
    /// Stable worker identity. Leave empty to derive one from the machine or
    /// container hostname and the listening port. Set explicitly when the
    /// orchestrator requires a predictable name.
    /// </summary>
    public string WorkerId { get; init; } = string.Empty;

    /// <summary>
    /// Host advertised to the API. Leave empty to use 127.0.0.1 outside a
    /// container and the container hostname inside one. In Kubernetes or a
    /// multi-host network, set this explicitly to a resolvable service or pod
    /// DNS name.
    /// </summary>
    public string Host { get; init; } = string.Empty;

    /// <summary>Port of the worker's gRPC server.</summary>
    public int Port { get; init; } = 9090;

    /// <summary>Address of the Main API's gRPC endpoint, not REST/GraphQL.</summary>
    public string ApiAddress { get; init; } = "http://localhost:9000";

    public string EnrollmentToken { get; init; } = string.Empty;

    public string DispatchToken { get; init; } = string.Empty;

    public int Capacity { get; init; } = 1;

    public string[] SupportedJobTypes { get; init; } = ["conversion"];

    public int HeartbeatSeconds { get; init; } = 30;

    /// <summary>
    /// Scratch directory for local converter output. Leave empty to use a
    /// per-worker directory under the system temp directory.
    /// </summary>
    public string WorkDirectory { get; init; } = string.Empty;

    /// <summary>Artificial delay used by the stub converter to make status updates observable.</summary>
    public int SimulatedConversionDelayMs { get; init; } = 300;

    public string EffectiveWorkerId
    {
        get
        {
            if (!string.IsNullOrWhiteSpace(WorkerId))
            {
                return WorkerId.Trim();
            }
            return $"{Sanitize(BaseHostName())}-{Port}";
        }
    }

    public string EffectiveAdvertisedHost
    {
        get
        {
            if (!string.IsNullOrWhiteSpace(Host))
            {
                return Host.Trim();
            }
            return IsContainer() && !string.IsNullOrWhiteSpace(ContainerHostName())
                ? ContainerHostName()!
                : "127.0.0.1";
        }
    }

    public string EffectiveApiAddress
    {
        get
        {
            if (!string.IsNullOrWhiteSpace(ApiAddress))
            {
                return ApiAddress.Trim();
            }
            var fallback = Environment.GetEnvironmentVariable("DOCSAPP_API_GRPC_ADDRESS");
            return string.IsNullOrWhiteSpace(fallback) ? "http://localhost:9000" : fallback.Trim();
        }
    }

    public string EffectiveWorkDirectory
    {
        get
        {
            if (!string.IsNullOrWhiteSpace(WorkDirectory))
            {
                return Environment.ExpandEnvironmentVariables(WorkDirectory.Trim());
            }
            return Path.Combine(
                Path.GetTempPath(),
                "dirtydocs-worker-c",
                Sanitize(EffectiveWorkerId));
        }
    }

    public void Validate()
    {
        if (Port is < 1 or > 65535)
        {
            throw new InvalidOperationException("Worker:Port must be between 1 and 65535.");
        }
        if (Capacity < 1)
        {
            throw new InvalidOperationException("Worker:Capacity must be at least 1.");
        }
        if (!Uri.TryCreate(EffectiveApiAddress, UriKind.Absolute, out var api) ||
            (api.Scheme != Uri.UriSchemeHttp && api.Scheme != Uri.UriSchemeHttps))
        {
            throw new InvalidOperationException(
                "Worker:ApiAddress must be an absolute http or https URI.");
        }
        if (SupportedJobTypes.Length == 0)
        {
            throw new InvalidOperationException("Worker:SupportedJobTypes must not be empty.");
        }
        if (string.IsNullOrWhiteSpace(EnrollmentToken))
        {
            throw new InvalidOperationException(
                "Worker:EnrollmentToken is required. Set Worker__EnrollmentToken.");
        }
        if (string.IsNullOrWhiteSpace(DispatchToken))
        {
            throw new InvalidOperationException(
                "Worker:DispatchToken is required. Set Worker__DispatchToken.");
        }
    }

    private static bool IsContainer() =>
        string.Equals(
            Environment.GetEnvironmentVariable("DOTNET_RUNNING_IN_CONTAINER"),
            "true",
            StringComparison.OrdinalIgnoreCase);

    private static string BaseHostName()
    {
        var host = ContainerHostName();
        return string.IsNullOrWhiteSpace(host) ? Environment.MachineName : host;
    }

    private static string? ContainerHostName() =>
        Environment.GetEnvironmentVariable("HOSTNAME");

    private static string Sanitize(string value)
    {
        var result = new string(value
            .Where(char.IsAsciiLetterOrDigit)
            .Take(96)
            .ToArray());
        return result.Length == 0 ? "worker" : result;
    }
}
