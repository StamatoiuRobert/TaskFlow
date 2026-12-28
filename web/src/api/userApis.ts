import * as User from "@/types/user";
import {sendHTTPRequest} from "./client";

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