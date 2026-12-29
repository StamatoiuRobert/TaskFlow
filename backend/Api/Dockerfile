# API image, plus a one-off image that applies the EF migrations.
# Build context: backend/ (for the dotnet-ef tool manifest), e.g.
#   docker build -f backend/Api/Dockerfile backend                     -> the API
#   docker build -f backend/Api/Dockerfile --target migrate backend    -> the migrations

# ── Build ────────────────────────────────────────────────────────────
FROM mcr.microsoft.com/dotnet/sdk:11.0 AS build
WORKDIR /src
COPY dotnet-tools.json .
RUN dotnet tool restore
# Restore first, on its own layer: only re-runs when the project file changes
COPY Api/Api.csproj Api/
RUN dotnet restore Api/Api.csproj
COPY Api/ Api/
RUN dotnet publish Api/Api.csproj -c Release --no-restore -o /out

# ── Migrations bundle ────────────────────────────────────────────────
# Building the bundle starts Program.Main up to builder.Build(), which needs a Jwt:Key to get
# that far; this placeholder exists only during this step and is not in any image.
FROM build AS bundle
RUN Jwt__Key=design-time-placeholder-not-a-real-key-000000 \
    dotnet ef migrations bundle --project Api/Api.csproj --no-build --configuration Release -o /out/efbundle

FROM mcr.microsoft.com/dotnet/aspnet:11.0 AS migrate
WORKDIR /app
COPY --from=bundle /out/efbundle .
# Reads ConnectionStrings__Default and Jwt__Key from the environment, like the API
ENTRYPOINT ["./efbundle"]

# ── Runtime (last, so a plain build gives the API) ───────────────────
FROM mcr.microsoft.com/dotnet/aspnet:11.0 AS api
WORKDIR /app
COPY --from=build /out .
# Listens on 8080 (the .NET default in containers); runs as the image's non-root user
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "Api.dll"]
