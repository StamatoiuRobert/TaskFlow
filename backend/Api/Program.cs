using System.Text;
using Api.Data;
using Api.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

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
                      .AllowAnyMethod());  // GET, POST, PUT, PATCH, DELETE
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

        // ── Pipeline: order matters ────────────────────────────────
        app.UseCors("Frontend");   // before auth, so preflight OPTIONS requests aren't rejected
        app.UseAuthentication();   // token → User
        app.UseAuthorization();    // [Authorize] → 401 if no valid User
        app.MapControllers();

        app.Run();
    }
}