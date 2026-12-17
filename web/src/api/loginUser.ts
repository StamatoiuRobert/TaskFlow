import type {
    LoginRequest,
    LoginResponse
} from "@/types/user";
import {sendHTTPRequest} from "./client";

export async function loginUser(req: LoginRequest): Promise<void> {
    const response = await sendHTTPRequest<LoginResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify(req)
    });
    localStorage.setItem("token", response.token);
}