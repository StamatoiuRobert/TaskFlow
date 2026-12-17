import type {
    CreateUserRequest,
    UserResponse
} from "@/types/user";
import {sendHTTPRequest} from "./client";
import { loginUser } from "./loginUser";

export async function registerUser(req: CreateUserRequest): Promise<UserResponse>{
    const result = await sendHTTPRequest<UserResponse>("/auth/register", {
        method: "POST",
        body: JSON.stringify(req)
    });
    await loginUser({ email: req.email, password: req.password });
    return result;
}