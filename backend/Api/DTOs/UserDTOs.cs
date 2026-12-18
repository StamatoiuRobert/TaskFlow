using System.ComponentModel.DataAnnotations;
using Api.Models;

namespace Api.DTOs;

public record CreateUserRequest(
    [Required, MinLength(7)] string Password,
    [Required, EmailAddress, MaxLength(64)] string Email,
    [Required, MaxLength(100)] string FullName
);

public record UpdateUserRequest(
    [MaxLength(100)] string? FullName = null,
    [MinLength(7)] string? Password = null,
    [EmailAddress, MaxLength(64)] string? Email = null
);

public record LoginRequest(
    [Required] string Email,
    [Required] string Password
);

public record LoginResponse(
    [Required] string Token
);

public record UserResponse(
    int Id,
    string FullName,
    string Email,
    DateTimeOffset CreatedAt
);