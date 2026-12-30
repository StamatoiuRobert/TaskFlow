using System.Text;
using Api.Data;
using Api.Hubs;
using Api.Services;
using DnsClient;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;

public partial class Program
{
    private static void Main(string[] args)
    {
        var builder = WebApplication.CreateBuilder(args);

        // ── Database ───────────────────────────────────────────────
        builder.Services.AddDbContext<AppDatabaseContext>(o =>
            o.UseNpgsql(builder.Configuration.GetConnectionString("Default"))
             .UseSnakeCaseNamingConvention());

        // ── Controllers + own services ─────────────────────────────
        builder.Services.AddControllers();
        builder.Services.AddScoped<TokenService>();

        // ── Email domain check at sign-up, see Services/EmailDomainChecker.cs ──
        // One shared DNS client: it caches answers, and gives up quickly so sign-up isn't held up
        builder.Services.AddSingleton<ILookupClient>(new LookupClient(new LookupClientOptions
        {
            Timeout = TimeSpan.FromSeconds(3),
            Retries = 1,
            UseCache = true,
        }));
        builder.Services.AddSingleton<EmailDomainChecker>();

        // ── Live chat (SignalR), see Hubs/ChatHub.cs ──────────────
        builder.Services.AddSignalR();

        // ── OpenAPI document + Swagger UI (Development only, see pipeline) ──
        // Adds a "Bearer" scheme so Swagger UI shows an Authorize button for the JWT.
        builder.Services.AddOpenApi(options =>
        {
            options.AddDocumentTransformer((document, context, ct) =>
            {
                document.Components ??= new OpenApiComponents();
                document.Components.SecuritySchemes ??= new Dictionary<string, IOpenApiSecurityScheme>();
                document.Components.SecuritySchemes["Bearer"] = new OpenApiSecurityScheme
                {
                    Type = SecuritySchemeType.Http,
                    Scheme = "bearer",
                    BearerFormat = "JWT",
                    Description = "Paste the token returned by POST /api/auth/login (without the 'Bearer ' prefix).",
                };
                document.Security ??= [];
                document.Security.Add(new OpenApiSecurityRequirement
                {
                    [new OpenApiSecuritySchemeReference("Bearer", document)] = [],
                });
                return Task.CompletedTask;
            });
        });

        // ── Authentication: check incoming JWTs ────────────────────
        // Must match TokenService exactly: same key bytes, issuer and audience.
        var jwtKey = builder.Configuration["Jwt:Key"]
            ?? throw new InvalidOperationException("Jwt:Key is not configured.");

        builder.Services
            .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(options =>
            {
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidIssuer = builder.Configuration["Jwt:Issuer"],

                    ValidateAudience = true,
                    ValidAudience = builder.Configuration["Jwt:Audience"],

                    ValidateLifetime = true,
                    ClockSkew = TimeSpan.FromMinutes(1),

                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
                };

                // Browsers can't send an Authorization header on a WebSocket, so the chat hub's
                // client passes the token as ?access_token=... instead (only accepted for the hubs)
                options.Events = new JwtBearerEvents
                {
                    OnMessageReceived = context =>
                    {
                        var token = context.Request.Query["access_token"];
                        if (!string.IsNullOrEmpty(token) && context.HttpContext.Request.Path.StartsWithSegments("/api/hubs"))
                            context.Token = token;
                        return Task.CompletedTask;
                    },
                };
            });

        builder.Services.AddAuthorization();

        // ── CORS: let the Vite frontend call this API ──────────────
        // Origins come from config (Cors:AllowedOrigins); defaults to the Vite dev server.
        var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
            ?? ["http://localhost:5173"];

        builder.Services.AddCors(options =>
        {
            options.AddPolicy("Frontend", policy =>
                policy.WithOrigins(allowedOrigins)
                      .AllowAnyHeader()    // Content-Type: application/json, Authorization: Bearer ...
                      .AllowAnyMethod()    // GET, POST, PUT, PATCH, DELETE
                      .AllowCredentials()); // the chat hub's connection (SignalR) sends credentials
        });

        var app = builder.Build();

        // === Database Check ========================================
        using (var scope = app.Services.CreateScope())
        {
            var db = scope.ServiceProvider
                          .GetRequiredService<AppDatabaseContext>();
            try
            {
                bool connected = db.Database.CanConnect();
                if (connected)
                    Console.WriteLine("[startup] [info] Can connect to database");
                else
                    Console.WriteLine("[startup] [error] Cannot connect to database");
            }
            catch (Exception err)
            {
                Console.WriteLine($"An error occurred:\n\t{err.Message}");
            }
        }

        // ── Swagger: http://localhost:5017/swagger ────────────────
        if (app.Environment.IsDevelopment())
        {
            app.MapOpenApi();   // serves /openapi/v1.json
            app.UseSwaggerUI(o =>
            {
                o.SwaggerEndpoint("/openapi/v1.json", "TaskFlow API v1");
                o.EnablePersistAuthorization();   // keep the pasted token across page reloads
            });
        }

        // ── Pipeline: order matters ────────────────────────────────
        app.UseCors("Frontend");   // before auth, so preflight OPTIONS requests aren't rejected
        app.UseAuthentication();   // token → User
        app.UseAuthorization();    // [Authorize] → 401 if no valid User
        app.MapControllers();
        app.MapHub<ChatHub>("/api/hubs/chat");

        app.Run();
    }
}