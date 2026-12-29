interface CreateUserRequest{
    password: string,
    email: string,
    fullName: string
}

interface UpdateUserRequest{
    fullName?: string | null,
    email?: string | null
}

interface LoginRequest{
    email: string,
    password: string
}

interface LoginResponse{
    token: string
}

interface UserResponse{
    id: number,
    fullName: string,
    email: string,
    createdAt: string,
    avatarUrl: string | null,
    /** Done tasks are deleted this many minutes after becoming Done; null: never. */
    doneTaskTimeoutMinutes: number | null,
    /** The app theme (src/themes), e.g. "ocean"; null: not chosen yet. */
    themeId: string | null,
    /** "light", "dark" or "system"; null: not chosen yet. */
    themeMode: string | null
}

/** PUT /user/preferences replaces all of these at once (see savePreferences). */
interface UpdatePreferencesRequest{
    doneTaskTimeoutMinutes: number | null,
    themeId: string | null,
    themeMode: string | null
}

export type {
    CreateUserRequest,
    UpdateUserRequest,
    LoginRequest,
    LoginResponse,
    UserResponse,
    UpdatePreferencesRequest,
}