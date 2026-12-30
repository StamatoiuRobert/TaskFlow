using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Api.Data;
using Api.DTOs;
using Api.DTOs.Mappings;
using Api.Services;

namespace Api.Controllers;

[ApiController]
[Route("api/auth")]
[AllowAnonymous]
public class AuthController(AppDatabaseContext db, TokenService tokens, EmailDomainChecker emailDomains): ControllerBase
{
    [HttpPost("register")] // api/auth/register CreateNewUser
    public async Task<ActionResult<UserResponse>> CreateUser(CreateUserRequest req, CancellationToken ct)
    {
        var email = req.Email.Trim().ToLowerInvariant();
        if(await db.Users.AnyAsync(usr => usr.Email == email, ct))
            return Conflict("A user with this email already exists.");
        if(!await emailDomains.CanReceiveMailAsync(email, ct))
        {
            // Under the Email key, so the sign-up form shows it on the email field
            ModelState.AddModelError(nameof(req.Email),
                $"{EmailDomainChecker.DomainOf(email)} doesn't receive email. Check for typos.");
            return ValidationProblem(ModelState);
        }
        var usr = req.ToEntity();
        db.Users.Add(usr);
        await db.SaveChangesAsync(ct);
        return Ok(usr.ToResponse());
    }

    [HttpPost("login")] // api/auth/login login
    public async Task<ActionResult<LoginResponse>> Login(LoginRequest req, CancellationToken ct)
    {
        var email = req.Email.Trim().ToLowerInvariant();
        var user = await db.Users
                           .AsNoTracking()
                           .FirstOrDefaultAsync(usr => usr.Email == email ,ct);
        
        if(user is null ||
           !BCrypt.Net.BCrypt.Verify(req.Password, user.PasswordHash))
            return Unauthorized("Invalid email or password");

        return new LoginResponse(tokens.CreateToken(user));
    }
}