using System.Security.Cryptography;
using System.Text;
using Grpc.Core;
using Grpc.Core.Interceptors;
using Microsoft.Extensions.Options;

namespace DirtyDocs.WorkerC;

/// <summary>
/// Rejects AssignJob and CancelJob unless the API presents the configured
/// dispatch token. The token is a shared deployment secret for the first
/// implementation slice; mTLS will replace or complement it later.
/// </summary>
public sealed class DispatchTokenInterceptor : Interceptor
{
    private const string HeaderName = "authorization";
    private readonly WorkerOptions _options;

    public DispatchTokenInterceptor(IOptions<WorkerOptions> options)
    {
        _options = options.Value;
    }

    public override async Task<TResponse> UnaryServerHandler<TRequest, TResponse>(
        TRequest request,
        ServerCallContext context,
        UnaryServerMethod<TRequest, TResponse> continuation)
    {
        if (!IsAuthorized(context.RequestHeaders))
        {
            throw new RpcException(new Status(StatusCode.Unauthenticated, "dispatch token required"));
        }
        return await continuation(request, context);
    }

    private bool IsAuthorized(Metadata headers)
    {
        if (string.IsNullOrWhiteSpace(_options.DispatchToken))
        {
            return false;
        }

        var authorization = headers
            .FirstOrDefault(entry => string.Equals(entry.Key, HeaderName, StringComparison.OrdinalIgnoreCase))
            ?.Value;
        if (authorization is null || !authorization.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
        {
            return false;
        }

        var supplied = Encoding.UTF8.GetBytes(authorization["Bearer ".Length..].Trim());
        var expected = Encoding.UTF8.GetBytes(_options.DispatchToken);
        return CryptographicOperations.FixedTimeEquals(supplied, expected);
    }
}
