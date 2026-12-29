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
    doneTaskTimeoutMinutes: number | null
}

export type {
    CreateUserRequest,
    UpdateUserRequest,
    LoginRequest,
    LoginResponse,
    UserResponse,
}