using DirtyDocs.WorkerC;
using Microsoft.AspNetCore.Server.Kestrel.Core;

var builder = WebApplication.CreateBuilder(args);

var workerOptions = builder.Configuration
    .GetSection("Worker")
    .Get<WorkerOptions>() ?? new WorkerOptions();
try
{
    workerOptions.Validate();
}
catch (InvalidOperationException exception)
{
    Console.Error.WriteLine($"WorkerC configuration error: {exception.Message}");
    return 1;
}

builder.WebHost.ConfigureKestrel(server =>
{
    // WorkerExecution is gRPC-only. HTTP/2 prior knowledge is sufficient for
    // the API's plaintext development channel; production will add TLS here.
    server.ListenAnyIP(workerOptions.Port, listen =>
    {
        listen.Protocols = HttpProtocols.Http2;
    });
});

builder.Services.Configure<WorkerOptions>(builder.Configuration.GetSection("Worker"));
builder.Services.AddSingleton<WorkerIdentity>();
builder.Services.AddSingleton<JobQueue>();
builder.Services.AddSingleton<JobCancellationRegistry>();
builder.Services.AddSingleton<IJobConverter, StubJobConverter>();
builder.Services.AddSingleton<ApiControlClient>();
builder.Services.AddSingleton<DispatchTokenInterceptor>();
builder.Services.AddGrpc(options =>
{
    options.Interceptors.Add<DispatchTokenInterceptor>();
});
builder.Services.AddHostedService<WorkerLifecycleService>();
builder.Services.AddHostedService<JobExecutionLoop>();

var app = builder.Build();
app.MapGrpcService<GrpcWorkerExecutionService>();
app.Run();
return 0;
