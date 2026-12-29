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
    DateTimeOffset CreatedAt,
    string? AvatarUrl,
    int? DoneTaskTimeoutMinutes
);

// PUT /api/user/preferences: replaces all preferences.
// DoneTaskTimeoutMinutes: null = never delete done tasks; otherwise 1 minute .. 1 year.
public record UpdatePreferencesRequest(
    [Range(1, 525_600)] int? DoneTaskTimeoutMinutes
);

// POST /api/user/password: the current password must be right before it changes.
public record ChangePasswordRequest(
    [Required] string CurrentPassword,
    [Required, MinLength(7)] string NewPassword
);

// PUT /api/user/avatar: a small image as a data URL (the client resizes it first).
public record UpdateAvatarRequest(
    [Required, MaxLength(700_000)] string DataUrl
);