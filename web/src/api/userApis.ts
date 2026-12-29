import * as User from "@/types/user";
import {sendHTTPRequest} from "./client";
import type { ThemeFile } from "@/themes";

export async function registerUser(req: User.CreateUserRequest): Promise<User.UserResponse>{
    const result = await sendHTTPRequest<User.UserResponse>("/auth/register", {
        method: "POST",
        body: JSON.stringify(req)
    });
    await loginUser({ email: req.email, password: req.password });
    return result;
}

export async function loginUser(req: User.LoginRequest): Promise<void> {
    const response = await sendHTTPRequest<User.LoginResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify(req)
    });
    localStorage.setItem("token", response.token);
}

/** The signed-in user. */
export async function getCurrentUser(): Promise<User.UserResponse>{
    return await sendHTTPRequest<User.UserResponse>("/user");
}

export async function deleteUser(): Promise<void>{
    return await sendHTTPRequest<void>("/user", { method: "DELETE" });
}

export async function updateUserCredentials(req: User.UpdateUserRequest): Promise<User.UserResponse>{
    return await sendHTTPRequest<User.UserResponse>(
        "/user",
        {
            method: "PATCH",
            body: JSON.stringify(req)
        }
    )
}

/** Checks the current password first: a wrong one is a 400 with a "CurrentPassword" field error. */
export async function changePassword(currentPassword: string, newPassword: string): Promise<void>{
    return await sendHTTPRequest<void>("/user/password", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword })
    });
}

/** dataUrl: a small image as data:image/jpeg;base64,... (see lib/avatar.ts for the resizing). */
export async function updateAvatar(dataUrl: string): Promise<User.UserResponse>{
    return await sendHTTPRequest<User.UserResponse>("/user/avatar", {
        method: "PUT",
        body: JSON.stringify({ dataUrl })
    });
}

export async function deleteAvatar(): Promise<User.UserResponse>{
    return await sendHTTPRequest<User.UserResponse>("/user/avatar", { method: "DELETE" });
}

/** Replaces all preferences. doneTaskTimeoutMinutes: null = never delete done tasks. */
export async function updatePreferences(prefs: User.UpdatePreferencesRequest): Promise<User.UserResponse>{
    return await sendHTTPRequest<User.UserResponse>("/user/preferences", {
        method: "PUT",
        body: JSON.stringify(prefs)
    });
}

/** Changes some preferences and keeps the rest as they are on the user. */
export async function savePreferences(user: User.UserResponse, changes: Partial<User.UpdatePreferencesRequest>): Promise<User.UserResponse>{
    return await updatePreferences({
        doneTaskTimeoutMinutes: user.doneTaskTimeoutMinutes,
        themeId: user.themeId ?? null,
        themeMode: user.themeMode ?? null,
        ...changes
    });
}

/** Imported themes saved on the account, unchecked (see parseThemeList in lib/theme.ts). */
export async function getCustomThemes(): Promise<unknown>{
    return await sendHTTPRequest<unknown>("/user/themes");
}

/** Replaces the imported themes saved on the account. */
export async function saveCustomThemes(themes: ThemeFile[]): Promise<void>{
    return await sendHTTPRequest<void>("/user/themes", {
        method: "PUT",
        body: JSON.stringify(themes)
    });
}
