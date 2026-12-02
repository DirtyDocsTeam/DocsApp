# Build from the repository root with the backend directory as context:
#   docker build -f backend/workers/WorkerC/Dockerfile -t dirtydocs-worker-c backend
#
# The context must contain both api/src/main/proto/worker.proto and the WorkerC
# project because the .csproj links the shared protocol.

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY api/src/main/proto/worker.proto api/src/main/proto/worker.proto
COPY workers/WorkerC/src/WorkerC.Host/WorkerC.Host.csproj workers/WorkerC/src/WorkerC.Host/
RUN dotnet restore workers/WorkerC/src/WorkerC.Host/WorkerC.Host.csproj

COPY workers/WorkerC/src/WorkerC.Host/ workers/WorkerC/src/WorkerC.Host/
RUN dotnet publish workers/WorkerC/src/WorkerC.Host/WorkerC.Host.csproj \
    -c Release \
    -o /app/publish \
    /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
COPY --from=build /app/publish .

# The Microsoft runtime image sets APP_UID; keep the worker unprivileged.
USER $APP_UID
EXPOSE 9090
ENTRYPOINT ["dotnet", "DirtyDocs.WorkerC.Host.dll"]
