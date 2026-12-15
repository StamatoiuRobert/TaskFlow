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

        var app = builder.Build();

        // ── Pipeline: order matters ────────────────────────────────
        app.UseAuthentication();   // token → User
        app.UseAuthorization();    // [Authorize] → 401 if no valid User
        app.MapControllers();

        app.Run();
    }
}