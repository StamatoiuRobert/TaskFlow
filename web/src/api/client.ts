const SERVER_URL = import.meta.env.VITE_API_URL as string;

/** Thrown for any non-2xx response. `body` is the parsed JSON if the response was JSON, otherwise the raw text. */
export class ApiError extends Error {
    status: number;
    body: unknown;

    constructor(status: number, body: unknown, message: string) {
        super(message);
        this.name = "ApiError";
        this.status = status;
        this.body = body;
    }
}

/** The `errors` part of ASP.NET's ValidationProblemDetails: property name -> list of messages. */
export type AspNetValidationErrors = Record<string, string[]>;

export function getValidationErrors(err: unknown): AspNetValidationErrors | null {
    if (!(err instanceof ApiError) || err.status !== 400) return null;
    const body = err.body;
    if (typeof body !== "object" || body === null || !("errors" in body)) return null;
    const errors = (body as { errors: unknown }).errors;
    return typeof errors === "object" && errors !== null ? (errors as AspNetValidationErrors) : null;
}

/**
 * Splits ASP.NET validation errors into per-field messages (matched case-insensitively against
 * `fieldNames`) and anything that doesn't belong to a field, e.g. "$" for a malformed body.
 */
export function mapValidationErrors<F extends string>(
    errors: AspNetValidationErrors,
    fieldNames: readonly F[]
): { fields: Partial<Record<F, string>>; other: string[] } {
    const fields: Partial<Record<F, string>> = {};
    const other: string[] = [];
    for (const [key, messages] of Object.entries(errors)) {
        const field = fieldNames.find(f => f.toLowerCase() === key.toLowerCase());
        if (field) {
            fields[field] = messages[0];
        } else {
            other.push(...messages);
        }
    }
    return { fields, other };
}

/** Turns any thrown error into a readable message, preferring ProblemDetails' detail/title over raw JSON. */
export function errorMessage(err: unknown): string {
    if (err instanceof ApiError && typeof err.body === "object" && err.body !== null) {
        const { detail, title } = err.body as { detail?: string; title?: string };
        if (detail || title) return (detail || title)!;
    }
    return err instanceof Error ? err.message : String(err);
}

export async function sendHTTPRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
    const token = localStorage.getItem("token");

    const response = await fetch(`${SERVER_URL}${path}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...options.headers,
        },
    });

    // Only treat a 401 as "session expired" if we actually sent a token. A 401 without one
    // (e.g. wrong password on /auth/login) must reach the caller so the form can show it;
    // redirecting there would reload the page and wipe the error message.
    if (response.status === 401 && token) {
        localStorage.removeItem("token");   // token is expired or invalid
        if (window.location.pathname !== "/sign-in") {
            window.location.href = "/sign-in";
        }
    }
    if (!response.ok){
        const text = await response.text();
        let body: unknown = text;
        try { body = JSON.parse(text); } catch { /* not JSON, keep the raw text */ }
        throw new ApiError(response.status, body, text || `HTTP ${response.status}`);
    }
    if (response.status === 204) return undefined as T;
    return response.json() as Promise<T>;
}