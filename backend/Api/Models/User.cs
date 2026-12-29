namespace Api.Models;

public class User
{
    public int Id {get; set;}
    public string FullName {get; set;} = string.Empty;
    public string Email {get; set;} = string.Empty;
    public string PasswordHash {get; set;} = string.Empty;
    // Profile picture as a data URL (data:image/jpeg;base64,...), resized by the client. Null: initials avatar.
    public string? AvatarUrl {get; set;}
    // Preference: done tasks are deleted this many minutes after they become Done. Null: never.
    public int? DoneTaskTimeoutMinutes {get; set;}
    // Preference: the app theme's id (e.g. "mint", "ocean"). Null: the default theme.
    public string? ThemeId {get; set;}
    // Preference: "light", "dark" or "system". Null: whatever the browser last used.
    public string? ThemeMode {get; set;}
    // Imported (third-party) themes as a JSON array of theme files, same format as web/src/themes. Null: none.
    public string? CustomThemes {get; set;}
    public DateTimeOffset CreatedAt {get; set;} = DateTimeOffset.UtcNow;
}

