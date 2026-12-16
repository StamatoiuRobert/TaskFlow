interface CreateUserRequest{
    password: string,
    email: string,
    fullName: string
}

interface UpdateUserRequest{
    fullName?: string | null,
    password?: string | null,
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
    createdAt: string
}

export type {
    CreateUserRequest,
    UpdateUserRequest,
    LoginRequest,
    LoginResponse,
    UserResponse,
}