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
    int? DoneTaskTimeoutMinutes,
    string? ThemeId,
    string? ThemeMode
);

// PUT /api/user/preferences: replaces all preferences.
// DoneTaskTimeoutMinutes: null = never delete done tasks; otherwise 1 minute .. 1 year.
// ThemeId: a theme's id, e.g. "ocean" (not checked against a list: custom themes may come later).
// ThemeMode: "light", "dark" or "system". Null for either theme field: not chosen.
public record UpdatePreferencesRequest(
    [Range(1, 525_600)] int? DoneTaskTimeoutMinutes,
    [RegularExpression("^[a-z0-9-]{1,32}$")] string? ThemeId = null,
    [RegularExpression("^(light|dark|system)$")] string? ThemeMode = null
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